use tauri::State;
use crate::game::state::GameState;
use crate::game::movement;
use crate::models::player::{Direction, PlayerData};

/// Tauri command: handle_move
/// Called from Phaser when the player presses W/A/S/D.
/// Validates movement through the collision system before
/// updating authoritative state.
#[tauri::command]
pub fn handle_move(direction: String, state: State<'_, GameState>) -> PlayerData {
    let dir = match direction.as_str() {
        "north" => Direction::North,
        "south" => Direction::South,
        "east" => Direction::East,
        "west" => Direction::West,
        _ => Direction::South,
    };

    movement::try_move(&state, dir);

    // Return updated player state for immediate rendering
    let player = state.player.lock().unwrap();
    player.clone()
}

/// Tauri command: get_player_state
/// Returns the current authoritative player data.
#[tauri::command]
pub fn get_player_state(state: State<'_, GameState>) -> PlayerData {
    let player = state.player.lock().unwrap();
    player.clone()
}
