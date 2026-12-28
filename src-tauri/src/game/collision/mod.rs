use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;

/// Checks whether a tile at (x, y) is walkable based on terrain type.
pub fn is_tile_walkable(world: &WorldData, x: i32, y: i32) -> bool {
    if world.chunks.is_empty() {
        return false;
    }
    let chunk = &world.chunks[0];
    let tile = chunk.get_tile(x, y);
    tile.is_walkable()
}

/// Returns true if an entity definition is walk-through flora (flowers, ferns, mushrooms, crops).
pub fn is_entity_walkthrough(definition_id: &str) -> bool {
    definition_id.contains("flower")
        || definition_id.contains("crop")
        || definition_id.contains("fern")
        || definition_id.contains("mushroom")
}

/// Checks whether any solid entity blocks the target cell `(x, y)`.
/// - Walk-through flora (flowers, ferns, mushrooms, crops) NEVER block the player.
/// - Giant trees occupy a 2-tile wide trunk footprint: `(entity.x, entity.y)` and `(entity.x + 1, entity.y)`.
/// - Stardew cottages (`structure.house.*`) occupy a 4x3 solid building footprint around their door `(entity.x, entity.y)`.
pub fn is_entity_blocking(entities: &[EntityInstance], x: i32, y: i32) -> bool {
    for entity in entities {
        if is_entity_walkthrough(&entity.definition_id) {
            continue;
        }
        if entity.definition_id.contains("structure.house.")
            || entity.definition_id.contains("structure.shop.")
            || entity.definition_id.contains("structure.clinic.")
        {
            if x >= entity.x - 2 && x <= entity.x + 1 && y >= entity.y - 2 && y <= entity.y {
                return true;
            }
            continue;
        }
        if entity.x == x && entity.y == y {
            return true;
        }
        if entity.definition_id.contains("giant") && entity.x + 1 == x && entity.y == y {
            return true;
        }
    }
    false
}

/// Checks if a position is within the world bounds.
pub fn is_in_bounds(world: &WorldData, x: i32, y: i32) -> bool {
    x >= 0 && x < world.width && y >= 0 && y < world.height
}
