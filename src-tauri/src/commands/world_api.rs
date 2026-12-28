use tauri::State;
use crate::game::state::GameState;
use crate::game::world::infinite::{INF_CHUNK_SIZE, INF_REGION_SIZE, StreamedChunk};
use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;
use crate::game::time::GameClock;

/// Returns lightweight world metadata (seed, terrain_type, tile_size, infinite border).
/// Terrain tiles are streamed on-demand via `get_chunks_batch` so startup is instant (<20ms)!
#[tauri::command]
pub fn get_world_data(state: State<'_, GameState>) -> WorldData {
    state.world.lock().unwrap().clone()
}

/// Streams a batch of 16x16 infinite chunks on-demand (typically 5x5 around the player).
/// Also dynamically spawns villagers & animals whenever the player approaches a new 32x32 village region!
#[tauri::command]
pub fn get_chunks_batch(coords: Vec<(i32, i32)>, state: State<'_, GameState>) -> Vec<StreamedChunk> {
    let limited = if coords.len() > 64 { &coords[..64] } else { &coords[..] };
    let (seed, terrain, structure) = {
        let w = state.world.lock().unwrap();
        (w.seed, w.terrain_type.clone(), w.structure_type.clone())
    };
    let is_wilderness = structure.eq_ignore_ascii_case("none");

    let mut chunks = Vec::with_capacity(limited.len());
    for &(cx, cy) in limited {
        chunks.push(state.get_or_generate_chunk(cx, cy));

        // On-demand village NPC spawning for this chunk's 32x32 region (disabled in Wilderness "None" mode!)
        if !is_wilderness {
            let rx = (cx * INF_CHUNK_SIZE).div_euclid(INF_REGION_SIZE);
            let ry = (cy * INF_CHUNK_SIZE).div_euclid(INF_REGION_SIZE);
            {
                let mut spawned = state.spawned_village_regions.lock().unwrap();
                if !spawned.contains(&(rx, ry)) {
                    let mut npcs = state.npcs.lock().unwrap();
                    crate::game::npc::ensure_village_npcs_for_region(
                        seed,
                        &terrain,
                        rx,
                        ry,
                        &mut npcs,
                        &mut spawned,
                    );
                }
            }
        }
    }
    chunks
}

/// Returns sparse player-placed/extra entities (legacy fallback).
#[tauri::command]
pub fn get_entities(state: State<'_, GameState>) -> Vec<EntityInstance> {
    state.entities.lock().unwrap().clone()
}

/// Returns the current game clock state.
#[tauri::command]
pub fn get_game_time(state: State<'_, GameState>) -> GameClock {
    state.clock.lock().unwrap().clone()
}
