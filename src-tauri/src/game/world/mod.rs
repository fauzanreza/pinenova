pub mod chunk;
pub mod infinite;
pub mod culture;

use noise::{NoiseFn, Perlin};
use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};

use crate::models::tilemap::{Chunk, TileType, WorldData};
use crate::models::entity::EntityInstance;

/// Generates a complete world from a seed using Perlin noise.
///
/// The generation pipeline follows the order defined in
/// world_generation.md:
///   Seed → Macro terrain → Transitions → Walkability
///   → Vegetation → Rocks → Roads → Structures
///
/// Independent RNG streams ensure that changing vegetation
/// density doesn't rearrange terrain.
pub fn generate_world(seed: u32, width: i32, height: i32, terrain_type: &str, structure_type: &str) -> WorldData {
    let perlin = Perlin::new(seed);
    let mut chunk = Chunk::new(0, 0, width, height);

    let scale = 0.08; // Controls terrain feature size

    // Default: Forest
    let mut water_threshold = -0.25;
    let mut sand_threshold = -0.10;
    let mut stone_threshold = 0.55;

    match terrain_type.to_lowercase().as_str() {
        "desert" => {
            water_threshold = -0.50; // Less water
            sand_threshold = 1.0;    // Everything else is sand
            stone_threshold = 0.80;  // More stone/mountains
        }
        "winter" => {
            water_threshold = -0.30;
            sand_threshold = -0.15;
            stone_threshold = 0.40;  // More snowy mountains
        }
        _ => {} // Forest is default
    }

    for y in 0..height {
        for x in 0..width {
            let nx = x as f64 * scale;
            let ny = y as f64 * scale;
            let elevation = perlin.get([nx, ny]);

            let tile = if elevation < water_threshold {
                if elevation < water_threshold - 0.2 {
                    TileType::DeepWater
                } else {
                    TileType::Water
                }
            } else if elevation < sand_threshold {
                TileType::Sand
            } else if elevation > stone_threshold {
                TileType::Stone
            } else {
                // Main landmass — use secondary noise for dirt patches
                let dirt_noise = perlin.get([nx * 2.5, ny * 2.5 + 100.0]);
                if dirt_noise > 0.4 {
                    TileType::Dirt
                } else {
                    TileType::Grass
                }
            };

            // Hack for winter: visually, snow doesn't exist in our simple TileType enum yet,
            // so we can't do TileType::Snow unless we add it. 
            // We'll just leave it as standard logic for now and rely on future asset loading to 
            // swap the grass texture for snow based on the terrain_type in Phaser, or add Snow here.

            chunk.set_tile(x, y, tile);
        }
    }

    // Ensure spawn area (center) is always walkable
    let cx = width / 2;
    let cy = height / 2;
    for dy in -2..=2 {
        for dx in -2..=2 {
            let spawn_tile = if terrain_type.to_lowercase() == "desert" { TileType::Sand } else { TileType::Grass };
            chunk.set_tile(cx + dx, cy + dy, spawn_tile);
        }
    }

    // --- STRUCTURAL GENERATION PASS ---
    let mut rng = StdRng::seed_from_u64(seed as u64 + 500);
    let st = structure_type.to_lowercase();
    
    if st == "city" {
        // City Grid Logic
        let block_size = 12; // Every 12 tiles is a new road
        let road_width = 3;

        // Draw horizontal and vertical roads
        for y in 0..height {
            for x in 0..width {
                if x % block_size < road_width || y % block_size < road_width {
                    // It's a road!
                    chunk.set_tile(x, y, TileType::Road);
                }
            }
        }

        // Draw Buildings inside blocks
        for by in 0..(height / block_size) {
            for bx in 0..(width / block_size) {
                // Don't build directly on spawn
                if (bx * block_size - cx).abs() < block_size * 2 && (by * block_size - cy).abs() < block_size * 2 {
                    continue; 
                }

                // 80% chance for a building in a block
                let roll: f32 = rng.gen();
                if roll < 0.8 {
                    // Building footprint
                    let start_x = bx * block_size + road_width + 1;
                    let start_y = by * block_size + road_width + 1;
                    let end_x = (bx + 1) * block_size - 1;
                    let end_y = (by + 1) * block_size - 1;

                    for y in start_y..end_y {
                        for x in start_x..end_x {
                            // Walls on the border, Floor on the inside
                            if x == start_x || x == end_x - 1 || y == start_y || y == end_y - 1 {
                                // Add a door logic? Just leave one tile open for a door
                                if x == start_x + 2 && y == end_y - 1 {
                                    chunk.set_tile(x, y, TileType::Floor); // Doorway
                                } else {
                                    chunk.set_tile(x, y, TileType::Wall);
                                }
                            } else {
                                chunk.set_tile(x, y, TileType::Floor);
                            }
                        }
                    }
                }
            }
        }
    } else {
        // Minecraft-style automatic village & houses generation (every 32x32 tiles / 4x4 chunks + Starter Village near spawn!)
        let village_centers = compute_village_centers(seed, width, height);
        for (vx, vy) in village_centers {
            build_village_on_chunk(&mut chunk, vx, vy, width, height);
        }
    }

    // --- MOD / ADD-ON CUSTOM STRUCTURES PASS (Lego-style plug-in!) ---
    let mod_structures = crate::game::mods::get_mod_structures();
    if !mod_structures.is_empty() {
        let mut mod_rng = StdRng::seed_from_u64(seed as u64 + 9090);
        let t_low = terrain_type.to_lowercase();
        let regions_x = (width / VILLAGE_REGION_SIZE).max(1);
        let regions_y = (height / VILLAGE_REGION_SIZE).max(1);

        for s in &mod_structures {
            let b_low = s.biome.to_lowercase();
            if b_low != "any" && b_low != t_low {
                continue;
            }
            let sh = s.layout.len() as i32;
            let sw = s.layout.iter().map(|r| r.len()).max().unwrap_or(0) as i32;
            if sw == 0 || sh == 0 {
                continue;
            }

            for ry in 0..regions_y {
                for rx in 0..regions_x {
                    if !mod_rng.gen_bool(s.spawn_chance.clamp(0.0, 1.0) as f64) {
                        continue;
                    }
                    let sx = (rx * VILLAGE_REGION_SIZE + mod_rng.gen_range(4..(VILLAGE_REGION_SIZE - sw - 4).max(5)))
                        .clamp(3, (width - sw - 3).max(3));
                    let sy = (ry * VILLAGE_REGION_SIZE + mod_rng.gen_range(4..(VILLAGE_REGION_SIZE - sh - 4).max(5)))
                        .clamp(3, (height - sh - 3).max(3));

                    // Avoid overwriting spawn clearing
                    if (sx - cx).abs() < 6 && (sy - cy).abs() < 6 {
                        continue;
                    }

                    for (dy, row) in s.layout.iter().enumerate() {
                        for (dx, ch) in row.chars().enumerate() {
                            let tx = sx + dx as i32;
                            let ty = sy + dy as i32;
                            if tx < 1 || ty < 1 || tx >= width - 1 || ty >= height - 1 {
                                continue;
                            }
                            match ch {
                                '#' => chunk.set_tile(tx, ty, TileType::Wall),
                                '.' | 'D' => chunk.set_tile(tx, ty, TileType::Floor),
                                'R' => chunk.set_tile(tx, ty, TileType::Road),
                                'G' => chunk.set_tile(tx, ty, TileType::Dirt),
                                _ => {}
                            }
                        }
                    }
                }
            }
        }
    }

    WorldData {
        seed,
        generator_version: "0.1.0".to_string(),
        width,
        height,
        tile_size: 32,
        terrain_type: terrain_type.to_string(),
        structure_type: "Village".to_string(),
        chunks: vec![chunk],
    }
}

