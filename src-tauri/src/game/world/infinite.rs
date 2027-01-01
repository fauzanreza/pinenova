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
/// - Region `(0, 0)` in Village mode ALWAYS hosts the Starter Village at `(20, 0)`
///   cleanly connected via a straight road from the Starter Ranch east gate `(4, 0)` with ZERO overlap!
/// - Every other 32x32 region has a deterministic 65% chance to host a complete village!
pub fn region_village_center(seed: u32, rx: i32, ry: i32) -> Option<(i32, i32)> {
    if rx == 0 && ry == 0 {
        return Some((20, 0));
    }
    let h = hash_coords(seed.wrapping_add(777), rx, ry);
    if (h % 100) >= 65 {
        return None;
    }
    let ox = 10 + ((h >> 8) % 12) as i32;
    let oy = 10 + ((h >> 16) % 12) as i32;
    Some((rx * INF_REGION_SIZE + ox, ry * INF_REGION_SIZE + oy))
}

/// Canonical City building lots: `(door_x, door_y, definition_id, label)`
/// Uses 100% bespoke modern City architecture (Townhouse, City Hall, Mini-Mart, Cafe, High-Rise Towers!)
pub const CITY_LOTS: &[(i32, i32, &str, &str)] = &[
    (-8, -6, "structure.house.city_townhouse", "Rumah Kota (Rumahmu)"),
    (8, -6, "structure.house.city_hall", "Balai Kota (Wali Kota Ardi)"),
    (-8, 7, "structure.shop.city_mart", "Koperasi Pusat Kota"),
    (8, 7, "structure.shop.city_cafe", "Kafe & Toko Bunga Maya"),
    (-8, -12, "structure.house.city_tower", "Apartemen Bram Wijaya"),
    (8, -12, "structure.house.city_tower", "Apartemen Keluarga Santoso"),
    (-8, 12, "structure.house.city_townhouse", "Rumah Sinta & Raka"),
    (8, 12, "structure.clinic.main", "Klinik Kota Pinenova"),
];

/// 8 distinct ecological biomes (Winter is a season/weather, NOT a biome!).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum BiomeKind {
    PineValley,
    SakuraGrove,
    BambooHighlands,
    GoldenSavanna,
    SunlitDesert,
    RedCanyon,
    EmeraldSwamp,
    CoastalArchipelago,
}

impl BiomeKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            BiomeKind::PineValley => "PineValley",
            BiomeKind::SakuraGrove => "SakuraGrove",
            BiomeKind::BambooHighlands => "BambooHighlands",
            BiomeKind::GoldenSavanna => "GoldenSavanna",
            BiomeKind::SunlitDesert => "SunlitDesert",
            BiomeKind::RedCanyon => "RedCanyon",
            BiomeKind::EmeraldSwamp => "EmeraldSwamp",
            BiomeKind::CoastalArchipelago => "CoastalArchipelago",
        }
    }
}

/// Pure O(1) Minecraft-style climate biome sampler.
/// - `"Mixed"` (default) distributes all 8 biomes organically across the infinite world using
///   low-frequency Temperature × Moisture 2D Perlin fields while keeping spawn in cozy Pine Valley.
/// - Named biomes lock the world to that specific biome (backward-compatible with `"Forest"` / `"Desert"`).
pub fn sample_biome_at(seed: u32, terrain_type: &str, x: i32, y: i32) -> BiomeKind {
    match terrain_type.to_lowercase().as_str() {
        "pinevalley" | "forest" => return BiomeKind::PineValley,
        "sakuragrove" | "sakura" => return BiomeKind::SakuraGrove,
        "bamboohighlands" | "bamboo" => return BiomeKind::BambooHighlands,
        "goldensavanna" | "savanna" => return BiomeKind::GoldenSavanna,
        "sunlitdesert" | "desert" => return BiomeKind::SunlitDesert,
        "redcanyon" | "canyon" => return BiomeKind::RedCanyon,
        "emeraldswamp" | "swamp" => return BiomeKind::EmeraldSwamp,
        "coastalarchipelago" | "coastal" => return BiomeKind::CoastalArchipelago,
        _ => {} // "mixed" (default!) or unknown -> automatic 8-biome climate distribution!
    }

    // Keep the player's starting village cozy in Pine Valley
    if x.abs() <= 40 && y.abs() <= 40 {
        return BiomeKind::PineValley;
    }

    let temp_p = Perlin::new(seed.wrapping_add(1013));
    let moist_p = Perlin::new(seed.wrapping_add(7919));
    let scale = 0.0062;
    let temp = temp_p.get([x as f64 * scale, y as f64 * scale]);
    let moist = moist_p.get([x as f64 * scale + 37.5, y as f64 * scale - 21.3]);

    // 2D climate matrix dividing the infinite world organically into all 8 biomes
    if temp < -0.22 {
        if moist > 0.12 {
            BiomeKind::PineValley
        } else if moist > -0.22 {
            BiomeKind::BambooHighlands
        } else {
            BiomeKind::RedCanyon
        }
    } else if temp < 0.16 {
        if moist > 0.24 {
            BiomeKind::EmeraldSwamp
        } else if moist > -0.05 {
            BiomeKind::SakuraGrove
        } else if moist > -0.28 {
            BiomeKind::PineValley
        } else {
            BiomeKind::GoldenSavanna
        }
    } else {
        if moist > 0.20 {
            BiomeKind::CoastalArchipelago
        } else if moist > -0.10 {
            BiomeKind::GoldenSavanna
        } else if moist > -0.34 {
            BiomeKind::RedCanyon
        } else {
            BiomeKind::SunlitDesert
        }
    }
}

