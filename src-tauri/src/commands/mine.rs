use rand::Rng;
use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::inventory;
use crate::game::mine::{self, MineFloorData};
use crate::game::state::GameState;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MineActionResult {
    pub success: bool,
    pub message: String,
    pub popup_text: String,
    pub revealed_ladder: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MineCombatResult {
    pub success: bool,
    pub message: String,
    pub popup_text: String,
    pub player_hp: f32,
    pub player_max_hp: f32,
    pub fainted: bool,
}

/// Generates (O(1) deterministic) any underground mine floor at `depth >= 1`
/// and updates the unlocked Mine Elevator checkpoint depth.
#[tauri::command]
pub fn get_mine_floor(depth: i32, state: State<'_, GameState>) -> MineFloorData {
    let (seed, terrain_type) = {
        let w = state.world.lock().unwrap();
        (w.seed, w.terrain_type.clone())
    };
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let surface_biome = crate::game::world::infinite::sample_biome_at(seed, &terrain_type, px, py);
    let d = depth.max(1);
    let max_unlocked = {
        let mut md = state.max_mine_depth.lock().unwrap();
        if d > *md {
            *md = d;
        }
        *md
    };
    mine::generate_mine_floor_for_biome(seed, d, max_unlocked, surface_biome.as_str())
}

/// Breaks a rock/ore/chest/crate/mushroom/geode tile inside the Underground Mine and awards loot!
/// `tile_kind`: 2=rock, 3=coal, 4=iron, 5=gold, 6=diamond, 7=aether, 10=chest, 11=crate, 12=mushroom, 13=geode
#[tauri::command]
pub fn mine_break_tile(depth: i32, tile_kind: u8, state: State<'_, GameState>) -> MineActionResult {
    let slot_idx = *state.selected_slot.lock().unwrap();
    let equipped_id = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx)
            .and_then(|s| s.as_ref().map(|i| i.item_id.clone()))
            .unwrap_or_default()
    };

    let bonus: i32 = match equipped_id.as_str() {
        "diamond_pickaxe" => 4,
        "gold_pickaxe" => 3,
        "iron_pickaxe" => 2,
        "stone_pickaxe" => 1,
        _ => 0,
    };

    // Deep ores require at least a pickaxe (or Creative Mode)
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    if !is_creative && tile_kind >= 5 && tile_kind <= 7 && !equipped_id.contains("pickaxe") {
        return MineActionResult {
            success: false,
            message: "⛏️ Mineral langka ini butuh Beliung (Pickaxe) untuk ditambang!".into(),
            popup_text: "Butuh Beliung!".into(),
            revealed_ladder: false,
        };
    }

    if !is_creative && tile_kind != 12 {
        let mut p = state.player.lock().unwrap();
        p.hunger = (p.hunger - 0.9).max(0.0);
    }

    let mut inv = state.inventory.lock().unwrap();
    let mut rng = rand::thread_rng();
    let (msg, pop) = match tile_kind {
        1 => {
            // Carving through inner cavern rock walls (Minecraft / Terraria tunnel digging!)
            let qty = 1 + (bonus / 2);
            inventory::add_item(&mut inv, "stone", qty);
            if rng.gen_bool(0.25) {
                inventory::add_item(&mut inv, "coal", 1);
                (format!("⛏️ Gali Dinding Gua: +{} Batu +1 Bara", qty), format!("+{} Batu +1 Bara", qty))
            } else {
                (format!("⛏️ Gali Dinding Gua: +{} Batu", qty), format!("+{} Batu", qty))
            }
        }
        2 => {
            let qty = 2 + bonus;
            inventory::add_item(&mut inv, "stone", qty);
            (format!("⛏️ Tambang Batu: +{} Batu", qty), format!("+{} Batu", qty))
        }
        3 => {
            let qty = 1 + bonus;
            inventory::add_item(&mut inv, "coal", qty);
            inventory::add_item(&mut inv, "stone", 1);
            (format!("⛏️ Tambang Bara: +{} Batu Bara +1 Batu", qty), format!("+{} Bara", qty))
        }
        4 => {
            let qty = 1 + bonus;
            inventory::add_item(&mut inv, "iron_ore", qty);
            (format!("⛏️ Tambang Besi: +{} Biji Besi!", qty), format!("+{} Besi", qty))
        }
        5 => {
            let qty = 1 + (bonus / 2);
            inventory::add_item(&mut inv, "gold_ore", qty);
            (format!("✨ Tambang Emas (Lt.{}): +{} Biji Emas!", depth, qty), format!("+{} Emas ✨", qty))
        }
        6 => {
            let extra = if (equipped_id == "diamond_pickaxe" && rng.gen_bool(0.55))
                || (equipped_id == "gold_pickaxe" && rng.gen_bool(0.45))
                || (equipped_id == "iron_pickaxe" && rng.gen_bool(0.30))
            {
                1
            } else {
                0
            };
            let qty = 1 + extra;
            inventory::add_item(&mut inv, "diamond", qty);
            (format!("💎 BERLIAN DITEMUKAN (Lt.{})! +{} Berlian Murni!", depth, qty), format!("+{} Berlian 💎", qty))
        }
        7 => {
            let qty = if equipped_id == "diamond_pickaxe" && rng.gen_bool(0.4) { 2 } else { 1 };
            inventory::add_item(&mut inv, "aether_crystal", qty);
            (format!("🔮 KRISTAL AETHER (Lt.{})! +{} Kristal Aether!", depth, qty), format!("+{} Aether 🔮", qty))
        }
        10 => {
            let gold = 75 + depth.min(60) * 14;
            inventory::add_item(&mut inv, "iron_ore", 2);
            inventory::add_item(&mut inv, "bomb", 2);
            inventory::add_item(&mut inv, "torch", 3);
            if depth >= 10 {
                inventory::add_item(&mut inv, "diamond", 1);
            } else if depth >= 5 {
                inventory::add_item(&mut inv, "gold_ore", 2);
            } else {
                inventory::add_item(&mut inv, "geode", 1);
            }
            let mut p = state.player.lock().unwrap();
            p.gold += gold;
            (
                format!("🎁 Peti Harta Gua Lt.{}! +{} G, +2 Bom, +3 Obor & Mineral Langka!", depth, gold),
                format!("+{} G 🎁", gold),
            )
        }
        11 => {
            // Smashable Wooden Cave Crate / Barrel (Stardew style!)
            let roll: u8 = rng.gen_range(0..100);
            if roll < 30 {
                inventory::add_item(&mut inv, "bomb", 1);
                inventory::add_item(&mut inv, "coal", 2);
                ("📦 Peti Kayu Gua pecah! Menemukan +1 Bom Tambang & +2 Batu Bara!".into(), "+1 Bom 💣".into())
            } else if roll < 60 {
                inventory::add_item(&mut inv, "torch", 3);
                inventory::add_item(&mut inv, "wood", 2);
                ("📦 Peti Kayu Gua pecah! Menemukan +3 Obor & +2 Kayu!".into(), "+3 Obor 🔥".into())
            } else if roll < 85 {
                inventory::add_item(&mut inv, "cave_mushroom", 2);
                ("📦 Peti Kayu Gua pecah! Menemukan +2 Jamur Gua Bercahaya!".into(), "+2 Jamur 🍄".into())
            } else {
                let gold = 35 + depth.min(40) * 6;
                let mut p = state.player.lock().unwrap();
                p.gold += gold;
                (format!("📦 Peti Kayu Gua pecah! Menemukan kantong koin +{} G!", gold), format!("+{} G 🪙", gold))
            }
        }
        12 => {
            // Bioluminescent Cave Mushroom
            inventory::add_item(&mut inv, "cave_mushroom", 1);
            ("🍄 Memetik Jamur Gua Bercahaya! Bisa dimakan [H] untuk pulihkan Nyawa!".into(), "+1 Jamur 🍄".into())
        }
        13 => {
            // Sparkling Mineral Geode!
            inventory::add_item(&mut inv, "geode", 1);
            let bonus_roll: u8 = rng.gen_range(0..100);
            if bonus_roll < 25 && depth >= 8 {
                inventory::add_item(&mut inv, "diamond", 1);
                ("💠 Geode Mineral berkilau! +1 Geode + 1 Berlian di dalamnya!".into(), "+1 Geode & 💎".into())
            } else if bonus_roll < 60 {
                inventory::add_item(&mut inv, "gold_ore", 1);
                ("💠 Geode Mineral berkilau! +1 Geode + 1 Biji Emas!".into(), "+1 Geode & ✨".into())
            } else {
                ("💠 Geode Mineral ditemukan! Bisa dijual mahal di Koperasi Desa!".into(), "+1 Geode 💠".into())
            }
        }
        _ => ("⛏️ Digali!".into(), "".into()),
    };

    let revealed_ladder = tile_kind >= 2 && tile_kind <= 7 && rng.gen_bool(0.16);
    MineActionResult {
        success: true,
        message: if revealed_ladder {
            format!("{} | 🕳️ Tangga rahasia ke Lantai {} terbuka!", msg, depth + 1)
        } else {
            msg
        },
        popup_text: pop,
        revealed_ladder,
    }
}