/// Minecraft-style village region size: 1 village candidate per 32x32 tiles (4x4 chunks).
pub const VILLAGE_REGION_SIZE: i32 = 32;

/// Summary of a generated village's key landmarks (for NPC homes, jobs, and props).
#[derive(Clone, Debug)]
pub struct VillageLayout {
    pub plaza_x: i32,
    pub plaza_y: i32,
    pub houses: Vec<(i32, i32)>, // interior floor coordinates of each house
    pub garden_x: i32,
    pub garden_y: i32,
}

/// Deterministically computes all Minecraft-style village centers for a world.
pub fn compute_village_centers(seed: u32, width: i32, height: i32) -> Vec<(i32, i32)> {
    let mut centers = Vec::new();
    let cx = width / 2;
    let cy = height / 2;

    // 1. Guaranteed Starter Village right near spawn so player immediately finds houses & villagers!
    let starter_x = (cx + 7).clamp(11, width - 12);
    let starter_y = (cy - 6).clamp(11, height - 12);
    centers.push((starter_x, starter_y));

    // 2. Additional Minecraft-style region villages every 32x32 tiles (4x4 chunks)
    let mut rng = StdRng::seed_from_u64(seed as u64 + 777);
    let regions_x = width / VILLAGE_REGION_SIZE;
    let regions_y = height / VILLAGE_REGION_SIZE;

    for ry in 0..regions_y {
        for rx in 0..regions_x {
            let vx = rx * VILLAGE_REGION_SIZE + rng.gen_range(10..(VILLAGE_REGION_SIZE - 10));
            let vy = ry * VILLAGE_REGION_SIZE + rng.gen_range(10..(VILLAGE_REGION_SIZE - 10));

            // Keep minimum spacing of 24 tiles between villages
            let too_close = centers.iter().any(|&(ox, oy)| (ox - vx).abs() < 24 && (oy - vy).abs() < 24);
            if too_close || vx < 10 || vy < 10 || vx >= width - 10 || vy >= height - 10 {
                continue;
            }
            if rng.gen_bool(0.75) {
                centers.push((vx, vy));
            }
        }
    }

    centers
}