/// Checks whether `(x, y)` is inside the ocean exclusion zone (at least 4 chunks / 64 tiles from spawn
/// and 3 chunks / 48 tiles from any procedural village center — oceans NEVER spawn inside villages!).
fn is_near_any_settlement_for_ocean(seed: u32, structure_type: &str, x: i32, y: i32) -> bool {
    // 4-chunk (64-tile) safe radius around origin spawn/ranch/city
    if x.abs() <= 64 && y.abs() <= 64 {
        return true;
    }
    if structure_type.eq_ignore_ascii_case("none") {
        return false;
    }
    let rx0 = x.div_euclid(INF_REGION_SIZE);
    let ry0 = y.div_euclid(INF_REGION_SIZE);
    for dry in -1..=1 {
        for drx in -1..=1 {
            if let Some((vx, vy)) = region_village_center(seed, rx0 + drx, ry0 + dry) {
                if (x - vx).abs() <= 48 && (y - vy).abs() <= 48 {
                    return true;
                }
            }
        }
    }
    false
}

/// Backward-compatible O(1) terrain sampler (defaults to `"Village"`).
pub fn sample_base_tile(seed: u32, terrain_type: &str, x: i32, y: i32) -> TileType {
    sample_base_tile_for_mode(seed, terrain_type, "Village", x, y)
}

