use tauri::State;
use crate::game::state::GameState;
use crate::game::interaction::{self, InteractionResult};

/// Tauri command: interact
/// Attempts to interact with the entity the player is facing.
#[tauri::command]
pub fn interact(state: State<'_, GameState>) -> InteractionResult {
    let player = state.player.lock().unwrap().clone();
    let mut entities = state.entities.lock().unwrap();
    interaction::try_interact(&player, &mut entities)
}
