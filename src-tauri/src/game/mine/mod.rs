use serde::{Deserialize, Serialize};

pub const MINE_W: usize = 16;
pub const MINE_H: usize = 12;

/// Deterministic O(1) Underground Mine Floor (works for ANY depth 1..∞ with zero memory retention!).
/// Tile codes:
/// 0=floor, 1=wall, 2=rock, 3=coal, 4=iron, 5=gold, 6=diamond, 7=aether, 8=ladder_up, 9=ladder_down, 10=chest
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MineFloorData {
    pub depth: i32,
    pub zone_name: String,
    pub width: usize,
    pub height: usize,
    pub spawn_x: usize,
    pub spawn_y: usize,
    pub grid: Vec<u8>,
}

fn splitmix(mut x: u64) -> u64 {
    x = x.wrapping_add(0x9e3779b97f4a7c15);
    x = (x ^ (x >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
    x = (x ^ (x >> 27)).wrapping_mul(0x94d049bb133111eb);
    x ^ (x >> 31)
}

pub fn zone_name_for_depth(depth: i32) -> &'static str {
    if depth >= 20 {
        "Inti Bumi Aether"
    } else if depth >= 10 {
        "Gua Kristal Berlian"
    } else if depth >= 5 {
        "Terowongan Besi & Emas"
    } else {
        "Gua Batu Dangkal"
    }
}

/// Pure O(1) deterministic cave floor generator for any `depth >= 1`.
pub fn generate_mine_floor(seed: u32, depth: i32) -> MineFloorData {
    let d = depth.max(1);
    let mut grid = vec![0u8; MINE_W * MINE_H];
    let base_hash = (seed as u64).wrapping_mul(0x517cc1b727220a95) ^ (d as u64).wrapping_mul(0x9e3779b97f4a7c15);

    for y in 0..MINE_H {
        for x in 0..MINE_W {
            let idx = y * MINE_W + x;
            // Solid outer cave walls
            if x == 0 || y == 0 || x == MINE_W - 1 || y == MINE_H - 1 {
                grid[idx] = 1;
                continue;
            }
            // Safe landing area around ladder up (2, 2)
            if x <= 3 && y <= 3 {
                grid[idx] = 0;
                continue;
            }

            let h = splitmix(base_hash ^ ((x as u64) << 16) ^ (y as u64));
            let r = (h % 1000) as u32;

            // Organic cave rock pillars & ore veins scaled by depth!
            if r < 95 {
                grid[idx] = 1; // Inner cave rock wall
            } else if r < 430 {
                // Breakable mineral node!
                let ore_roll = ((h >> 12) % 100) as u32;
                let tile = if d >= 20 && ore_roll < 12 {
                    7 // Aether Crystal
                } else if d >= 10 && ore_roll < 24 {
                    6 // Diamond
                } else if d >= 5 && ore_roll < 42 {
                    5 // Gold Ore
                } else if ore_roll < 64 {
                    4 // Iron Ore
                } else if ore_roll < 82 {
                    3 // Coal
                } else {
                    2 // Stone Rock
                };
                grid[idx] = tile;
            } else if r == 998 || (r == 997 && d >= 5) {
                grid[idx] = 10; // Underground Treasure Chest!
            } else {
                grid[idx] = 0; // Walkable cave floor
            }
        }
    }

    // Place Ladder Up at (2, 2)
    grid[2 * MINE_W + 2] = 8;

    // Guarantee at least 1 visible Ladder Down on the far side of the cave so player is NEVER stuck!
    let lx = 8 + ((splitmix(base_hash ^ 77) % 6) as usize);
    let ly = 5 + ((splitmix(base_hash ^ 99) % 5) as usize);
    grid[ly * MINE_W + lx] = 9;
    // Clear 1 walkable tile beside ladder down
    if lx > 1 {
        grid[ly * MINE_W + (lx - 1)] = 0;
    }

    MineFloorData {
        depth: d,
        zone_name: zone_name_for_depth(d).to_string(),
        width: MINE_W,
        height: MINE_H,
        spawn_x: 2,
        spawn_y: 3,
        grid,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_infinite_depth_mine_is_deterministic_and_has_ladders() {
        let f1 = generate_mine_floor(42, 1);
        let f1_again = generate_mine_floor(42, 1);
        assert_eq!(f1.grid, f1_again.grid);
        assert!(f1.grid.contains(&8)); // Ladder Up
        assert!(f1.grid.contains(&9)); // Ladder Down

        // Works effortlessly at depth 1,000,000 (O(1)!)
        let f_deep = generate_mine_floor(42, 1_000_000);
        assert_eq!(f_deep.zone_name, "Inti Bumi Aether");
        assert!(f_deep.grid.contains(&8));
        assert!(f_deep.grid.contains(&9));
    }
}
