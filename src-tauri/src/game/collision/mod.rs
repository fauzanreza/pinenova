use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;

/// Checks whether a tile at (x, y) is walkable based on terrain type.
/// This is the primary terrain collision check.
pub fn is_tile_walkable(world: &WorldData, x: i32, y: i32) -> bool {
    if world.chunks.is_empty() {
        return false;
    }
    let chunk = &world.chunks[0]; // MVP: single chunk
    let tile = chunk.get_tile(x, y);
    tile.is_walkable()
}

/// Checks whether any entity with collision blocks the target cell.
/// Entities are checked against their footprint (collision data).
/// For MVP, every entity occupies a single cell at its (x, y).
pub fn is_entity_blocking(entities: &[EntityInstance], x: i32, y: i32) -> bool {
    for entity in entities {
        // MVP: simple single-cell collision at entity position
        if entity.x == x && entity.y == y {
            return true;
        }
    }
    false
}

/// Checks if a position is within the world bounds.
pub fn is_in_bounds(world: &WorldData, x: i32, y: i32) -> bool {
    x >= 0 && x < world.width && y >= 0 && y < world.height
}
