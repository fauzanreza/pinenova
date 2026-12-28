use std::collections::{HashMap, HashSet};
use noise::{NoiseFn, Perlin};
use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};
use serde::{Deserialize, Serialize};
use crate::models::entity::EntityInstance;
use crate::models::tilemap::TileType;

/// Exact Minecraft-style chunk dimension (16x16 tiles per chunk).
pub const INF_CHUNK_SIZE: i32 = 16;
/// Village region size (32x32 tiles = 2x2 chunks of 16x16).
pub const INF_REGION_SIZE: i32 = 32;
/// World border radius (30,000,000 tiles — matching Minecraft's ±30M world border!).
pub const WORLD_BORDER: i32 = 30_000_000;

/// Checks whether `(x, y)` is inside the active world's bounds (supports both Finite centered worlds & Infinite ±30M!).
#[inline]
pub fn is_within_world_bounds(x: i32, y: i32, width: i32, height: i32) -> bool {
    if width >= WORLD_BORDER || height >= WORLD_BORDER {
        x.abs() <= WORLD_BORDER && y.abs() <= WORLD_BORDER
    } else {
        let half_w = width / 2;
        let half_h = height / 2;
        x >= -half_w && x < width - half_w && y >= -half_h && y < height - half_h
    }
}

/// Payload returned by `get_chunks_batch` for each 16x16 chunk.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct StreamedChunk {
    pub cx: i32,
    pub cy: i32,
    pub size: i32,
    pub tiles: Vec<i32>,
    pub entities: Vec<EntityInstance>,
}

/// Deterministic fast spatial hash for `(seed, x, y)`.
#[inline]
pub fn hash_coords(seed: u32, x: i32, y: i32) -> u64 {
    let mut h = (seed as u64).wrapping_mul(0x9E3779B97F4A7C15);
    h ^= (x as i64 as u64).wrapping_mul(0xBF58476D1CE4E5B9);
    h = (h ^ (h >> 30)).wrapping_mul(0x94D049BB133111EB);
    h ^= (y as i64 as u64).wrapping_mul(0xD6E8FEB86659FD93);
    h ^ (h >> 31)
}

/// Returns the village plaza center `(vx, vy)` for region `(rx, ry)` if that region hosts a village.
/// - Region `(0, 0)` ALWAYS hosts the Starter Village at `(7, -6)` near spawn `(0, 0)`.
/// - Every other 32x32 region has a deterministic 65% chance to host a complete village!
pub fn region_village_center(seed: u32, rx: i32, ry: i32) -> Option<(i32, i32)> {
    if rx == 0 && ry == 0 {
        return Some((7, -6));
    }
    let h = hash_coords(seed.wrapping_add(777), rx, ry);
    if (h % 100) >= 65 {
        return None;
    }
    let ox = 10 + ((h >> 8) % 12) as i32;
    let oy = 10 + ((h >> 16) % 12) as i32;
    Some((rx * INF_REGION_SIZE + ox, ry * INF_REGION_SIZE + oy))
}