/// Consumes 1 `torch` or `bomb` (or free in Creative) when placing torches or dropping bombs in the cave.
#[tauri::command]
pub fn mine_use_item(item_id: String, state: State<'_, GameState>) -> MineActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut inv = state.inventory.lock().unwrap();
    if !is_creative {
        let have = inventory::count_item(&inv, &item_id);
        if have <= 0 {
            let hint = if item_id == "bomb" {
                "💣 Tidak punya Bom Tambang! Craft di menu [E] (2 Bara + 1 Besi) atau hancurkan peti kayu gua."
            } else {
                "🔥 Tidak punya Obor! Craft Obor di menu [E] (1 Kayu/Stik + 1 Bara)."
            };
            return MineActionResult {
                success: false,
                message: hint.into(),
                popup_text: if item_id == "bomb" { "Butuh Bom!" } else { "Butuh Obor!" }.into(),
                revealed_ladder: false,
            };
        }
        inventory::consume_item(&mut inv, &item_id, 1);
    }
    let (msg, pop) = if item_id == "bomb" {
        ("💣 Bom Tambang dipasang! Menjauh dalam 1.4 detik!".into(), "💣 SSSS...".into())
    } else {
        ("🔥 Obor diletakkan! Terowongan gua kini terang benderang!".into(), "🔥 Terang!".into())
    };
    MineActionResult {
        success: true,
        message: msg,
        popup_text: pop,
        revealed_ladder: false,
    }
}