/// Stamps a complete cozy Minecraft/Stardew village (plaza, crossroads, 4 houses, garden) onto `chunk`.
fn build_village_on_chunk(chunk: &mut Chunk, vx: i32, vy: i32, width: i32, height: i32) -> VillageLayout {
    let mut houses = Vec::new();

    // 1. Central 5x5 cobblestone plaza
    for dy in -2..=2 {
        for dx in -2..=2 {
            let x = vx + dx;
            let y = vy + dy;
            if x >= 1 && y >= 1 && x < width - 1 && y < height - 1 {
                chunk.set_tile(x, y, TileType::Road);
            }
        }
    }

    // 2. Crossroad streets (N/S/E/W, 9 tiles long)
    for d in -9..=9 {
        if vx + d >= 1 && vx + d < width - 1 {
            chunk.set_tile(vx + d, vy, TileType::Road);
        }
        if vy + d >= 1 && vy + d < height - 1 {
            chunk.set_tile(vx, vy + d, TileType::Road);
        }
    }

    // 3. Four cozy Stardew cottage yards in the 4 quadrants around the plaza
    //    (Exterior cottages are placed as 128x128 Stardew sprites with enterable front doors!)
    let house_doors = [
        (vx - 5, vy - 3), // NW cottage door
        (vx + 5, vy - 3), // NE cottage door
        (vx - 5, vy + 5), // SW cottage door
        (vx + 5, vy + 5), // SE cottage door
    ];

    for (door_x, door_y) in house_doors {
        if door_x < 4 || door_y < 4 || door_x >= width - 4 || door_y >= height - 4 {
            continue;
        }
        // Clear lush grass yard under the cottage footprint
        for y in (door_y - 3)..=(door_y + 1) {
            for x in (door_x - 2)..=(door_x + 2) {
                if x >= 1 && y >= 1 && x < width - 1 && y < height - 1 {
                    chunk.set_tile(x, y, TileType::Grass);
                }
            }
        }
        // Cobblestone doorstep & path connecting straight to the main horizontal crossroad
        let step_y = if door_y < vy { 1 } else { -1 };
        let mut py = door_y + 1;
        if py >= 1 && py < height - 1 {
            chunk.set_tile(door_x, py, TileType::Road);
        }
        let mut guard = 0;
        while py != vy && py >= 1 && py < height - 1 && guard < 12 {
            chunk.set_tile(door_x, py, TileType::Road);
            py += step_y;
            guard += 1;
        }
        houses.push((door_x, door_y));
    }

    // 4. Village communal wheat garden (4x3 tilled Dirt plot east of plaza)
    let gx = (vx + 4).clamp(2, width - 6);
    let gy = (vy - 1).clamp(2, height - 5);
    for dy in 0..3 {
        for dx in 0..4 {
            let x = gx + dx;
            let y = gy + dy;
            if x >= 1 && y >= 1 && x < width - 1 && y < height - 1 && chunk.get_tile(x, y) != TileType::Wall {
                chunk.set_tile(x, y, TileType::Dirt);
            }
        }
    }

    VillageLayout {
        plaza_x: vx,
        plaza_y: vy,
        houses,
        garden_x: gx + 1,
        garden_y: gy + 1,
    }
}