/// Pure O(1) coordinate-based terrain sampler!
/// Works identically at `(0, 0)` or `(29_000_000, -29_000_000)` with ZERO full-world memory.
pub fn sample_base_tile(seed: u32, terrain_type: &str, x: i32, y: i32) -> TileType {
    // 1. Guaranteed walkable spawn clearing around (0, 0)
    if x.abs() <= 3 && y.abs() <= 3 {
        return if terrain_type.eq_ignore_ascii_case("desert") {
            TileType::Sand
        } else {
            TileType::Grass
        };
    }

    // 2. Check nearby village regions (current region + 1-neighbor overlap for crossroads/yards)
    let rx0 = x.div_euclid(INF_REGION_SIZE);
    let ry0 = y.div_euclid(INF_REGION_SIZE);
    for dry in -1..=1 {
        for drx in -1..=1 {
            if let Some((vx, vy)) = region_village_center(seed, rx0 + drx, ry0 + dry) {
                let dx = x - vx;
                let dy = y - vy;
                if dx.abs() <= 11 && dy.abs() <= 11 {
                    // Central 5x5 cobblestone plaza
                    if dx.abs() <= 2 && dy.abs() <= 2 {
                        return TileType::Road;
                    }
                    // Main crossroads (9 tiles N/S/E/W)
                    if (dx == 0 && dy.abs() <= 9) || (dy == 0 && dx.abs() <= 9) {
                        return TileType::Road;
                    }
                    // Communal wheat garden (4x3 Dirt east of plaza)
                    if dx >= 4 && dx <= 7 && dy >= -1 && dy <= 1 {
                        return TileType::Dirt;
                    }
                    // 4 cottage yards & doorstep paths
                    let house_doors = [(-5, -3), (5, -3), (-5, 5), (5, 5)];
                    for (hdx, hdy) in house_doors {
                        // Path connecting doorstep to crossroad
                        if dx == hdx {
                            if hdy < 0 && dy >= hdy + 1 && dy <= 0 {
                                return TileType::Road;
                            }
                            if hdy > 0 && dy >= 0 && dy <= hdy + 1 {
                                return TileType::Road;
                            }
                        }
                        // Flat lush grass yard around cottage
                        if dx >= hdx - 2 && dx <= hdx + 2 && dy >= hdy - 3 && dy <= hdy + 1 {
                            return TileType::Grass;
                        }
                    }
                }
            }
        }
    }

    // 3. Mod custom structures (deterministic per region!)
    let mod_structures = crate::game::mods::get_mod_structures();
    if !mod_structures.is_empty() {
        let t_low = terrain_type.to_lowercase();
        for (s_idx, s) in mod_structures.iter().enumerate() {
            let b_low = s.biome.to_lowercase();
            if b_low != "any" && b_low != t_low {
                continue;
            }
            let sh = s.layout.len() as i32;
            let sw = s.layout.iter().map(|r| r.len()).max().unwrap_or(0) as i32;
            if sw == 0 || sh == 0 {
                continue;
            }
            let h = hash_coords(seed.wrapping_add(9090 + s_idx as u32 * 31), rx0, ry0);
            let roll = (h % 1000) as f32 / 1000.0;
            if roll <= s.spawn_chance.clamp(0.0, 1.0) {
                let sx = rx0 * INF_REGION_SIZE + 4 + ((h >> 12) % ((INF_REGION_SIZE - sw - 8).max(1) as u64)) as i32;
                let sy = ry0 * INF_REGION_SIZE + 4 + ((h >> 24) % ((INF_REGION_SIZE - sh - 8).max(1) as u64)) as i32;
                if x >= sx && x < sx + sw && y >= sy && y < sy + sh && (sx.abs() > 6 || sy.abs() > 6) {
                    if let Some(row) = s.layout.get((y - sy) as usize) {
                        if let Some(ch) = row.chars().nth((x - sx) as usize) {
                            match ch {
                                '#' => return TileType::Wall,
                                '.' | 'D' => return TileType::Floor,
                                'R' => return TileType::Road,
                                'G' => return TileType::Dirt,
                                _ => {}
                            }
                        }
                    }
                }
            }
        }
    }

    // 4. Infinite Perlin noise terrain
    let perlin = Perlin::new(seed);
    let scale = 0.075;
    let nx = x as f64 * scale;
    let ny = y as f64 * scale;
    let elevation = perlin.get([nx, ny]);

    let (water_th, sand_th, stone_th) = match terrain_type.to_lowercase().as_str() {
        "desert" => (-0.50, 1.0, 0.80),
        "winter" => (-0.30, -0.15, 0.42),
        _ => (-0.25, -0.10, 0.55),
    };

    if elevation < water_th {
        if elevation < water_th - 0.2 {
            TileType::DeepWater
        } else {
            TileType::Water
        }
    } else if elevation < sand_th {
        TileType::Sand
    } else if elevation > stone_th {
        TileType::Stone
    } else {
        let dirt_noise = perlin.get([nx * 2.5, ny * 2.5 + 100.0]);
        if dirt_noise > 0.42 {
            TileType::Dirt
        } else {
            TileType::Grass
        }
    }
}

