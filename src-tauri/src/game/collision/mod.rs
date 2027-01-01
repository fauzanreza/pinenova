use std::collections::HashSet;
use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;
use crate::game::building::PlacedBuilding;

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
        || definition_id.contains("prop.vehicle_")
        || definition_id.contains("mine_entrance")
        || definition_id.contains("mine_shaft")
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
            || entity.definition_id.contains("structure.city_")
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

/// Builds an O(1)-lookup HashSet of all solid blocking tiles (fences, houses, shops, clinics,
/// city buildings, giant trees, rocks, & custom Blueprint buildings) for NPC & animal collision!
pub fn collect_blocking_tiles(
    entities: &[EntityInstance],
    buildings: &[PlacedBuilding],
) -> HashSet<(i32, i32)> {
    let mut set = HashSet::with_capacity(entities.len() * 2 + buildings.len() * 16);
    for entity in entities {
        if is_entity_walkthrough(&entity.definition_id) {
            continue;
        }
        if entity.definition_id.contains("structure.house.")
            || entity.definition_id.contains("structure.shop.")
            || entity.definition_id.contains("structure.clinic.")
            || entity.definition_id.contains("structure.city_")
        {
            for dy in -2..=0 {
                for dx in -2..=1 {
                    set.insert((entity.x + dx, entity.y + dy));
                }
            }
            continue;
        }
        set.insert((entity.x, entity.y));
        if entity.definition_id.contains("giant") {
            set.insert((entity.x + 1, entity.y));
        }
    }
    for b in buildings {
        let half_w = (b.width / 2).max(1);
        for dy in -(b.height - 1)..=0 {
            for dx in -half_w..=half_w {
                set.insert((b.x + dx, b.y + dy));
            }
        }
    }
    set
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_collect_blocking_tiles_blocks_fence_and_house_footprint() {
        let fence = EntityInstance {
            entity_id: "f1".into(),
            definition_id: "prop.fence".into(),
            x: 10,
            y: 10,
            state: String::new(),
            persistent: true,
        };
        let house = EntityInstance {
            entity_id: "h1".into(),
            definition_id: "structure.house.cottage".into(),
            x: 20,
            y: 20,
            state: "Rumah".into(),
            persistent: true,
        };
        let flower = EntityInstance {
            entity_id: "fl1".into(),
            definition_id: "resource.flower".into(),
            x: 5,
            y: 5,
            state: String::new(),
            persistent: true,
        };
        let blocked = collect_blocking_tiles(&[fence, house, flower], &[]);
        assert!(blocked.contains(&(10, 10))); // Fence blocked!
        assert!(blocked.contains(&(18, 18))); // House 4x3 footprint blocked!
        assert!(blocked.contains(&(20, 20))); // House door tile blocked!
        assert!(!blocked.contains(&(5, 5)));  // Flower remains walkable!
    }
}