/// Pure O(1) coordinate-based terrain sampler with full `"None"` / `"Village"` / `"City"` support
/// and Automatic Road-to-Building Connection Mapping!
pub fn sample_base_tile_for_mode(
    seed: u32,
    terrain_type: &str,
    structure_type: &str,
    x: i32,
    y: i32,
) -> TileType {
    let flat_ground = match terrain_type.to_lowercase().as_str() {
        "desert" | "sunlitdesert" => TileType::Sand,
        "sakuragrove" | "sakura" => TileType::SakuraGrass,
        "bamboohighlands" | "bamboo" => TileType::BambooGrass,
        "goldensavanna" | "savanna" => TileType::SavannaGrass,
        "redcanyon" | "canyon" => TileType::RedClay,
        "emeraldswamp" | "swamp" => TileType::SwampMud,
        _ => TileType::Grass,
    };
    let mode_low = structure_type.to_lowercase();

    // =========================================================================
    // MODE A: "None" (Kosong / Alam Liar Perintis) — pure nature + safe clearing
    // =========================================================================
    if mode_low == "none" {
        if x.abs() <= 7 && y.abs() <= 7 {
            return flat_ground;
        }
    }
    // =========================================================================
    // MODE B: "City" (Kota Modern) — Aspal Jalan Raya, Trotoar, Grand Plaza & 8 Gedung Modern!
    // =========================================================================
    else if mode_low == "city" {
        if x.abs() <= 22 && y.abs() <= 22 {
            // Grand Plaza 7x7 at origin (0, 0) paved with clean Sidewalk marble/stone!
            if x.abs() <= 3 && y.abs() <= 3 {
                return TileType::Sidewalk;
            }
            // Main Asphalt Boulevard (center lane x=0 or y=0, 1 tile wide with sidewalks flanking!)
            if (x == 0 && y.abs() <= 18) || (y == 0 && x.abs() <= 18) {
                return TileType::Asphalt;
            }
            // Outer City Asphalt Ring Road at |x|=14 or |y|=14
            if (x.abs() == 14 && y.abs() <= 14) || (y.abs() == 14 && x.abs() <= 14) {
                return TileType::Asphalt;
            }
            // Flanking Boulevard Sidewalks (|x|=1 or |y|=1) & Ring Road Sidewalks (|x|=13/15 or |y|=13/15)
            if (x.abs() == 1 && y.abs() <= 18)
                || (y.abs() == 1 && x.abs() <= 18)
                || ((x.abs() == 13 || x.abs() == 15) && y.abs() <= 15)
                || ((y.abs() == 13 || y.abs() == 15) && x.abs() <= 15)
            {
                return TileType::Sidewalk;
            }
            // Auto-connect every City building doorstep cleanly to the Boulevard or Ring Road via Sidewalk!
            for &(bx, by, _, _) in CITY_LOTS {
                if x == bx {
                    if by == -6 && y >= by + 1 && y <= -1 {
                        return TileType::Sidewalk;
                    }
                    if by == 7 && y >= 1 && y <= by + 1 {
                        return TileType::Sidewalk;
                    }
                    if by == -12 && y >= -14 && y <= by + 1 {
                        return TileType::Sidewalk;
                    }
                    if by == 12 && y >= by + 1 && y <= 14 {
                        return TileType::Sidewalk;
                    }
                }
                if (by == -12 || by == 12)
                    && y == by + 1
                    && ((bx < 0 && x >= bx && x <= -1) || (bx > 0 && x >= 1 && x <= bx))
                {
                    return TileType::Sidewalk;
                }
            }
            // City Park flower beds beside plaza (lush manicured grass)
            return flat_ground;
        }
    }
    // =========================================================================
    // MODE C: "Village" (Desa + Peternakan Kakek Darma) — Zero-Overlap Auto-Connected Layout
    // =========================================================================
    else {
        // 1. Starter Fenced Ranch Compound (-7..=4, -4..=3) + Negative-Prompt Buffer (-11..=8, -8..=7)
        if x >= -11 && x <= 8 && y >= -8 && y <= 7 {
            if x >= -6 && x <= -4 && y >= 1 && y <= 2 {
                return TileType::Dirt; // Neglected ranch soil waiting to be revived!
            }
            // Clean connected cobblestone path: Gubuk door (-4,0) -> Grandpa door (2,0) -> East Gate -> Village Road (y=0)!
            if (y == 0 && x >= -4 && x <= 8) || (x == -1 && y >= 0 && y <= 5) {
                return TileType::Road;
            }
            return flat_ground;
        }
        // Straight Village Connector Highway from Ranch East Gate (x=4..=14, y=0) into Starter Village (20, 0)
        // + Clinic yard & connected path at (11, -4) -> (11, 0)!
        if (x >= 4 && x <= 14 && y >= -2 && y <= 2) || (x >= 8 && x <= 14 && y >= -7 && y <= -1) {
            if y == 0 || (x == 11 && y >= -3 && y <= 0) {
                return TileType::Road;
            }
            return flat_ground;
        }
    }

    // 2. Check nearby village regions (enabled for "Village" & "City" outside central city; disabled for "None")
    if mode_low != "none" {
        let rx0 = x.div_euclid(INF_REGION_SIZE);
        let ry0 = y.div_euclid(INF_REGION_SIZE);
        for dry in -1..=1 {
            for drx in -1..=1 {
                let rx = rx0 + drx;
                let ry = ry0 + dry;
                if mode_low == "city" && rx == 0 && ry == 0 {
                    continue; // Origin region is the Grand City!
                }
                if let Some((vx, vy)) = region_village_center(seed, rx, ry) {
                    let dx = x - vx;
                    let dy = y - vy;
                    if dx.abs() <= 14 && dy.abs() <= 14 {
                        // Central 5x5 cobblestone plaza
                        if dx.abs() <= 2 && dy.abs() <= 2 {
                            return TileType::Road;
                        }
                        // Main crossroads (10 tiles N/S/E/W)
                        if (dx == 0 && dy.abs() <= 10) || (dy == 0 && dx.abs() <= 10) {
                            return TileType::Road;
                        }
                        // Communal wheat garden (3x3 Dirt east of plaza, cleanly north of road)
                        if dx >= 4 && dx <= 6 && dy >= 2 && dy <= 4 {
                            return TileType::Dirt;
                        }
                        // 4 symmetrical cottage/shop lots with AUTOMATIC doorstep-to-avenue road mapping!
                        let house_doors = [(-6, -4), (6, -4), (-6, 5), (6, 5)];
                        for (hdx, hdy) in house_doors {
                            if dx == hdx {
                                // Straight cobblestone walkway connecting door (hdx, hdy+1) directly to main road (dy=0)
                                if hdy < 0 && dy >= hdy + 1 && dy <= 0 {
                                    return TileType::Road;
                                }
                                if hdy > 0 && dy >= 0 && dy <= hdy + 1 {
                                    return TileType::Road;
                                }
                            }
                        }
                        // Entire ±14 village sanctuary stays flat safe ground (NO mountains/water!)
                        return flat_ground;
                    }
                }
            }
        }
    }

    // 3. Mod custom structures are spawned as Stardew top-down building sprites in generate_infinite_chunk()
    //    (NEVER stamped as hollow tile walls/floors on the overworld!).

    // 4. Infinite 8-Biome + Explorable Ocean Perlin Terrain (O(1))
    let biome = sample_biome_at(seed, terrain_type, x, y);
    let perlin = Perlin::new(seed);
    let scale = 0.075;
    let nx = x as f64 * scale;
    let ny = y as f64 * scale;
    let elevation = perlin.get([nx, ny]);

    // 4a. Explorable Oceans ("Laut") with randomized per-seed ratio — STRICTLY excluded near villages!
    let near_settlement = is_near_any_settlement_for_ocean(seed, structure_type, x, y);
    if !near_settlement {
        let ocean_p = Perlin::new(seed.wrapping_add(5381));
        let ocean_val = ocean_p.get([x as f64 * 0.0052, y as f64 * 0.0052]);
        // Randomized ocean ratio per world seed (-0.27 to -0.14; Coastal Archipelago has wider seas!)
        let seed_frac = ((seed.wrapping_mul(2654435761) >> 24) as f64) / 255.0;
        let base_ocean_th = -0.27 + seed_frac * 0.13;
        let ocean_th = if biome == BiomeKind::CoastalArchipelago {
            base_ocean_th + 0.18
        } else {
            base_ocean_th
        };
        if ocean_val < ocean_th {
            // Occasional small sandy treasure islands out in the open sea!
            if elevation > 0.56 {
                return TileType::Sand;
            }
            if ocean_val < ocean_th - 0.10 {
                return TileType::DeepWater;
            }
            return TileType::Water;
        } else if ocean_val < ocean_th + 0.055 {
            // Natural sandy beach coastline framing the ocean!
            return TileType::Sand;
        }
    }

    // 4b. Biome-specific elevation, ground turf & 2.5D mesa/cliff escarpments!
    let (water_th, sand_th, stone_th) = match biome {
        BiomeKind::SunlitDesert => (-0.52, 0.70, 0.72),
        BiomeKind::RedCanyon => (-0.44, -0.32, 0.22),
        BiomeKind::EmeraldSwamp => (-0.05, -0.02, 0.68),
        BiomeKind::CoastalArchipelago => (-0.12, 0.20, 0.62),
        BiomeKind::BambooHighlands => (-0.30, -0.20, 0.36),
        BiomeKind::GoldenSavanna => (-0.40, -0.18, 0.56),
        BiomeKind::SakuraGrove => (-0.26, -0.14, 0.56),
        BiomeKind::PineValley => (-0.25, -0.10, 0.52),
    };

    if elevation < water_th {
        if elevation < water_th - 0.20 && !near_settlement {
            TileType::DeepWater
        } else {
            TileType::Water
        }
    } else if elevation < sand_th {
        TileType::Sand
    } else if elevation > stone_th {
        // Red Canyon & Sunlit Desert form dramatic jutting terracotta mesas (RedCliff)!
        if matches!(biome, BiomeKind::RedCanyon | BiomeKind::SunlitDesert) {
            TileType::RedCliff
        } else {
            TileType::Stone
        }
    } else {
        let dirt_noise = perlin.get([nx * 2.5, ny * 2.5 + 100.0]);
        let dirt_th = match biome {
            BiomeKind::RedCanyon => 0.52,
            BiomeKind::GoldenSavanna => 0.32,
            BiomeKind::EmeraldSwamp => 0.55,
            _ => 0.44,
        };
        if dirt_noise > dirt_th {
            TileType::Dirt
        } else {
            match biome {
                BiomeKind::PineValley => TileType::Grass,
                BiomeKind::SakuraGrove => TileType::SakuraGrass,
                BiomeKind::BambooHighlands => TileType::BambooGrass,
                BiomeKind::GoldenSavanna => TileType::SavannaGrass,
                BiomeKind::SunlitDesert => TileType::Sand,
                BiomeKind::RedCanyon => TileType::RedClay,
                BiomeKind::EmeraldSwamp => TileType::SwampMud,
                BiomeKind::CoastalArchipelago => TileType::Grass,
            }
        }
    }
}

