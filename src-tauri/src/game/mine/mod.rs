use serde::{Deserialize, Serialize};

pub const MINE_W: usize = 28;
pub const MINE_H: usize = 20;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MineMonsterSpawn {
    pub id: String,
    pub kind: String, // "cave_slime" | "cave_bat" | "frost_slime" | "magma_slime" | "shadow_slime"
    pub name: String,
    pub x: usize,
    pub y: usize,
    pub max_hp: i32,
    pub damage: i32,
    pub speed: f32,
}

/// Deterministic O(1) Underground Mine Floor (works for ANY depth 1..∞ with zero memory retention!).
/// Tile codes:
/// 0=floor, 1=wall, 2=rock, 3=coal, 4=iron, 5=gold, 6=diamond, 7=aether,
/// 8=ladder_up, 9=ladder_down, 10=chest, 11=crate, 12=cave_mushroom, 13=geode, 14=pool (water/lava), 15=torch
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MineFloorData {
    pub depth: i32,
    pub biome_id: String, // "mossy" | "fungal" | "frozen" | "magma" | "aether"
    pub zone_name: String,
    pub width: usize,
    pub height: usize,
    pub spawn_x: usize,
    pub spawn_y: usize,
    pub max_unlocked_depth: i32,
    pub grid: Vec<u8>,
    pub monsters: Vec<MineMonsterSpawn>,
}

