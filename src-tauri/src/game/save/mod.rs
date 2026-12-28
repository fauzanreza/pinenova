pub mod sqlite;

use std::fs;
use std::path::PathBuf;
use crate::models::save::{SaveData, SaveMetadata, WorldMetadata};
use crate::models::player::PlayerData;
use crate::models::entity::EntityInstance;
use crate::game::building::PlacedBuilding;
use crate::game::inventory::InventorySlot;
use crate::game::npc::NpcData;
use crate::game::time::GameClock;
use chrono::Utc;

/// Save directory path (relative to app data).
fn save_dir() -> PathBuf {
    let mut path = dirs_next().unwrap_or_else(|| PathBuf::from("."));
    path.push("saves");
    path
}

fn dirs_next() -> Option<PathBuf> {
    std::env::current_dir().ok()
}

/// Lists all available worlds (supports both SQLite `world.db` and legacy `world.json`).
pub fn list_worlds() -> Result<Vec<WorldMetadata>, String> {
    let dir = save_dir();
    if !dir.exists() {
        return Ok(vec![]);
    }

    let mut worlds = vec![];
    let entries = fs::read_dir(dir).map_err(|e| e.to_string())?;

    for entry in entries.filter_map(Result::ok) {
        let path = entry.path();
        if path.is_dir() {
            let db_file = path.join("world.db");
            let json_file = path.join("world.json");
            let loaded = if db_file.exists() {
                sqlite::read_save_sqlite(&db_file).ok()
            } else if json_file.exists() {
                fs::read_to_string(&json_file)
                    .ok()
                    .and_then(|j| serde_json::from_str::<SaveData>(&j).ok())
            } else {
                None
            };

            if let Some(save) = loaded {
                worlds.push(WorldMetadata {
                    world_id: save.world_id.clone(),
                    name: save.metadata.save_name.clone(),
                    seed: save.world_seed,
                    width: save.width,
                    height: save.height,
                    terrain_type: save.terrain_type.clone(),
                    structure_type: save.structure_type.clone(),
                    game_mode: save.game_mode.clone(),
                    created_at: save.metadata.timestamp.clone(),
                    last_played_at: save.metadata.timestamp.clone(),
                    play_time_seconds: save.metadata.play_time_seconds,
                });
            }
        }
    }

    worlds.sort_by(|a, b| b.last_played_at.cmp(&a.last_played_at));
    Ok(worlds)
}

/// Deletes a world directory.
pub fn delete_world(world_id: &str) -> Result<(), String> {
    let path = save_dir().join(world_id);
    if path.exists() {
        fs::remove_dir_all(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Creates a SaveData from the current game state.
#[allow(clippy::too_many_arguments)]
pub fn create_save(
    world_id: &str,
    world_name: &str,
    player: &PlayerData,
    entities: &[EntityInstance],
    inventory: &[Option<InventorySlot>],
    selected_slot: usize,
    npcs: &[NpcData],
    buildings: &[PlacedBuilding],
    home_base: (i32, i32),
    world_modifications: Vec<(i32, i32, i32)>,
    removed_entity_ids: Vec<String>,
    clock: &GameClock,
    world_seed: u32,
    width: i32,
    height: i32,
    terrain_type: &str,
    structure_type: &str,
    game_mode: &str,
) -> SaveData {
    SaveData {
        world_id: world_id.to_string(),
        metadata: SaveMetadata {
            save_version: SaveData::current_save_version(),
            game_version: "0.4.0-architect".to_string(),
            timestamp: Utc::now().to_rfc3339(),
            play_time_seconds: 0,
            save_name: world_name.to_string(),
        },
        world_seed,
        width,
        height,
        terrain_type: terrain_type.to_string(),
        structure_type: structure_type.to_string(),
        generator_version: "0.4.0-infinite".to_string(),
        player: player.clone(),
        entities: entities.to_vec(),
        game_hour: clock.hour,
        game_day: clock.day,
        world_modifications,
        inventory: inventory.to_vec(),
        selected_slot,
        npcs: npcs.to_vec(),
        removed_entity_ids,
        game_mode: game_mode.to_string(),
        buildings: buildings.to_vec(),
        home_base,
    }
}

/// Writes save data atomically to SQLite `world.db` inside the world folder!
pub fn write_save(save: &SaveData) -> Result<(), String> {
    let dir = save_dir().join(&save.world_id);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let db_path = dir.join("world.db");
    sqlite::write_save_sqlite(&db_path, save)
}

/// Reads save data from SQLite `world.db`, transparently falling back to legacy `world.json` if needed!
pub fn read_save(world_id: &str) -> Result<SaveData, String> {
    let dir = save_dir().join(world_id);
    let db_path = dir.join("world.db");
    if db_path.exists() {
        return sqlite::read_save_sqlite(&db_path);
    }
    let json_path = dir.join("world.json");
    let json = fs::read_to_string(json_path).map_err(|e| e.to_string())?;
    serde_json::from_str(&json).map_err(|e| e.to_string())
}