/// Checks if `(x, y)` is inside any village/city/pioneer sanctuary so random trees/boulders don't block doors.
fn is_in_any_village_yard(seed: u32, structure_type: &str, x: i32, y: i32) -> bool {
    let mode_low = structure_type.to_lowercase();
    if mode_low == "none" {
        return x.abs() <= 6 && y.abs() <= 6;
    }
    if mode_low == "city" && x.abs() <= 21 && y.abs() <= 21 {
        return true;
    }
    if mode_low != "city" {
        // Ranch sanctuary + highway connector + Village Clinic yard
        if (x >= -10 && x <= 7 && y >= -7 && y <= 6)
            || (x >= 4 && x <= 14 && y >= -2 && y <= 2)
            || (x >= 8 && x <= 14 && y >= -7 && y <= -1)
        {
            return true;
        }
    }
    let rx0 = x.div_euclid(INF_REGION_SIZE);
    let ry0 = y.div_euclid(INF_REGION_SIZE);
    for dry in -1..=1 {
        for drx in -1..=1 {
            let rx = rx0 + drx;
            let ry = ry0 + dry;
            if mode_low == "city" && rx == 0 && ry == 0 {
                continue;
            }
            if let Some((vx, vy)) = region_village_center(seed, rx, ry) {
                if (x - vx).abs() <= 13 && (y - vy).abs() <= 13 {
                    return true;
                }
            }
        }
    }
    false
}

/// Backward-compatible chunk generator (defaults to `"Village"`).
pub fn generate_infinite_chunk(
    seed: u32,
    terrain_type: &str,
    cx: i32,
    cy: i32,
    tile_overrides: &HashMap<(i32, i32), i32>,
    removed_ids: &HashSet<String>,
    extra_entities: &[EntityInstance],
) -> StreamedChunk {
    generate_infinite_chunk_for_mode(
        seed,
        terrain_type,
        "Village",
        cx,
        cy,
        tile_overrides,
        removed_ids,
        extra_entities,
    )
}