/// Handles real-time cave combat rewards, player damage, and quick-eating cave mushrooms inside `MineScene`.
#[tauri::command]
pub fn mine_combat_action(action: String, depth: i32, amount: i32, state: State<'_, GameState>) -> MineCombatResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut rng = rand::thread_rng();

    match action.as_str() {
        "monster_killed" => {
            let mut inv = state.inventory.lock().unwrap();
            inventory::add_item(&mut inv, "slime_gel", 1);
            let gold = 18 + depth.min(50) * 5;
            let mut bonus_txt = format!("+{} G", gold);
            let roll: u8 = rng.gen_range(0..100);
            if roll < 22 {
                inventory::add_item(&mut inv, "bomb", 1);
                bonus_txt.push_str(" +1 Bom 💣");
            } else if roll < 52 {
                inventory::add_item(&mut inv, "coal", 2);
                bonus_txt.push_str(" +2 Bara");
            } else if depth >= 10 && roll < 70 {
                inventory::add_item(&mut inv, "gold_ore", 1);
                bonus_txt.push_str(" +1 Emas ✨");
            }
            let mut p = state.player.lock().unwrap();
            p.gold += gold;
            MineCombatResult {
                success: true,
                message: format!("⚔️ Monster Gua dikalahkan! {}", bonus_txt),
                popup_text: bonus_txt,
                player_hp: p.health,
                player_max_hp: p.max_health,
                fainted: false,
            }
        }
        "player_hit" => {
            let mut p = state.player.lock().unwrap();
            if is_creative {
                return MineCombatResult {
                    success: true,
                    message: "".into(),
                    popup_text: "Creative!".into(),
                    player_hp: p.health,
                    player_max_hp: p.max_health,
                    fainted: false,
                };
            }
            let dmg = amount.max(1) as f32;
            p.health = (p.health - dmg).max(0.0);
            if p.health <= 0.0 {
                p.health = (p.max_health * 0.4).max(35.0);
                return MineCombatResult {
                    success: true,
                    message: "💫 Kamu pingsan di gua! Warga menyelamatkanmu kembali ke permukaan.".into(),
                    popup_text: "Pingsan!".into(),
                    player_hp: p.health,
                    player_max_hp: p.max_health,
                    fainted: true,
                };
            }
            MineCombatResult {
                success: true,
                message: format!("💢 Terkena serangan monster (-{} HP)! Sisa HP: {:.0}/{:.0}", amount, p.health, p.max_health),
                popup_text: format!("-{} HP", amount),
                player_hp: p.health,
                player_max_hp: p.max_health,
                fainted: false,
            }
        }
        "eat_mushroom" => {
            let mut inv = state.inventory.lock().unwrap();
            let have = inventory::count_item(&inv, "cave_mushroom");
            let mut p = state.player.lock().unwrap();
            if !is_creative && have <= 0 {
                return MineCombatResult {
                    success: false,
                    message: "🍄 Tidak ada Jamur Gua di tas! Petik jamur bercahaya di lantai gua.".into(),
                    popup_text: "Tidak ada Jamur".into(),
                    player_hp: p.health,
                    player_max_hp: p.max_health,
                    fainted: false,
                };
            }
            if !is_creative {
                inventory::consume_item(&mut inv, "cave_mushroom", 1);
            }
            p.health = (p.health + 24.0).min(p.max_health);
            p.hunger = (p.hunger + 18.0).min(p.max_hunger);
            MineCombatResult {
                success: true,
                message: format!("🍄 Makan Jamur Gua! HP pulih ke {:.0}/{:.0} & Lapar +18!", p.health, p.max_health),
                popup_text: "+24 HP 🍄".into(),
                player_hp: p.health,
                player_max_hp: p.max_health,
                fainted: false,
            }
        }
        _ => {
            let p = state.player.lock().unwrap();
            MineCombatResult {
                success: false,
                message: "".into(),
                popup_text: "".into(),
                player_hp: p.health,
                player_max_hp: p.max_health,
                fainted: false,
            }
        }
    }
}