/// Checks if `(x, y)` is inside any village cottage yard so random trees don't block doors.
fn is_in_any_village_yard(seed: u32, x: i32, y: i32) -> bool {
    let rx0 = x.div_euclid(INF_REGION_SIZE);
    let ry0 = y.div_euclid(INF_REGION_SIZE);
    for dry in -1..=1 {
        for drx in -1..=1 {
            if let Some((vx, vy)) = region_village_center(seed, rx0 + drx, ry0 + dry) {
                if (x - vx).abs() <= 9 && (y - vy).abs() <= 9 {
                    return true;
                }
            }
        }
    }
    false
}

/// Generates a single 16x16 chunk (tiles + deterministic entities) on-the-fly in <0.5ms!
pub fn generate_infinite_chunk(
    seed: u32,
    terrain_type: &str,
    cx: i32,
    cy: i32,
    tile_overrides: &HashMap<(i32, i32), i32>,
    removed_ids: &HashSet<String>,
    extra_entities: &[EntityInstance],
) -> StreamedChunk {
    let start_x = cx * INF_CHUNK_SIZE;
    let start_y = cy * INF_CHUNK_SIZE;
    let mut tiles = Vec::with_capacity((INF_CHUNK_SIZE * INF_CHUNK_SIZE) as usize);
    let mut entities = Vec::new();

    // 1. Sample 16x16 tiles (applying any player overrides like tilled Dirt)
    for ly in 0..INF_CHUNK_SIZE {
        for lx in 0..INF_CHUNK_SIZE {
            let wx = start_x + lx;
            let wy = start_y + ly;
            let tid = if let Some(&ov) = tile_overrides.get(&(wx, wy)) {
                ov
            } else {
                sample_base_tile(seed, terrain_type, wx, wy) as i32
            };
            tiles.push(tid);
        }
    }

    // 2. Place deterministic Village Landmarks (Well, 4 Cottages, 4 Street Lamps, Campfire, Crops)
    //    for any village whose features land inside this 16x16 chunk!
    let rx0 = start_x.div_euclid(INF_REGION_SIZE);
    let ry0 = start_y.div_euclid(INF_REGION_SIZE);
    let house_styles = ["structure.house.red", "structure.house.blue", "structure.house.green", "structure.house.red"];

    let in_chunk = |wx: i32, wy: i32| -> bool {
        wx >= start_x && wx < start_x + INF_CHUNK_SIZE && wy >= start_y && wy < start_y + INF_CHUNK_SIZE
    };

    for dry in -1..=1 {
        for drx in -1..=1 {
            let rx = rx0 + drx;
            let ry = ry0 + dry;
            if let Some((vx, vy)) = region_village_center(seed, rx, ry) {
                let vtag = format!("r{}_{}", rx, ry);

                if in_chunk(vx, vy) {
                    let id = format!("well_{}", vtag);
                    if !removed_ids.contains(&id) {
                        entities.push(EntityInstance {
                            entity_id: id,
                            definition_id: "structure.village.well".into(),
                            x: vx,
                            y: vy,
                            state: "normal".into(),
                            persistent: true,
                        });
                    }
                }

                // 4 Stardew exterior cottages
                let house_doors = [(vx - 5, vy - 3), (vx + 5, vy - 3), (vx - 5, vy + 5), (vx + 5, vy + 5)];
                for (h_idx, (hx, hy)) in house_doors.iter().enumerate() {
                    if in_chunk(*hx, *hy) {
                        let id = format!("house_{}_{}", vtag, h_idx);
                        if !removed_ids.contains(&id) {
                            let style_idx = ((rx.abs() + ry.abs()) as usize + h_idx) % house_styles.len();
                            entities.push(EntityInstance {
                                entity_id: id,
                                definition_id: house_styles[style_idx].into(),
                                x: *hx,
                                y: *hy,
                                state: format!("Rumah Desa ({},{}) #{}", rx, ry, h_idx + 1),
                                persistent: true,
                            });
                        }
                    }
                }

                // 4 Street lamps
                for (l_idx, (lx, ly)) in [(vx - 2, vy - 2), (vx + 2, vy - 2), (vx - 2, vy + 2), (vx + 2, vy + 2)].iter().enumerate() {
                    if in_chunk(*lx, *ly) {
                        let id = format!("lamp_{}_{}", vtag, l_idx);
                        if !removed_ids.contains(&id) {
                            entities.push(EntityInstance {
                                entity_id: id,
                                definition_id: "structure.village.lamp".into(),
                                x: *lx,
                                y: *ly,
                                state: "lit".into(),
                                persistent: true,
                            });
                        }
                    }
                }

                // Village campfire
                if in_chunk(vx + 2, vy + 1) {
                    let id = format!("campfire_{}", vtag);
                    if !removed_ids.contains(&id) {
                        entities.push(EntityInstance {
                            entity_id: id,
                            definition_id: "structure.campfire.lit".into(),
                            x: vx + 2,
                            y: vy + 1,
                            state: "lit".into(),
                            persistent: true,
                        });
                    }
                }

                // Village communal wheat garden crops
                for gdy in -1..=1 {
                    for gdx in 4..=7 {
                        let gx = vx + gdx;
                        let gy = vy + gdy;
                        if in_chunk(gx, gy) {
                            let id = format!("vcrop_{}_{}_{}", vtag, gdx, gdy);
                            if !removed_ids.contains(&id) {
                                entities.push(EntityInstance {
                                    entity_id: id,
                                    definition_id: "vegetation.crop.wheat".into(),
                                    x: gx,
                                    y: gy,
                                    state: "stage_1".into(),
                                    persistent: true,
                                });
                            }
                        }
                    }
                }
            }
        }
    }

    // 3. Deterministic natural flora, giant trees, iron ore veins, and hidden treasure chests
    let chunk_seed = hash_coords(seed.wrapping_add(1000), cx, cy);
    let mut rng = StdRng::seed_from_u64(chunk_seed);

    for ly in 0..INF_CHUNK_SIZE {
        for lx in 0..INF_CHUNK_SIZE {
            let wx = start_x + lx;
            let wy = start_y + ly;
            if wx.abs() <= 3 && wy.abs() <= 3 {
                continue;
            }
            if is_in_any_village_yard(seed, wx, wy) {
                continue;
            }

            let tile_id = tiles[(ly * INF_CHUNK_SIZE + lx) as usize];
            let tile = TileType::from_i32(tile_id);
            let roll: f32 = rng.gen();
            let id = format!("ent_{}_{}", wx, wy);
            if removed_ids.contains(&id) {
                continue;
            }

            if tile == TileType::Stone {
                if roll < 0.09 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.iron.vein".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.16 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                }
                continue;
            }

            if tile != TileType::Grass {
                continue;
            }

            if roll < 0.015 && sample_base_tile(seed, terrain_type, wx + 1, wy) == TileType::Grass {
                let def = if rng.gen_bool(0.6) { "vegetation.tree.giant_oak" } else { "vegetation.tree.giant_pine" };
                entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.075 {
                let tr: f32 = rng.gen();
                let def = if tr < 0.30 { "vegetation.tree.oak" }
                    else if tr < 0.55 { "vegetation.tree.pine.large" }
                    else if tr < 0.72 { "vegetation.tree.cherry" }
                    else if tr < 0.87 { "vegetation.tree.maple" }
                    else { "vegetation.tree.apple" };
                entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.095 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.bush.berry".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.145 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.flower.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.185 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.fern.tuft".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.205 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.mushroom.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.218 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.stump.mossy".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.238 {
                entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.244 {
                entities.push(EntityInstance { entity_id: id, definition_id: "structure.chest.treasure".into(), x: wx, y: wy, state: "closed".into(), persistent: true });
            }
        }
    }

    // 4. Merge any player-placed / player-planted entities inside this chunk
    for extra in extra_entities {
        if in_chunk(extra.x, extra.y) && !removed_ids.contains(&extra.entity_id) {
            // Replace if same entity_id exists (e.g. watered village crop!)
            if let Some(pos) = entities.iter().position(|e| e.entity_id == extra.entity_id) {
                entities[pos] = extra.clone();
            } else {
                entities.push(extra.clone());
            }
        }
    }

    StreamedChunk {
        cx,
        cy,
        size: INF_CHUNK_SIZE,
        tiles,
        entities,
    }
}
