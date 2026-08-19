use tauri::State;
use crate::game::state::GameState;
use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;
use crate::game::time::GameClock;

/// Returns the complete world terrain data for rendering.
#[tauri::command]
pub fn get_world_data(state: State<'_, GameState>) -> WorldData {
    state.world.lock().unwrap().clone()
}

/// Returns all entity instances for rendering.
#[tauri::command]
pub fn get_entities(state: State<'_, GameState>) -> Vec<EntityInstance> {
    state.entities.lock().unwrap().clone()
}

/// Returns the current game clock state.
#[tauri::command]
pub fn get_game_time(state: State<'_, GameState>) -> GameClock {
    state.clock.lock().unwrap().clone()
}
