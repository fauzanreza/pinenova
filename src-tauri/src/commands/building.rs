use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::building::{
    self, BillOfQuantities, BlueprintDef, CivicStatus, FurnitureItem, PlacedBuilding,
};
use crate::game::inventory;
use crate::game::npc;
use crate::game::state::GameState;
use crate::game::world::culture;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct BuildActionResult {
    pub success: bool,
    pub message: String,
    pub building: Option<PlacedBuilding>,
}

#[tauri::command]
pub fn list_blueprints() -> Vec<BlueprintDef> {
    building::list_all_blueprints()
}

#[tauri::command]
pub fn save_blueprint(bp: BlueprintDef) -> Result<String, String> {
    building::save_blueprint_json(&bp)
}

#[tauri::command]
pub fn calculate_blueprint_rab(bp: BlueprintDef) -> BillOfQuantities {
    building::calculate_rab(&bp)
}

#[tauri::command]
pub fn get_placed_buildings(state: State<'_, GameState>) -> Vec<PlacedBuilding> {
    state.buildings.lock().unwrap().clone()
}

/// DIY Construction (3-5s on frontend): free of contractor gold, costs materials + player hunger!
#[tauri::command]
pub fn start_building_diy(
    blueprint_id: String,
    x: i32,
    y: i32,
    state: State<'_, GameState>,
) -> BuildActionResult {
    let Some(bp) = building::list_all_blueprints()
        .into_iter()
        .find(|b| b.blueprint_id == blueprint_id)
    else {
        return BuildActionResult { success: false, message: "Cetak biru tidak ditemukan.".into(), building: None };
    };

    let rab = building::calculate_rab(&bp);
    let is_creative = *state.game_mode.lock().unwrap() == "creative";

    if !is_creative {
        let mut inv = state.inventory.lock().unwrap();
        if inventory::count_item(&inv, "wood") < rab.wood {
            return BuildActionResult {
                success: false,
                message: format!("Kayu kurang! Butuh {} Kayu (punya {}).", rab.wood, inventory::count_item(&inv, "wood")),
                building: None,
            };
        }
        if inventory::count_item(&inv, "stone") < rab.stone {
            return BuildActionResult {
                success: false,
                message: format!("Batu kurang! Butuh {} Batu (punya {}).", rab.stone, inventory::count_item(&inv, "stone")),
                building: None,
            };
        }
        if rab.iron_ore > 0 && inventory::count_item(&inv, "iron_ore") < rab.iron_ore {
            return BuildActionResult {
                success: false,
                message: format!("Biji Besi kurang! Butuh {} Biji Besi.", rab.iron_ore),
                building: None,
            };
        }
        inventory::consume_item(&mut inv, "wood", rab.wood);
        inventory::consume_item(&mut inv, "stone", rab.stone);
        if rab.iron_ore > 0 {
            inventory::consume_item(&mut inv, "iron_ore", rab.iron_ore);
        }

        let mut p = state.player.lock().unwrap();
        p.hunger = (p.hunger - rab.diy_hunger_cost).max(0.0);
    }

    let mut buildings = state.buildings.lock().unwrap();
    let b_id = format!("bldg_{}_{}_{}", x, y, buildings.len() + 1);
    let placed = PlacedBuilding {
        building_id: b_id,
        blueprint_id: bp.blueprint_id.clone(),
        name: bp.name.clone(),
        x,
        y,
        width: bp.width,
        height: bp.height,
        wall_material: bp.wall_material.clone(),
        roof_style: bp.roof_style.clone(),
        roof_color: bp.roof_color.clone(),
        door_x: bp.door_x,
        windows: bp.windows.clone(),
        ornaments: bp.ornaments.clone(),
        build_mode: "diy".into(),
        phase: 2, // DIY completes immediately after 3.5s frontend hammer animation
        days_remaining: 0,
        interior_w: (bp.width * 2).clamp(8, 20),
        interior_h: (bp.height * 2).clamp(8, 16),
        interior_furniture: vec![],
        is_habitable: false,
        resident_npc_id: None,
    };
    buildings.push(placed.clone());

    BuildActionResult {
        success: true,
        message: format!("🔨 '{}' selesai dibangun sendiri! Masuk pintu untuk dekorasi interior (skala 2x lebih lega!).", bp.name),
        building: Some(placed),
    }
}

