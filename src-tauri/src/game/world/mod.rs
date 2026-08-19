pub mod chunk;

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
    } else if st == "village" {
        // Village Logic - Crossroad and scattered houses
        
        // Main crossroads intersecting near center
        for y in 0..height {
            for x in 0..width {
                if (x - cx).abs() <= 1 || (y - cy).abs() <= 1 {
                    chunk.set_tile(x, y, TileType::Road);
                }
            }
        }

        // Try to place 10-20 scattered houses
        let num_houses = rng.gen_range(10..25);
        for _ in 0..num_houses {
            let hx = rng.gen_range(5..width-10);
            let hy = rng.gen_range(5..height-10);

            // Don't build exactly on center road
            if (hx - cx).abs() < 5 && (hy - cy).abs() < 5 { continue; }

            let hw = rng.gen_range(5..8);
            let hh = rng.gen_range(5..8);

            // Draw house
            for y in hy..(hy+hh) {
                for x in hx..(hx+hw) {
                    if x == hx || x == hx+hw-1 || y == hy || y == hy+hh-1 {
                        if x == hx + (hw/2) && y == hy+hh-1 {
                            chunk.set_tile(x, y, TileType::Floor); // Door
                        } else {
                            chunk.set_tile(x, y, TileType::Wall);
                        }
                    } else {
                        chunk.set_tile(x, y, TileType::Floor);
                    }
                }
            }
            
            // Small dirt path connecting house to main road roughly
            // Simple straight path down to horizontal road or left to vertical road
            if (hx - cx).abs() > (hy - cy).abs() {
                // Connect vertically to the horizontal center road (y = cy)
                let mut py = hy + hh / 2;
                let dir = if cy > py { 1 } else { -1 };
                while py != cy {
                    if py >= 0 && py < height { chunk.set_tile(hx + hw/2, py, TileType::Road); }
                    py += dir;
                }
            } else {
                // Connect horizontally to the vertical center road (x = cx)
                let mut px = hx + hw / 2;
                let dir = if cx > px { 1 } else { -1 };
                while px != cx {
                    if px >= 0 && px < width { chunk.set_tile(px, hy + hh - 1, TileType::Road); }
                    px += dir;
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
        chunks: vec![chunk],
    }
}

/// Places entities in the world based on terrain.
/// Uses a separate RNG stream seeded from (world_seed + offset)
/// so that entity placement is independent of terrain noise tuning.
pub fn place_entities(world: &WorldData) -> Vec<EntityInstance> {
    let mut entities = Vec::new();
    let chunk = &world.chunks[0];
    let mut rng = StdRng::seed_from_u64(world.seed as u64 + 1000);

    let mut entity_counter: u32 = 0;

    for y in 0..world.height {
        for x in 0..world.width {
            let tile = chunk.get_tile(x, y);

            // Only place things on grass
            if tile != TileType::Grass {
                continue;
            }

            // Don't place near spawn (center ±3)
            let cx = world.width / 2;
            let cy = world.height / 2;
            if (x - cx).abs() <= 3 && (y - cy).abs() <= 3 {
                continue;
            }

            let roll: f32 = rng.gen();

            // ~8% chance of tree on grass
            if roll < 0.08 {
                entity_counter += 1;
                entities.push(EntityInstance {
                    entity_id: format!("entity_{:06}", entity_counter),
                    definition_id: "vegetation.tree.pine.large".to_string(),
                    x,
                    y,
                    state: "normal".to_string(),
                    persistent: false,
                });
            }
            // ~3% chance of rock on grass
            else if roll < 0.11 {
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
        }
    }

    entities
}
