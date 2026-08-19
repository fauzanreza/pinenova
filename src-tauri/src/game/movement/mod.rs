use crate::game::collision;
use crate::game::state::GameState;
use crate::models::player::Direction;

/// Result of a movement attempt.
#[derive(Debug)]
pub enum MoveResult {
    Success { new_x: i32, new_y: i32 },
    Blocked,
}

/// Processes a movement request from the frontend.
///
/// Movement flow (from architecture.md):
///   Keyboard → Phaser Input → Tauri command →
///   Rust movement system → collision? → valid? →
///   Authoritative state → response/event → Phaser renderer
///
/// The player always faces the requested direction,
/// even if movement is blocked by collision.
pub fn try_move(state: &GameState, direction: Direction) -> MoveResult {
    let mut player = state.player.lock().unwrap();
    let world = state.world.lock().unwrap();
    let entities = state.entities.lock().unwrap();

    // Always update facing direction
    player.direction = direction.clone();

    let (dx, dy) = direction.to_delta();
    let new_x = player.x + dx;
    let new_y = player.y + dy;

    // Check world bounds
    if new_x < 0 || new_x >= world.width || new_y < 0 || new_y >= world.height {
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Check terrain collision
    if !collision::is_tile_walkable(&world, new_x, new_y) {
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Check entity collision
    if collision::is_entity_blocking(&entities, new_x, new_y) {
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Movement is valid — update authoritative state
    player.x = new_x;
    player.y = new_y;
    player.is_moving = true;
    player.animation_state = "walk".to_string();

    MoveResult::Success {
        new_x,
        new_y,
    }
}