/// Contractor Construction (1-3 in-game days): costs materials + gold, zero hunger drain!
#[tauri::command]
pub fn hire_contractor_building(
    blueprint_id: String,
    x: i32,
    y: i32,
    state: State<'_, GameState>,
) -> BuildActionResult {
    let Some(bp) = building::list_all_blueprints()
        .into_iter()
        .find(|b| b.blueprint_id == blueprint_id)
    else {
        return BuildActionResult { success: false, message: "Cetak biru tidak ditemukan.".into(), building: None };
    };

    let rab = building::calculate_rab(&bp);
    let is_creative = *state.game_mode.lock().unwrap() == "creative";

    if !is_creative {
        {
            let p = state.player.lock().unwrap();
            if p.gold < rab.contractor_gold {
                return BuildActionResult {
                    success: false,
                    message: format!("Koin kurang untuk sewa tukang! Butuh {} G (punya {} G).", rab.contractor_gold, p.gold),
                    building: None,
                };
            }
        }
        let mut inv = state.inventory.lock().unwrap();
        if inventory::count_item(&inv, "wood") < rab.wood
            || inventory::count_item(&inv, "stone") < rab.stone
            || (rab.iron_ore > 0 && inventory::count_item(&inv, "iron_ore") < rab.iron_ore)
        {
            return BuildActionResult {
                success: false,
                message: format!("Material RAB kurang! Butuh {} Kayu, {} Batu, {} Besi.", rab.wood, rab.stone, rab.iron_ore),
                building: None,
            };
        }
        inventory::consume_item(&mut inv, "wood", rab.wood);
        inventory::consume_item(&mut inv, "stone", rab.stone);
        if rab.iron_ore > 0 {
            inventory::consume_item(&mut inv, "iron_ore", rab.iron_ore);
        }
        let mut p = state.player.lock().unwrap();
        p.gold -= rab.contractor_gold;
    }

    let mut buildings = state.buildings.lock().unwrap();
    let b_id = format!("bldg_{}_{}_{}", x, y, buildings.len() + 1);
    let placed = PlacedBuilding {
        building_id: b_id,
        blueprint_id: bp.blueprint_id.clone(),
        name: bp.name.clone(),
        x,
        y,
        width: bp.width,
        height: bp.height,
        wall_material: bp.wall_material.clone(),
        roof_style: bp.roof_style.clone(),
        roof_color: bp.roof_color.clone(),
        door_x: bp.door_x,
        windows: bp.windows.clone(),
        ornaments: bp.ornaments.clone(),
        build_mode: "contractor".into(),
        phase: 0, // Phase 0: Stakes & Rope -> Phase 1: Scaffolding -> Phase 2: Complete!
        days_remaining: rab.contractor_days,
        interior_w: (bp.width * 2).clamp(8, 20),
        interior_h: (bp.height * 2).clamp(8, 16),
        interior_furniture: vec![],
        is_habitable: false,
        resident_npc_id: None,
    };
    buildings.push(placed.clone());

    BuildActionResult {
        success: true,
        message: format!("👷 Tukang disewa ({} G)! Proyek '{}' akan rampung dalam {} hari.", rab.contractor_gold, bp.name, rab.contractor_days),
        building: Some(placed),
    }
}