fn splitmix(mut x: u64) -> u64 {
    x = x.wrapping_add(0x9e3779b97f4a7c15);
    x = (x ^ (x >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
    x = (x ^ (x >> 27)).wrapping_mul(0x94d049bb133111eb);
    x ^ (x >> 31)
}

pub fn biome_for_depth(depth: i32) -> (&'static str, &'static str) {
    if depth >= 20 {
        ("aether", "Inti Bumi Aether")
    } else if depth >= 15 {
        ("magma", "Kawah Magma Purba")
    } else if depth >= 10 {
        ("frozen", "Gua Kristal Es")
    } else if depth >= 5 {
        ("fungal", "Terowongan Jamur & Besi")
    } else {
        ("mossy", "Gua Batu Lumut")
    }
}

pub fn zone_name_for_depth(depth: i32) -> &'static str {
    biome_for_depth(depth).1
}

/// Carves a rounded room into the grid.
fn carve_room(grid: &mut [u8], cx: i32, cy: i32, rx: i32, ry: i32) {
    for y in (cy - ry).max(1)..=(cy + ry).min((MINE_H - 2) as i32) {
        for x in (cx - rx).max(1)..=(cx + rx).min((MINE_W - 2) as i32) {
            let dx = (x - cx) as f32 / rx.max(1) as f32;
            let dy = (y - cy) as f32 / ry.max(1) as f32;
            if dx * dx + dy * dy <= 1.15 {
                grid[(y as usize) * MINE_W + (x as usize)] = 0;
            }
        }
    }
}

/// Carves a 2-tile-wide organic tunnel between two points.
fn carve_tunnel(grid: &mut [u8], x0: i32, y0: i32, x1: i32, y1: i32) {
    let mut x = x0;
    let mut y = y0;
    while x != x1 {
        for oy in 0..=1 {
            let ny = (y + oy).clamp(1, (MINE_H - 2) as i32) as usize;
            let nx = x.clamp(1, (MINE_W - 2) as i32) as usize;
            grid[ny * MINE_W + nx] = 0;
        }
        x += if x1 > x { 1 } else { -1 };
    }
    while y != y1 {
        for ox in 0..=1 {
            let nx = (x + ox).clamp(1, (MINE_W - 2) as i32) as usize;
            let ny = y.clamp(1, (MINE_H - 2) as i32) as usize;
            grid[ny * MINE_W + nx] = 0;
        }
        y += if y1 > y { 1 } else { -1 };
    }
}

/// Pure O(1) deterministic multi-chamber cavern generator for any `depth >= 1`
/// enriched with surface biome ore/resource specialties!
pub fn generate_mine_floor_for_biome(
    seed: u32,
    depth: i32,
    max_unlocked_depth: i32,
    surface_biome: &str,
) -> MineFloorData {
    let biome_salt: u32 = match surface_biome {
        "RedCanyon" => 0x1A2B,
        "SunlitDesert" => 0x2B3C,
        "SakuraGrove" => 0x3C4D,
        "EmeraldSwamp" => 0x4D5E,
        "BambooHighlands" => 0x5E6F,
        "GoldenSavanna" => 0x6F70,
        "CoastalArchipelago" => 0x7081,
        _ => 0,
    };
    let mut floor = generate_mine_floor(seed.wrapping_add(biome_salt), depth, max_unlocked_depth);
    let bonus_tag = match surface_biome {
        "RedCanyon" => " • Ngarai (+Besi & Emas)",
        "SunlitDesert" => " • Gurun (+Emas & Kristal)",
        "SakuraGrove" => " • Sakura (+Geode Kristal)",
        "EmeraldSwamp" => " • Rawa (+Jamur & Geode)",
        "BambooHighlands" => " • Bambu (+Batu Bara & Besi)",
        "GoldenSavanna" => " • Sabana (+Emas & Batu Bara)",
        "CoastalArchipelago" => " • Pesisir (+Peti Harta)",
        _ => "",
    };
    if !bonus_tag.is_empty() {
        floor.zone_name = format!("{}{}", floor.zone_name, bonus_tag);
        // Apply O(1) surface-biome specialty bonus to plain rocks (tile 2)
        for (idx, tile) in floor.grid.iter_mut().enumerate() {
            if *tile == 2 {
                let h = splitmix((seed as u64) ^ (idx as u64) ^ (depth as u64).wrapping_mul(31)) % 100;
                match surface_biome {
                    "RedCanyon" if h < 24 => *tile = if h < 10 { 5 } else { 4 }, // Gold / Iron
                    "SunlitDesert" if h < 20 => *tile = 5,                        // Gold
                    "SakuraGrove" if h < 18 => *tile = 13,                        // Geode
                    "EmeraldSwamp" if h < 22 => *tile = if h < 14 { 12 } else { 13 }, // Mushroom / Geode
                    "BambooHighlands" if h < 22 => *tile = if h < 12 { 3 } else { 4 }, // Coal / Iron
                    "GoldenSavanna" if h < 18 => *tile = if h < 9 { 5 } else { 3 },    // Gold / Coal
                    "CoastalArchipelago" if h < 14 => *tile = 11,                      // Treasure Crate
                    _ => {}
                }
            }
        }
    }
    floor
}

/// Pure O(1) deterministic multi-chamber cavern generator for any `depth >= 1`.
pub fn generate_mine_floor(seed: u32, depth: i32, max_unlocked_depth: i32) -> MineFloorData {
    let d = depth.max(1);
    let (biome_id, zone_name) = biome_for_depth(d);
    let mut grid = vec![1u8; MINE_W * MINE_H]; // Start filled with solid cavern rock
    let base_hash = (seed as u64)
        .wrapping_mul(0x517cc1b727220a95)
        ^ (d as u64).wrapping_mul(0x9e3779b97f4a7c15);

    // 1. Carve 4 interconnected chambers (Entry Chamber, Central Cavern, Side Alcove, Deep Chamber)
    let entry_x = 4i32;
    let entry_y = 4i32;
    let mid_x = 12 + ((splitmix(base_hash ^ 11) % 5) as i32);
    let mid_y = 8 + ((splitmix(base_hash ^ 13) % 5) as i32);
    let side_x = 6 + ((splitmix(base_hash ^ 17) % 6) as i32);
    let side_y = 14 + ((splitmix(base_hash ^ 19) % 3) as i32);
    let deep_x = 21 + ((splitmix(base_hash ^ 23) % 4) as i32);
    let deep_y = 5 + ((splitmix(base_hash ^ 29) % 10) as i32);

    carve_room(&mut grid, entry_x, entry_y, 3, 2);
    carve_room(&mut grid, mid_x, mid_y, 5, 4);
    carve_room(&mut grid, side_x, side_y, 4, 3);
    carve_room(&mut grid, deep_x, deep_y, 4, 4);

    carve_tunnel(&mut grid, entry_x, entry_y, mid_x, mid_y);
    carve_tunnel(&mut grid, mid_x, mid_y, side_x, side_y);
    carve_tunnel(&mut grid, mid_x, mid_y, deep_x, deep_y);
    if d % 2 == 0 {
        carve_tunnel(&mut grid, side_x, side_y, deep_x, deep_y);
    }

    // 2. Populate carved floor tiles with ore veins, rocks, crates, glowing mushrooms, geodes & pools
    let mut walkable_cells: Vec<(usize, usize)> = Vec::new();
    for y in 1..(MINE_H - 1) {
        for x in 1..(MINE_W - 1) {
            let idx = y * MINE_W + x;
            if grid[idx] != 0 {
                continue;
            }
            // Keep safe arrival zone clear around entry ladder
            let dist_entry = (x as i32 - entry_x).abs() + (y as i32 - entry_y).abs();
            if dist_entry <= 2 {
                continue;
            }

            let h = splitmix(base_hash ^ ((x as u64) << 16) ^ (y as u64));
            let r = (h % 1000) as u32;

            if r < 340 {
                // Breakable rock / mineral ore vein (scaled richly by depth)
                let ore_roll = ((h >> 12) % 100) as u32;
                let tile = if d >= 20 && ore_roll < 15 {
                    7 // Aether Crystal
                } else if d >= 10 && ore_roll < 24 {
                    6 // Diamond
                } else if d >= 5 && ore_roll < 42 {
                    5 // Gold Ore
                } else if ore_roll < 64 {
                    4 // Iron Ore
                } else if ore_roll < 80 {
                    3 // Coal
                } else {
                    2 // Cave Stone
                };
                grid[idx] = tile;
            } else if r < 366 {
                grid[idx] = 11; // Wooden Cave Crate / Barrel
            } else if r < 394 {
                grid[idx] = 12; // Bioluminescent Cave Mushroom
            } else if r < 414 && d >= 3 {
                grid[idx] = 13; // Sparkling Mineral Geode
            } else if r < 432 && dist_entry > 5 {
                // Underground water/lava pool (avoid blocking 1-tile choke points)
                let open_n = (grid[idx - 1] == 0) as u8
                    + (grid[idx + 1] == 0) as u8
                    + (grid[idx - MINE_W] == 0) as u8
                    + (grid[idx + MINE_W] == 0) as u8;
                if open_n >= 3 {
                    grid[idx] = 14;
                } else {
                    walkable_cells.push((x, y));
                }
            } else {
                walkable_cells.push((x, y));
            }
        }
    }

    // 3. Place Ladder Up at entry + warm entry Torch nearby
    let ux = entry_x as usize;
    let uy = entry_y as usize;
    grid[uy * MINE_W + ux] = 8;
    grid[uy * MINE_W + (ux + 1)] = 0; // Spawn tile
    grid[(uy - 1) * MINE_W + (ux + 1)] = 15; // Welcoming entry torch!

    // 4. Guarantee a visible Ladder Down in the Deep Chamber + a Treasure Chest in the Side Alcove
    let dx = deep_x.clamp(2, (MINE_W - 3) as i32) as usize;
    let dy = deep_y.clamp(2, (MINE_H - 3) as i32) as usize;
    grid[dy * MINE_W + dx] = 9;
    grid[dy * MINE_W + (dx - 1)] = 0;

    // Guaranteed Treasure Vault Chest in Side Alcove (or every floor has 1 chest!)
    let cx = side_x.clamp(2, (MINE_W - 3) as i32) as usize;
    let cy = side_y.clamp(2, (MINE_H - 3) as i32) as usize;
    grid[cy * MINE_W + cx] = 10;
    grid[cy * MINE_W + (cx + 1)] = 0;

    // Milestone bonus chest on every 5th floor (Elevator Floor!)
    if d % 5 == 0 {
        let mx = mid_x.clamp(2, (MINE_W - 3) as i32) as usize;
        let my = mid_y.clamp(2, (MINE_H - 3) as i32) as usize;
        grid[my * MINE_W + mx] = 10;
    }

    // 5. Spawn 2–5 deterministic biome-matched Cave Monsters far from the arrival ladder
    let desired_mobs = (2 + (d / 4).min(3)) as usize;
    let mut monsters: Vec<MineMonsterSpawn> = Vec::new();
    let far_cells: Vec<(usize, usize)> = walkable_cells
        .into_iter()
        .filter(|&(x, y)| (x as i32 - entry_x).abs() + (y as i32 - entry_y).abs() >= 7)
        .collect();

    if !far_cells.is_empty() {
        for i in 0..desired_mobs {
            let mh = splitmix(base_hash ^ 0xCAFE_BABE ^ (i as u64 * 131));
            let (mx, my) = far_cells[(mh as usize) % far_cells.len()];
            if monsters.iter().any(|m| m.x == mx && m.y == my) {
                continue;
            }
            let is_bat = (mh >> 8) % 3 == 0;
            let (kind, name, base_hp, base_dmg, speed) = if is_bat {
                ("cave_bat", "Kelelawar Gua", 18 + d * 2, 6 + d / 3, 1.35)
            } else {
                match biome_id {
                    "aether" => ("shadow_slime", "Slime Bayangan Aether", 42 + d * 2, 12 + d / 3, 1.1),
                    "magma" => ("magma_slime", "Slime Magma", 36 + d * 2, 11 + d / 3, 1.0),
                    "frozen" => ("frost_slime", "Slime Kristal Es", 30 + d * 2, 9 + d / 3, 0.95),
                    "fungal" => ("cave_slime", "Slime Jamur Gua", 24 + d * 2, 8 + d / 3, 0.9),
                    _ => ("cave_slime", "Slime Lumut", 18 + d * 2, 6 + d / 4, 0.85),
                }
            };
            monsters.push(MineMonsterSpawn {
                id: format!("mob_{}_{}", d, i),
                kind: kind.to_string(),
                name: name.to_string(),
                x: mx,
                y: my,
                max_hp: base_hp,
                damage: base_dmg,
                speed,
            });
        }
    }

    MineFloorData {
        depth: d,
        biome_id: biome_id.to_string(),
        zone_name: zone_name.to_string(),
        width: MINE_W,
        height: MINE_H,
        spawn_x: ux + 1,
        spawn_y: uy,
        max_unlocked_depth: max_unlocked_depth.max(d),
        grid,
        monsters,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_infinite_depth_mine_is_deterministic_and_has_ladders() {
        let f1 = generate_mine_floor(42, 1, 1);
        let f1_again = generate_mine_floor(42, 1, 1);
        assert_eq!(f1.grid, f1_again.grid);
        assert_eq!(f1.biome_id, "mossy");
        assert!(f1.grid.contains(&8)); // Ladder Up
        assert!(f1.grid.contains(&9)); // Ladder Down
        assert!(f1.grid.contains(&10)); // Cave Treasure Chest
        assert!(!f1.monsters.is_empty());

        // Works effortlessly at depth 1,000,000 (O(1)!)
        let f_deep = generate_mine_floor(42, 1_000_000, 1_000_000);
        assert_eq!(f_deep.biome_id, "aether");
        assert_eq!(f_deep.zone_name, "Inti Bumi Aether");
        assert!(f_deep.grid.contains(&8));
        assert!(f_deep.grid.contains(&9));
    }
}
