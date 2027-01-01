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

    // Check terrain collision in O(1) — Boats/Rafts can sail freely across Water & DeepWater!
    let is_water_capable = {
        let p = state.player.lock().unwrap();
        p.mounted_vehicle
            .as_ref()
            .and_then(|v| crate::game::vehicle::get_profile(&v.kind))
            .map(|pr| pr.water_capable)
            .unwrap_or(false)
    };
    let dest_tile = state.get_tile_at(new_x, new_y);
    let can_enter_tile = dest_tile.is_walkable()
        || (is_water_capable
            && matches!(
                dest_tile,
                crate::models::tilemap::TileType::Water | crate::models::tilemap::TileType::DeepWater
            ));
    if !can_enter_tile {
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

    // Wide-body clearance check for Cars: prevent squeezing into a 1-tile narrow alley pinched on BOTH left & right sides!
    let is_wide_car = {
        let p = state.player.lock().unwrap();
        p.mounted_vehicle
            .as_ref()
            .and_then(|v| crate::game::vehicle::get_profile(&v.kind))
            .map(|pr| pr.wide_clearance)
            .unwrap_or(false)
    };
    if is_wide_car {
        let (sx, sy) = match direction {
            Direction::North | Direction::South => (1, 0),
            Direction::East | Direction::West => (0, 1),
        };
        let side_a_blocked = !state.get_tile_at(new_x + sx, new_y + sy).is_walkable()
            || collision::is_entity_blocking(&nearby_entities, new_x + sx, new_y + sy);
        let side_b_blocked = !state.get_tile_at(new_x - sx, new_y - sy).is_walkable()
            || collision::is_entity_blocking(&nearby_entities, new_x - sx, new_y - sy);
        if side_a_blocked && side_b_blocked {
            let mut player = state.player.lock().unwrap();
            player.is_moving = false;
            player.animation_state = "idle".to_string();
            return MoveResult::Blocked;
        }
    }

    let is_creative = *state.game_mode.lock().unwrap() == "creative";

    // Movement is valid — update authoritative state + unified vehicle terrain speed & fuel/stamina consumption!
    let mut player = state.player.lock().unwrap();
    player.x = new_x;
    player.y = new_y;
    player.is_moving = true;
    player.animation_state = "walk".to_string();
    if let Some(ref mut v) = player.mounted_vehicle {
        if !is_creative {
            let cost = crate::game::vehicle::get_profile(&v.kind)
                .map(|p| p.energy_cost_per_step)
                .unwrap_or(0.25);
            v.energy = (v.energy - cost).max(0.0);
        } else {
            v.energy = v.max_energy;
        }
        v.effective_move_delay_ms = crate::game::vehicle::compute_effective_delay_ms(&v.kind, dest_tile, v.energy);
    }

    MoveResult::Success { new_x, new_y }
}