/// Places rich, varied Stardew-style entities in the world based on terrain:
/// village wells & street lamps, village garden crops, giant 4-tile trees,
/// cherry blossoms, maples, apple trees, oaks, pines, berry bushes,
/// walkable ferns/wildflowers/mushrooms, stumps, and iron ore veins.
pub fn place_entities(world: &WorldData) -> Vec<EntityInstance> {
    let mut entities = Vec::new();
    let chunk = &world.chunks[0];
    let mut rng = StdRng::seed_from_u64(world.seed as u64 + 1000);

    let mut entity_counter: u32 = 0;
    let cx = world.width / 2;
    let cy = world.height / 2;

    // 1. Place Village Well, 4 Stardew Exterior Cottages, Street Lamps, and Village Wheat Crops!
    let village_centers = compute_village_centers(world.seed, world.width, world.height);
    let mut house_zones: Vec<(i32, i32)> = Vec::new();
    let house_styles = ["structure.house.red", "structure.house.blue", "structure.house.green", "structure.house.red"];

    for (v_idx, (vx, vy)) in village_centers.iter().enumerate() {
        entity_counter += 1;
        entities.push(EntityInstance {
            entity_id: format!("village_well_{:04}", entity_counter),
            definition_id: "structure.village.well".to_string(),
            x: *vx,
            y: *vy,
            state: "normal".to_string(),
            persistent: true,
        });

        // 4 Stardew top-down cottages around the village plaza
        let house_doors = [
            (vx - 5, vy - 3),
            (vx + 5, vy - 3),
            (vx - 5, vy + 5),
            (vx + 5, vy + 5),
        ];
        for (h_idx, (dx, dy)) in house_doors.iter().enumerate() {
            if *dx >= 4 && *dy >= 4 && *dx < world.width - 4 && *dy < world.height - 4 {
                entity_counter += 1;
                house_zones.push((*dx, *dy));
                entities.push(EntityInstance {
                    entity_id: format!("house_v{}_{}", v_idx, h_idx),
                    definition_id: house_styles[(v_idx + h_idx) % house_styles.len()].to_string(),
                    x: *dx,
                    y: *dy,
                    state: format!("Rumah Warga #{}", v_idx * 4 + h_idx + 1),
                    persistent: true,
                });
            }
        }

        // 4 cozy street lamps around the plaza corners
        for (lx, ly) in [(vx - 2, vy - 2), (vx + 2, vy - 2), (vx - 2, vy + 2), (vx + 2, vy + 2)] {
            if lx >= 1 && ly >= 1 && lx < world.width - 1 && ly < world.height - 1 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("village_lamp_{:04}", entity_counter),
                    definition_id: "structure.village.lamp".to_string(),
                    x: lx,
                    y: ly,
                    state: "lit".to_string(),
                    persistent: true,
                });
            }
        }

        // Plant starter wheat crops on the village garden
        let gx = (vx + 4).clamp(2, world.width - 6);
        let gy = (vy - 1).clamp(2, world.height - 5);
        for dy in 0..3 {
            for dx in 0..4 {
                let x = gx + dx;
                let y = gy + dy;
                if chunk.get_tile(x, y) == TileType::Dirt {
                    entity_counter += 1;
                    entities.push(EntityInstance {
                        entity_id: format!("village_crop_{:04}", entity_counter),
                        definition_id: "vegetation.crop.wheat".to_string(),
                        x,
                        y,
                        state: "stage_1".to_string(),
                        persistent: true,
                    });
                }
            }
        }

        // Cozy village campfire near plaza south-east
        let cf_x = (vx + 2).clamp(2, world.width - 2);
        let cf_y = (vy + 1).clamp(2, world.height - 2);
        entity_counter += 1;
        entities.push(EntityInstance {
            entity_id: format!("village_campfire_{:04}", entity_counter),
            definition_id: "structure.campfire.lit".to_string(),
            x: cf_x,
            y: cf_y,
            state: "lit".to_string(),
            persistent: true,
        });
    }

    for y in 1..(world.height - 1) {
        for x in 1..(world.width - 2) {
            // Keep spawn clearing & cottage yards clear of random trees/rocks
            if (x - cx).abs() <= 3 && (y - cy).abs() <= 3 {
                continue;
            }
            let in_house_yard = house_zones.iter().any(|&(hx, hy)| {
                x >= hx - 3 && x <= hx + 2 && y >= hy - 4 && y <= hy + 2
            });
            if in_house_yard {
                continue;
            }

            let tile = chunk.get_tile(x, y);

            // Mountain / rocky highlands -> boulders & iron ore veins
            if tile == TileType::Stone {
                let roll: f32 = rng.gen();
                if roll < 0.09 {
                    entity_counter += 1;
                    entities.push(EntityInstance {
                        entity_id: format!("entity_{:06}", entity_counter),
                        definition_id: "rock.iron.vein".to_string(),
                        x,
                        y,
                        state: "normal".to_string(),
                        persistent: false,
                    });
                } else if roll < 0.16 {
                    entity_counter += 1;
                    entities.push(EntityInstance {
                        entity_id: format!("entity_{:06}", entity_counter),
                        definition_id: "rock.boulder.granite_medium".to_string(),
                        x,
                        y,
                        state: "normal".to_string(),
                        persistent: false,
                    });
                }
                continue;
            }

            if tile != TileType::Grass {
                continue;
            }

            let roll: f32 = rng.gen();

            // Giant 4-tile trees (needs grass on x+1 too so wide trunk sits cleanly)
            if roll < 0.015 && chunk.get_tile(x + 1, y) == TileType::Grass {
                entity_counter += 1;
                let def = if rng.gen_bool(0.6) {
                    "vegetation.tree.giant_oak"
                } else {
                    "vegetation.tree.giant_pine"
                };
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: def.to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Varied regular trees (Oak, Pine, Cherry Blossom, Maple, Apple)
            else if roll < 0.075 {
                entity_counter += 1;
                let tree_roll: f32 = rng.gen();
                let def = if tree_roll < 0.30 {
                    "vegetation.tree.oak"
                } else if tree_roll < 0.55 {
                    "vegetation.tree.pine.large"
                } else if tree_roll < 0.72 {
                    "vegetation.tree.cherry"
                } else if tree_roll < 0.87 {
                    "vegetation.tree.maple"
                } else {
                    "vegetation.tree.apple"
                };
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: def.to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Berry bush
            else if roll < 0.095 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.bush.berry".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Walkable wildflowers
            else if roll < 0.145 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.flower.patch".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Walkable ferns
            else if roll < 0.185 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.fern.tuft".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Walkable forest mushrooms
            else if roll < 0.205 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.mushroom.patch".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Mossy stump
            else if roll < 0.218 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.stump.mossy".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Granite boulder
            else if roll < 0.238 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "rock.boulder.granite_medium".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // Rare hidden Treasure Chest for open-world exploration!
            else if roll < 0.244 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("chest_{:06}", entity_counter),
                    definition_id: "structure.chest.treasure".to_string(),
                    x,
                    y,
                    state: "closed".to_string(),
                    persistent: true,
                });
            }
        }
    }

    entities
}