/// Places furniture inside a custom building's TARDIS interior and runs Terraria-style Habitability check!
/// If the house becomes newly habitable, a new settler moves into your growing town!
#[tauri::command]
pub fn place_interior_furniture(
    building_id: String,
    kind: String,
    x: i32,
    y: i32,
    state: State<'_, GameState>,
) -> BuildActionResult {
    let mut buildings = state.buildings.lock().unwrap();
    let total_b = buildings.len();
    let Some(b) = buildings.iter_mut().find(|b| b.building_id == building_id) else {
        return BuildActionResult { success: false, message: "Bangunan tidak ditemukan.".into(), building: None };
    };

    let was_habitable = b.is_habitable;
    b.interior_furniture.retain(|f| !(f.x == x && f.y == y));
    b.interior_furniture.push(FurnitureItem { kind: kind.clone(), x, y });
    b.is_habitable = building::check_habitability(&b.interior_furniture);

    let mut msg = format!("🪑 Perabot '{}' dipasang!", kind);
    if !was_habitable && b.is_habitable {
        // Terraria-style: House is now habitable -> welcome a new settler to your settlement!
        let (seed, terrain) = {
            let w = state.world.lock().unwrap();
            (w.seed, w.terrain_type.clone())
        };
        let mut npcs = state.npcs.lock().unwrap();
        let settler_id = format!("settler_{}", b.building_id);
        let (sx, sy) = npc::find_walkable_near(seed, &terrain, b.x + b.door_x, b.y + b.height);
        let is_female = total_b % 2 == 0;
        let settler_name = if is_female { "Laras Kirana" } else { "Arka Pratama" };
        let settler = npc::NpcData::new_villager_with_job(
            &settler_id,
            settler_name,
            if is_female { "Kirana" } else { "Pratama" },
            "Ramah",
            "Penduduk Baru",
            "Membantu membangun pemukiman",
            "flower",
            "Bunga Liar",
            if is_female { "npc_maya" } else { "npc_bram" },
            sx,
            sy,
            b.x + b.door_x,
            b.y + b.height,
            b.x + b.door_x,
            b.y + b.height + 1,
            vec![
                format!("Terima kasih sudah menyiapkan '{}' yang begitu nyaman!", b.name),
                "Aku senang sekali bisa pindah ke kota yang sedang kamu rintis!".into(),
            ],
        )
        .with_metadata(if is_female { "Perempuan" } else { "Laki-laki" }, 24, Some("Aman"), None);
        npcs.push(settler);
        b.resident_npc_id = Some(settler_id);
        msg = format!("🏡 '{}' kini LAYAK HUNI! Penduduk baru ({}) resmi pindah ke kotamu!", b.name, settler_name);
    }

    BuildActionResult {
        success: true,
        message: msg,
        building: Some(b.clone()),
    }
}

/// Returns current Civic Progression Rank, population, Home Base, & local regional Culture Preset.
#[tauri::command]
pub fn get_civic_status(state: State<'_, GameState>) -> CivicStatus {
    let buildings = state.buildings.lock().unwrap();
    let habitable = buildings.iter().filter(|b| b.is_habitable).count();
    let total = buildings.len();
    let pop = state.npcs.lock().unwrap().iter().filter(|n| !n.is_animal).count();
    let (rank_title, next_rank_hint) = building::compute_civic_rank(habitable, pop);
    let (hx, hy) = *state.home_base.lock().unwrap();
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let (seed, terrain) = {
        let w = state.world.lock().unwrap();
        (w.seed, w.terrain_type.clone())
    };
    let preset = culture::get_culture_for_coords(seed, &terrain, px, py);

    CivicStatus {
        rank_title,
        next_rank_hint,
        habitable_houses: habitable,
        total_buildings: total,
        population: pop,
        home_base_x: hx,
        home_base_y: hy,
        local_culture_name: preset.name,
        local_culture_desc: preset.description,
    }
}

/// Sets the player's current position as their emotional Home Base anchor!
#[tauri::command]
pub fn set_home_base(state: State<'_, GameState>) -> String {
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    *state.home_base.lock().unwrap() = (px, py);
    format!("🏡 Home Base ditetapkan di ({}, {})! Kamu bisa Fast Travel pulang kapan saja.", px, py)
}

/// Fast-travels the player (and any hand-holding companions!) straight back to Home Base!
#[tauri::command]
pub fn fast_travel_home(state: State<'_, GameState>) -> String {
    let (hx, hy) = *state.home_base.lock().unwrap();
    {
        let mut p = state.player.lock().unwrap();
        p.x = hx;
        p.y = hy;
    }
    {
        let mut npcs = state.npcs.lock().unwrap();
        for n in npcs.iter_mut() {
            if n.following_player {
                n.x = hx + 1;
                n.y = hy;
            }
        }
    }
    format!("🧭 Pulang cepat ke Home Base ({}, {})!", hx, hy)
}
