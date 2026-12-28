use std::path::Path;
use rusqlite::{params, Connection};
use crate::game::world::infinite::INF_CHUNK_SIZE;
use crate::models::save::SaveData;

/// Crash-safe SQLite persistence layer (`saves/<world_id>/world.db`)
/// storing indexed `(chunk_x, chunk_y)` sparse tile deltas, removed entities,
/// and core world metadata — preventing monolithic JSON corruption!
pub fn init_schema(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "PRAGMA journal_mode = WAL;
         PRAGMA synchronous = NORMAL;
         CREATE TABLE IF NOT EXISTS world_state (
             id INTEGER PRIMARY KEY CHECK (id = 1),
             payload_json TEXT NOT NULL
         );
         CREATE TABLE IF NOT EXISTS tile_deltas (
             chunk_x INTEGER NOT NULL,
             chunk_y INTEGER NOT NULL,
             x INTEGER NOT NULL,
             y INTEGER NOT NULL,
             tile_id INTEGER NOT NULL,
             PRIMARY KEY (x, y)
         );
         CREATE INDEX IF NOT EXISTS idx_tile_deltas_chunk ON tile_deltas(chunk_x, chunk_y);
         CREATE TABLE IF NOT EXISTS removed_entities (
             entity_id TEXT PRIMARY KEY
         );",
    )
    .map_err(|e| format!("SQLite schema error: {}", e))
}

/// Writes `SaveData` atomically inside a single SQLite transaction.
pub fn write_save_sqlite(db_path: &Path, save: &SaveData) -> Result<(), String> {
    let mut conn = Connection::open(db_path).map_err(|e| format!("SQLite open error: {}", e))?;
    init_schema(&conn)?;

    // Store slimmed core JSON (without duplicating giant tile/removed arrays)
    let mut core_save = save.clone();
    core_save.world_modifications.clear();
    core_save.removed_entity_ids.clear();
    let payload_json = serde_json::to_string(&core_save).map_err(|e| e.to_string())?;

    let tx = conn.transaction().map_err(|e| e.to_string())?;
    tx.execute(
        "INSERT OR REPLACE INTO world_state (id, payload_json) VALUES (1, ?1)",
        params![payload_json],
    )
    .map_err(|e| e.to_string())?;

    tx.execute("DELETE FROM tile_deltas", []).map_err(|e| e.to_string())?;
    {
        let mut stmt = tx
            .prepare("INSERT OR REPLACE INTO tile_deltas (chunk_x, chunk_y, x, y, tile_id) VALUES (?1, ?2, ?3, ?4, ?5)")
            .map_err(|e| e.to_string())?;
        for &(x, y, tid) in &save.world_modifications {
            let cx = x.div_euclid(INF_CHUNK_SIZE);
            let cy = y.div_euclid(INF_CHUNK_SIZE);
            stmt.execute(params![cx, cy, x, y, tid]).map_err(|e| e.to_string())?;
        }
    }

    tx.execute("DELETE FROM removed_entities", []).map_err(|e| e.to_string())?;
    {
        let mut stmt = tx
            .prepare("INSERT OR REPLACE INTO removed_entities (entity_id) VALUES (?1)")
            .map_err(|e| e.to_string())?;
        for eid in &save.removed_entity_ids {
            stmt.execute(params![eid]).map_err(|e| e.to_string())?;
        }
    }

    tx.commit().map_err(|e| format!("SQLite commit error: {}", e))?;
    Ok(())
}

/// Reads full `SaveData` back from `world.db`.
pub fn read_save_sqlite(db_path: &Path) -> Result<SaveData, String> {
    let conn = Connection::open(db_path).map_err(|e| format!("SQLite open error: {}", e))?;
    init_schema(&conn)?;

    let payload_json: String = conn
        .query_row("SELECT payload_json FROM world_state WHERE id = 1", [], |row| row.get(0))
        .map_err(|e| format!("SQLite read world_state error: {}", e))?;

    let mut save: SaveData = serde_json::from_str(&payload_json).map_err(|e| e.to_string())?;

    {
        let mut stmt = conn
            .prepare("SELECT x, y, tile_id FROM tile_deltas")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |row| Ok((row.get::<_, i32>(0)?, row.get::<_, i32>(1)?, row.get::<_, i32>(2)?)))
            .map_err(|e| e.to_string())?;
        for r in rows.flatten() {
            save.world_modifications.push(r);
        }
    }

    {
        let mut stmt = conn
            .prepare("SELECT entity_id FROM removed_entities")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |row| row.get::<_, String>(0))
            .map_err(|e| e.to_string())?;
        for r in rows.flatten() {
            save.removed_entity_ids.push(r);
        }
    }

    Ok(save)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::player::PlayerData;
    use crate::models::save::SaveMetadata;

    #[test]
    fn test_sqlite_roundtrip_negative_coords() {
        let tmp = std::env::temp_dir().join("pinenova_test_sqlite.db");
        let _ = std::fs::remove_file(&tmp);

        let sample = SaveData {
            world_id: "test_db".into(),
            metadata: SaveMetadata {
                save_version: SaveData::current_save_version(),
                game_version: "0.4.0".into(),
                timestamp: "2026-01-01T00:00:00Z".into(),
                play_time_seconds: 42,
                save_name: "Test SQLite".into(),
            },
            world_seed: 12345,
            width: 30_000_000,
            height: 30_000_000,
            terrain_type: "Forest".into(),
            structure_type: "Village".into(),
            generator_version: "0.4.0".into(),
            player: PlayerData::default(),
            entities: vec![],
            game_hour: 9.5,
            game_day: 3,
            world_modifications: vec![(-25, -17, 4), (1024, -512, 4)],
            inventory: vec![],
            selected_slot: 1,
            npcs: vec![],
            removed_entity_ids: vec!["ent_-12_9".into(), "ent_44_-8".into()],
            game_mode: "survival".into(),
            buildings: vec![],
            home_base: (0, 0),
        };

        write_save_sqlite(&tmp, &sample).expect("write sqlite failed");
        let loaded = read_save_sqlite(&tmp).expect("read sqlite failed");

        assert_eq!(loaded.world_id, "test_db");
        assert_eq!(loaded.world_modifications.len(), 2);
        assert!(loaded.world_modifications.contains(&(-25, -17, 4)));
        assert_eq!(loaded.removed_entity_ids.len(), 2);
        let _ = std::fs::remove_file(&tmp);
    }
}