/// Generates a single 16x16 chunk (tiles + deterministic entities) on-the-fly in <0.5ms
/// tailored to `"None"` (Wilderness), `"Village"` (Ranch + Villages), or `"City"` (Grand City)!
#[allow(clippy::too_many_arguments)]
pub fn generate_infinite_chunk_for_mode(
    seed: u32,
    terrain_type: &str,
    structure_type: &str,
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
    let mode_low = structure_type.to_lowercase();

    // 1. Sample 16x16 tiles (applying any player overrides like tilled Dirt)
    for ly in 0..INF_CHUNK_SIZE {
        for lx in 0..INF_CHUNK_SIZE {
            let wx = start_x + lx;
            let wy = start_y + ly;
            let tid = if let Some(&ov) = tile_overrides.get(&(wx, wy)) {
                ov
            } else {
                sample_base_tile_for_mode(seed, terrain_type, structure_type, wx, wy) as i32
            };
            tiles.push(tid);
        }
    }

    let rx0 = start_x.div_euclid(INF_REGION_SIZE);
    let ry0 = start_y.div_euclid(INF_REGION_SIZE);
    let house_styles = ["structure.house.red", "structure.house.blue", "structure.house.green", "structure.house.red"];

    let in_chunk = |wx: i32, wy: i32| -> bool {
        wx >= start_x && wx < start_x + INF_CHUNK_SIZE && wy >= start_y && wy < start_y + INF_CHUNK_SIZE
    };

    // =========================================================================
    // 1.5. Mode-specific Origin Landmarks ("None" vs "City" vs "Village")
    // =========================================================================
    if mode_low == "none" {
        // Pure Wilderness Pioneer Start: only a warm starter campfire at (1, -1)!
        if in_chunk(1, -1) && !removed_ids.contains("pioneer_campfire") {
            entities.push(EntityInstance {
                entity_id: "pioneer_campfire".into(),
                definition_id: "structure.campfire.lit".into(),
                x: 1,
                y: -1,
                state: "lit".into(),
                persistent: true,
            });
        }
    } else if mode_low == "city" {
        // Grand City Center at Origin (0, 0) — Modern Marble Fountain!
        if in_chunk(0, 0) && !removed_ids.contains("city_grand_fountain") {
            entities.push(EntityInstance {
                entity_id: "city_grand_fountain".into(),
                definition_id: "structure.city.fountain".into(),
                x: 0,
                y: 0,
                state: "normal".into(),
                persistent: true,
            });
        }
        // 8 Symmetrical Modern City Buildings (all auto-connected via Sidewalk to Asphalt Boulevard & Ring Road!)
        for (idx, &(bx, by, def_id, label)) in CITY_LOTS.iter().enumerate() {
            if in_chunk(bx, by) {
                let id = format!("city_bldg_{}", idx);
                if !removed_ids.contains(&id) {
                    entities.push(EntityInstance {
                        entity_id: id,
                        definition_id: def_id.into(),
                        x: bx,
                        y: by,
                        state: label.into(),
                        persistent: true,
                    });
                }
            }
        }
        // Modern City Street Lamps lining the Sidewalks!
        let city_lamps = [
            (-3, -3), (3, -3), (-3, 3), (3, 3),
            (-2, -9), (2, -9), (-2, 9), (2, 9),
            (-11, -2), (11, -2), (-11, 2), (11, 2),
        ];
        for (l_idx, &(lx, ly)) in city_lamps.iter().enumerate() {
            if in_chunk(lx, ly) {
                let id = format!("city_lamp_{}", l_idx);
                if !removed_ids.contains(&id) {
                    entities.push(EntityInstance {
                        entity_id: id,
                        definition_id: "structure.city.lamp".into(),
                        x: lx,
                        y: ly,
                        state: "lit".into(),
                        persistent: true,
                    });
                }
            }
        }
        // City Park flower beds beside Grand Plaza
        for &(fx, fy) in &[(-4, -4), (4, -4), (-4, 4), (4, 4), (-5, -4), (5, -4), (-5, 4), (5, 4)] {
            if in_chunk(fx, fy) {
                let id = format!("city_flower_{}_{}", fx, fy);
                if !removed_ids.contains(&id) {
                    entities.push(EntityInstance {
                        entity_id: id,
                        definition_id: "vegetation.flower.patch".into(),
                        x: fx,
                        y: fy,
                        state: "normal".into(),
                        persistent: true,
                    });
                }
            }
        }
    } else {
        // Default "Village" Mode: Curated Starter Fenced Ranch Compound at Origin (0, 0)
        // Gubuk Perantau (-4, -1, golden straw roof), Rumah Kakek Darma (2, -1, terracotta red roof), & shared wooden perimeter fence!
        if in_chunk(-4, -1) && !removed_ids.contains("starter_cabin_perantau") {
            entities.push(EntityInstance {
                entity_id: "starter_cabin_perantau".into(),
                definition_id: "structure.house.cabin".into(),
                x: -4,
                y: -1,
                state: "Gubuk Perantau (Rumahmu)".into(),
                persistent: true,
            });
        }
        if in_chunk(2, -1) && !removed_ids.contains("starter_house_kakek_darma") {
            entities.push(EntityInstance {
                entity_id: "starter_house_kakek_darma".into(),
                definition_id: "structure.house.red".into(),
                x: 2,
                y: -1,
                state: "Rumah Kakek Darma".into(),
                persistent: true,
            });
        }
        // Village Medical Clinic along the highway connecting Ranch -> Village (11, -4)!
        if in_chunk(11, -4) && !removed_ids.contains("starter_village_clinic") {
            entities.push(EntityInstance {
                entity_id: "starter_village_clinic".into(),
                definition_id: "structure.clinic.main".into(),
                x: 11,
                y: -4,
                state: "Klinik Desa Lembah Pinus".into(),
                persistent: true,
            });
        }
        // Shared wooden fence surrounding both houses (with open south gate & east village highway gate!)
        for fy in -4..=3 {
            for fx in -7..=4 {
                let on_edge = fx == -7 || fx == 4 || fy == -4 || fy == 3;
                if !on_edge {
                    continue;
                }
                let is_south_gate = fy == 3 && (fx == -2 || fx == -1 || fx == 0);
                let is_east_gate = fx == 4 && (fy == -1 || fy == 0 || fy == 1);
                if is_south_gate || is_east_gate {
                    continue;
                }
                if in_chunk(fx, fy) {
                    let fid = format!("ranch_fence_{}_{}", fx, fy);
                    if !removed_ids.contains(&fid) {
                        entities.push(EntityInstance {
                            entity_id: fid,
                            definition_id: "structure.fence.wood".into(),
                            x: fx,
                            y: fy,
                            state: "ranch".into(),
                            persistent: true,
                        });
                    }
                }
            }
        }
    }

    // 2. Place deterministic Village Landmarks (Well, 4 Auto-Connected Cottages/Koperasi, Lamps, Campfire, Crops)
    //    Disabled in "None" mode; skipped for origin region (0, 0) in "City" mode!
    if mode_low != "none" {
    for dry in -1..=1 {
        for drx in -1..=1 {
            let rx = rx0 + drx;
            let ry = ry0 + dry;
            if mode_low == "city" && rx == 0 && ry == 0 {
                continue;
            }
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

                // 4 Stardew exterior cottages with explicit ownership metadata & auto-connected roads!
                // SE lot (index 3) is ALWAYS the Village Cooperative Shop ("Koperasi Desa") — 1 per village!
                let house_doors = [(vx - 6, vy - 4), (vx + 6, vy - 4), (vx - 6, vy + 5), (vx + 6, vy + 5)];
                let starter_owners = [
                    "Rumah Maya Lestari",
                    "Rumah Bram Wijaya",
                    "Rumah Kakek Oren",
                    "Koperasi Desa",
                ];
                for (h_idx, (hx, hy)) in house_doors.iter().enumerate() {
                    if in_chunk(*hx, *hy) {
                        let id = format!("house_{}_{}", vtag, h_idx);
                        if !removed_ids.contains(&id) {
                            let is_coop = h_idx == 3;
                            let def_id = if is_coop {
                                "structure.shop.koperasi"
                            } else {
                                let style_idx = ((rx.abs() + ry.abs()) as usize + h_idx) % house_styles.len();
                                house_styles[style_idx]
                            };
                            let label = if rx == 0 && ry == 0 {
                                starter_owners[h_idx].to_string()
                            } else if is_coop {
                                format!("Koperasi Desa ({},{})", rx, ry)
                            } else {
                                format!("Rumah Warga ({},{}) #{}", rx, ry, h_idx + 1)
                            };
                            entities.push(EntityInstance {
                                entity_id: id,
                                definition_id: def_id.into(),
                                x: *hx,
                                y: *hy,
                                state: label,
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

                // Guaranteed Visible Cave / Mine Entrance north of every village plaza (Stardew Valley style!)
                let (mx, my) = (vx, vy - 8);
                if in_chunk(mx, my) {
                    let id = format!("mine_entrance_{}", vtag);
                    if !removed_ids.contains(&id) {
                        entities.push(EntityInstance {
                            entity_id: id,
                            definition_id: "structure.mine_entrance".into(),
                            x: mx,
                            y: my,
                            state: "Gua Tambang".into(),
                            persistent: true,
                        });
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

                // Village communal vegetable, fruit & grain garden (cleanly south-east of plaza, never touching roads!)
                for gdy in 2..=4 {
                    for gdx in 4..=6 {
                        let gx = vx + gdx;
                        let gy = vy + gdy;
                        if in_chunk(gx, gy) {
                            let id = format!("vcrop_{}_{}_{}", vtag, gdx, gdy);
                            if !removed_ids.contains(&id) {
                                let crop_def = match (gdy, gdx) {
                                    (2, 4) => "vegetation.crop.carrot",
                                    (2, 5) => "vegetation.crop.cabbage",
                                    (2, 6) => "vegetation.crop.tomato",
                                    (3, 4) => "vegetation.crop.strawberry",
                                    (3, 5) => "vegetation.crop.eggplant",
                                    (3, 6) => "vegetation.crop.corn",
                                    (4, 4) => "vegetation.crop.wheat",
                                    (4, 5) => "vegetation.crop.blueberry",
                                    (4, 6) => if vx.abs() % 2 == 0 { "vegetation.crop.watermelon" } else { "vegetation.crop.pumpkin" },
                                    _ => "vegetation.crop.wheat",
                                };
                                let init_state = match (gdx + gdy + vx.abs()) % 3 {
                                    0 => "stage_2",
                                    1 => "stage_1_wet",
                                    _ => "stage_1_dry",
                                };
                                entities.push(EntityInstance {
                                    entity_id: id,
                                    definition_id: crop_def.into(),
                                    x: gx,
                                    y: gy,
                                    state: init_state.into(),
                                    persistent: true,
                                });
                            }
                        }
                    }
                }
            }
        }
    }
    } // end if mode_low != "none"

    // 3. Deterministic natural flora, giant trees, iron ore veins, and hidden treasure chests
    let chunk_seed = hash_coords(seed.wrapping_add(1000), cx, cy);
    let mut rng = StdRng::seed_from_u64(chunk_seed);

    for ly in 0..INF_CHUNK_SIZE {
        for lx in 0..INF_CHUNK_SIZE {
            let wx = start_x + lx;
            let wy = start_y + ly;
            // Negative-Prompt Exclusion Zone: keep settlements/ranch/city doors & main roads clear!
            // On the outer overgrown edges of Grandpa's old farmyard, scatter light Stardew-style weeds/bushes/stumps for the player to clear!
            if is_in_any_village_yard(seed, structure_type, wx, wy) {
                let is_outer_farm = !structure_type.eq_ignore_ascii_case("city")
                    && !structure_type.eq_ignore_ascii_case("none")
                    && (wx >= -10 && wx <= -3 && wy >= 2 && wy <= 6);
                if is_outer_farm {
                    let tile_id = tiles[(ly * INF_CHUNK_SIZE + lx) as usize];
                    let id = format!("ent_{}_{}", wx, wy);
                    if tile_id == TileType::Grass as i32 && !removed_ids.contains(&id) {
                        let r: f32 = rng.gen();
                        if r < 0.16 {
                            entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.fern.tuft".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                        } else if r < 0.26 {
                            entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.flower.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                        } else if r < 0.34 {
                            entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.stump.mossy".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                        } else if r < 0.40 {
                            entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                        } else if r < 0.47 {
                            entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.bush.berry".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                        }
                    }
                }
                continue;
            }

            let tile_id = tiles[(ly * INF_CHUNK_SIZE + lx) as usize];
            let tile = TileType::from_i32(tile_id);
            let biome = sample_biome_at(seed, terrain_type, wx, wy);
            let roll: f32 = rng.gen();
            let id = format!("ent_{}_{}", wx, wy);
            if removed_ids.contains(&id) {
                continue;
            }

            if tile == TileType::Stone || tile == TileType::RedCliff {
                let iron_chance = match biome {
                    BiomeKind::RedCanyon => 0.19,
                    BiomeKind::BambooHighlands => 0.13,
                    _ => 0.09,
                };
                if roll < iron_chance {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.iron.vein".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < iron_chance + 0.08 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                }
                continue;
            }

            // Desert & Coastal sandy beaches/islands have Saguaro Cacti, boulders & hidden treasure chests!
            if tile == TileType::Sand {
                if roll < 0.015 && matches!(biome, BiomeKind::CoastalArchipelago | BiomeKind::SunlitDesert) {
                    entities.push(EntityInstance { entity_id: id, definition_id: "structure.chest.treasure".into(), x: wx, y: wy, state: "closed".into(), persistent: true });
                } else if roll < 0.095 && biome == BiomeKind::SunlitDesert {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.cactus.desert".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.145 && biome == BiomeKind::SunlitDesert {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.065 && biome == BiomeKind::CoastalArchipelago {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.bush.berry".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                }
                continue;
            }

            // Red Canyon clay floor: rich boulders, iron veins, sparse hardy desert trees & hidden chests!
            if tile == TileType::RedClay {
                if roll < 0.075 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.125 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.iron.vein".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.165 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.cactus.desert".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.195 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.tree.maple".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.208 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "structure.chest.treasure".into(), x: wx, y: wy, state: "closed".into(), persistent: true });
                }
                continue;
            }

            if !matches!(
                tile,
                TileType::Grass
                    | TileType::SakuraGrass
                    | TileType::BambooGrass
                    | TileType::SavannaGrass
                    | TileType::SwampMud
            ) {
                continue;
            }

            // Bamboo Highlands: dense towering Minecraft-style segmented Bamboo groves + Asian flora!
            if biome == BiomeKind::BambooHighlands {
                if roll < 0.24 {
                    let h_roll: f32 = rng.gen();
                    let tall_state = if h_roll < 0.34 { "tall_3" } else if h_roll < 0.72 { "tall_4" } else { "tall_5" };
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.bamboo.stalk".into(), x: wx, y: wy, state: tall_state.into(), persistent: false });
                } else if roll < 0.29 {
                    let def = if rng.gen_bool(0.55) { "vegetation.tree.maple" } else { "vegetation.tree.cherry" };
                    entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.38 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.fern.tuft".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.43 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.mushroom.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                } else if roll < 0.47 {
                    entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
                }
                continue;
            }

            // Lush Stardew-style wild density across all other biomes (~44% organic coverage!)
            if roll < 0.028 && sample_base_tile_for_mode(seed, terrain_type, structure_type, wx + 1, wy) == tile {
                let def = match biome {
                    BiomeKind::PineValley => "vegetation.tree.giant_pine",
                    _ => if rng.gen_bool(0.55) { "vegetation.tree.giant_oak" } else { "vegetation.tree.giant_pine" },
                };
                entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.145 {
                let tr: f32 = rng.gen();
                let def = match biome {
                    BiomeKind::SakuraGrove => if tr < 0.78 { "vegetation.tree.cherry" } else { "vegetation.tree.apple" },
                    BiomeKind::PineValley => if tr < 0.65 { "vegetation.tree.pine.large" } else if tr < 0.85 { "vegetation.tree.oak" } else { "vegetation.tree.maple" },
                    BiomeKind::GoldenSavanna => if tr < 0.55 { "vegetation.tree.apple" } else { "vegetation.tree.oak" },
                    BiomeKind::EmeraldSwamp => if tr < 0.62 { "vegetation.tree.oak" } else { "vegetation.tree.pine.large" },
                    _ => if tr < 0.40 { "vegetation.tree.oak" } else if tr < 0.70 { "vegetation.tree.cherry" } else { "vegetation.tree.apple" },
                };
                entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.215 {
                let def = if biome == BiomeKind::EmeraldSwamp { "vegetation.swamp.lotus" } else { "vegetation.bush.berry" };
                entities.push(EntityInstance { entity_id: id, definition_id: def.into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.305 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.flower.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.375 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.fern.tuft".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.415 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.mushroom.patch".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.440 {
                entities.push(EntityInstance { entity_id: id, definition_id: "vegetation.stump.mossy".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.465 {
                entities.push(EntityInstance { entity_id: id, definition_id: "rock.boulder.granite_medium".into(), x: wx, y: wy, state: "normal".into(), persistent: false });
            } else if roll < 0.474 {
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_infinite_chunk_math_and_determinism() {
        // Negative & positive Euclidean chunk coordinates must map cleanly without off-by-one
        assert_eq!((-1i32).div_euclid(INF_CHUNK_SIZE), -1);
        assert_eq!((-16i32).div_euclid(INF_CHUNK_SIZE), -1);
        assert_eq!((-17i32).div_euclid(INF_CHUNK_SIZE), -2);
        assert_eq!((0i32).div_euclid(INF_CHUNK_SIZE), 0);
        assert_eq!((15i32).div_euclid(INF_CHUNK_SIZE), 0);
        assert_eq!((16i32).div_euclid(INF_CHUNK_SIZE), 1);

        // Same seed + coords always yields identical chunk tiles
        let a = generate_infinite_chunk(42, "Forest", -3, 2, &HashMap::new(), &HashSet::new(), &[]);
        let b = generate_infinite_chunk(42, "Forest", -3, 2, &HashMap::new(), &HashSet::new(), &[]);
        assert_eq!(a.tiles.len(), (INF_CHUNK_SIZE * INF_CHUNK_SIZE) as usize);
        assert_eq!(a.tiles, b.tiles);
    }

    #[test]
    fn test_world_bounds_finite_and_infinite() {
        assert!(is_within_world_bounds(0, 0, 50, 50));
        assert!(is_within_world_bounds(-25, 24, 50, 50));
        assert!(!is_within_world_bounds(25, 0, 50, 50));
        assert!(is_within_world_bounds(-29_000_000, 29_000_000, WORLD_BORDER, WORLD_BORDER));
        assert!(!is_within_world_bounds(WORLD_BORDER + 1, 0, WORLD_BORDER, WORLD_BORDER));
    }

    #[test]
    fn test_settlement_modes_and_auto_road_connection() {
        // 1. Village mode: continuous highway connects Ranch east gate (4, 0) to Starter Village plaza (20, 0)
        for x in -4..=20 {
            assert_eq!(sample_base_tile_for_mode(42, "Forest", "Village", x, 0), TileType::Road);
        }
        // 2. City mode: Grand Plaza (Sidewalk) + Asphalt Boulevard & Ring Road + every City Lot doorstep connected to Sidewalk!
        assert_eq!(sample_base_tile_for_mode(42, "Forest", "City", 0, 0), TileType::Sidewalk);
        assert_eq!(sample_base_tile_for_mode(42, "Forest", "City", 0, 8), TileType::Asphalt);
        assert_eq!(sample_base_tile_for_mode(42, "Forest", "City", 14, 0), TileType::Asphalt);
        for &(bx, by, _, _) in CITY_LOTS {
            assert_eq!(
                sample_base_tile_for_mode(42, "Forest", "City", bx, by + 1),
                TileType::Sidewalk,
                "City lot ({}, {}) doorstep must connect to Sidewalk!",
                bx,
                by
            );
        }
        // 3. None mode: safe clearing at origin, zero village houses spawned!
        assert_eq!(sample_base_tile_for_mode(42, "Forest", "None", 0, 0), TileType::Grass);
        let c = generate_infinite_chunk_for_mode(42, "Forest", "None", 0, 0, &HashMap::new(), &HashSet::new(), &[]);
        assert!(c.entities.iter().all(|e| !e.definition_id.contains("structure.house.")));
    }

    #[test]
    fn test_mixed_8_biomes_and_ocean_negative_prompt() {
        let mut found = HashSet::new();
        for x in (-600..=600).step_by(24) {
            for y in (-600..=600).step_by(24) {
                found.insert(sample_biome_at(77, "Mixed", x, y));
            }
        }
        assert_eq!(found.len(), 8, "Expected all 8 biomes in Mixed mode, found: {:?}", found);

        for x in -14..=14 {
            for y in -14..=14 {
                assert_ne!(
                    sample_base_tile_for_mode(77, "Mixed", "Village", x, y),
                    TileType::DeepWater,
                    "Ocean must NEVER generate inside the village sanctuary!"
                );
            }
        }
    }
}
