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

/// Generates (O(1) deterministic) any underground mine floor at `depth >= 1`.
#[tauri::command]
pub fn get_mine_floor(depth: i32, state: State<'_, GameState>) -> MineFloorData {
    let seed = state.world.lock().unwrap().seed;
    mine::generate_mine_floor(seed, depth)
}

/// Breaks a rock/ore/chest tile inside the Underground Mine and awards loot!
/// `tile_kind`: 2=rock, 3=coal, 4=iron, 5=gold, 6=diamond, 7=aether, 10=chest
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

    if !is_creative {
        let mut p = state.player.lock().unwrap();
        p.hunger = (p.hunger - 1.2).max(0.0);
    }

    let mut inv = state.inventory.lock().unwrap();
    let mut rng = rand::thread_rng();
    let (msg, pop) = match tile_kind {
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
            let qty = 1 + if equipped_id == "iron_pickaxe" && rng.gen_bool(0.35) { 1 } else { 0 };
            inventory::add_item(&mut inv, "diamond", qty);
            (format!("💎 BERLIAN DITEMUKAN (Lt.{})! +{} Berlian Murni!", depth, qty), format!("+{} Berlian 💎", qty))
        }
        7 => {
            inventory::add_item(&mut inv, "aether_crystal", 1);
            (format!("🔮 KRISTAL AETHER (Lt.{})! +1 Kristal Aether Langka!", depth), "+1 Aether 🔮".into())
        }
        10 => {
            let gold = 60 + depth.min(50) * 12;
            inventory::add_item(&mut inv, "iron_ore", 2);
            if depth >= 8 {
                inventory::add_item(&mut inv, "diamond", 1);
            } else {
                inventory::add_item(&mut inv, "gold_ore", 1);
            }
            let mut p = state.player.lock().unwrap();
            p.gold += gold;
            (
                format!("🎁 Peti Harta Gua Lt.{}! +{} G + Mineral Langka!", depth, gold),
                format!("+{} G 🎁", gold),
            )
        }
        _ => ("⛏️ Digali!".into(), "".into()),
    };

    let revealed_ladder = tile_kind >= 2 && tile_kind <= 7 && rng.gen_bool(0.22);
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
