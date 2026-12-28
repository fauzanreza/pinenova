use crate::game::collision;
use crate::game::state::GameState;
use crate::game::world::infinite;
use crate::models::player::Direction;

/// Result of a movement attempt.
#[derive(Debug)]
pub enum MoveResult {
    Success { new_x: i32, new_y: i32 },
    Blocked,
}

/// Processes a movement request from the frontend in the Infinite World (±30,000,000 border).
/// Uses O(1) tile sampling and local 16x16 chunk entity collision checks.
pub fn try_move(state: &GameState, direction: Direction) -> MoveResult {
    let (new_x, new_y) = {
        let mut player = state.player.lock().unwrap();
        player.direction = direction.clone();
        let (dx, dy) = direction.to_delta();
        (player.x + dx, player.y + dy)
    };

    // Check active world bounds (supports 50x50, 100x100, Custom, and Infinite ±30M!)
    let (w, h) = {
        let world = state.world.lock().unwrap();
        (world.width, world.height)
    };
    if !infinite::is_within_world_bounds(new_x, new_y, w, h) {
        let mut player = state.player.lock().unwrap();
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Check terrain collision in O(1)
    if !state.get_tile_at(new_x, new_y).is_walkable() {
        let mut player = state.player.lock().unwrap();
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Check entity collision in local 16x16 chunk(s)
    let nearby_entities = state.get_entities_near(new_x, new_y);
    if collision::is_entity_blocking(&nearby_entities, new_x, new_y) {
        let mut player = state.player.lock().unwrap();
        player.is_moving = false;
        player.animation_state = "idle".to_string();
        return MoveResult::Blocked;
    }

    // Movement is valid — update authoritative state
    let mut player = state.player.lock().unwrap();
    player.x = new_x;
    player.y = new_y;
    player.is_moving = true;
    player.animation_state = "walk".to_string();

    MoveResult::Success { new_x, new_y }
}
