use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::inventory;
use crate::game::npc::NpcData;
use crate::game::state::GameState;
use crate::game::vehicle::{self, VehicleState};
use crate::models::entity::EntityInstance;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct VehicleActionResult {
    pub success: bool,
    pub message: String,
    pub mounted_vehicle: Option<VehicleState>,
}

/// Mounts a nearby parked vehicle / Horse (including Kuda Surya) or owned vehicle key/saddle,
/// OR dismounts & parks cleanly at the player's current tile (`[V]`).
#[tauri::command]
pub fn toggle_mount_vehicle(preferred_kind: Option<String>, state: State<'_, GameState>) -> VehicleActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";

    // 1. If already mounted -> DISMOUNT & PARK!
    let existing = {
        let mut p = state.player.lock().unwrap();
        p.mounted_vehicle.take()
    };
    if let Some(v) = existing {
        let (px, py) = {
            let p = state.player.lock().unwrap();
            (p.x, p.y)
        };
        if v.kind == "horse" && v.source_npc_id.is_some() {
            // Restore the actual Horse NPC (e.g. Kuda Surya!) right beside the player!
            let mut npcs = state.npcs.lock().unwrap();
            let mut horse = NpcData::new_animal(
                &v.source_npc_id.unwrap_or_else(|| "animal_horse_kakek".into()),
                &v.name,
                "animal_horse",
                px,
                py,
                vec!["Hiiii~ 🐴 (Tekan [V] untuk menunggangiku lagi!)".into()],
            );
            horse.is_tamed = true;
            npcs.push(horse);
        } else {
            // Park vehicle entity right on the map with its saved fuel/stamina!
            let mut ents = state.entities.lock().unwrap();
            let uid = format!("parked_{}_{}_{}", v.kind, px, py);
            ents.retain(|e| e.entity_id != uid);
            ents.push(EntityInstance {
                entity_id: uid,
                definition_id: format!("prop.vehicle_{}", v.kind),
                x: px,
                y: py,
                state: format!("{:.1}|{}", v.energy, v.name),
                persistent: true,
            });
            drop(ents);
            state.invalidate_chunk_at(px, py);
        }
        return VehicleActionResult {
            success: true,
            message: format!("🅿️ Turun & memarkir {} di ({}, {}). Tekan [V] lagi untuk naik!", v.name, px, py),
            mounted_vehicle: None,
        };
    }

    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };

    // 2. Check for a nearby parked vehicle entity (`prop.vehicle_*` within 2 tiles)!
    let parked_found = {
        let mut ents = state.entities.lock().unwrap();
        if let Some(idx) = ents.iter().position(|e| {
            e.definition_id.starts_with("prop.vehicle_")
                && (e.x - px).abs() <= 2
                && (e.y - py).abs() <= 2
        }) {
            Some(ents.remove(idx))
        } else {
            None
        }
    };
    if let Some(ent) = parked_found {
        state.invalidate_chunk_at(ent.x, ent.y);
        let kind = ent.definition_id.trim_start_matches("prop.vehicle_");
        let mut parts = ent.state.splitn(2, '|');
        let saved_energy = parts.next().and_then(|s| s.parse::<f32>().ok());
        let saved_name = parts.next().map(|s| s.to_string()).filter(|s| !s.is_empty());
        if let Some(vs) = vehicle::new_vehicle_state(kind, saved_name, saved_energy, None) {
            let msg = format!("🔑 Naik {}! (Energi/Bensin: {}%) • Tekan [V] untuk parkir.", vs.name, ((vs.energy / vs.max_energy) * 100.0).round() as i32);
            state.player.lock().unwrap().mounted_vehicle = Some(vs.clone());
            return VehicleActionResult { success: true, message: msg, mounted_vehicle: Some(vs) };
        }
    }

    // 3. Check for a nearby Horse NPC (e.g. Kuda Surya or tamed horse within 2 tiles)!
    let nearby_horse = {
        let mut npcs = state.npcs.lock().unwrap();
        if let Some(idx) = npcs.iter().position(|n| {
            n.is_animal
                && n.sprite_key.contains("horse")
                && !n.is_baby_animal
                && (n.x - px).abs() <= 2
                && (n.y - py).abs() <= 2
        }) {
            Some(npcs.remove(idx))
        } else {
            None
        }
    };
    if let Some(h) = nearby_horse {
        if let Some(vs) = vehicle::new_vehicle_state("horse", Some(h.name.clone()), None, Some(h.entity_id)) {
            let msg = format!("🐎 Menunggangi {}! Lari kencang di padang & jalan desa! (Tekan [V] untuk turun)", vs.name);
            state.player.lock().unwrap().mounted_vehicle = Some(vs.clone());
            return VehicleActionResult { success: true, message: msg, mounted_vehicle: Some(vs) };
        }
    }

    // 4. Check if standing near water (prioritize Boat/Raft!) or check inventory for Car/Motorbike/Horse/Boat!
    let near_water = [(-1, 0), (1, 0), (0, -1), (0, 1), (0, 0)].iter().any(|(dx, dy)| {
        matches!(
            state.get_tile_at(px + dx, py + dy),
            crate::models::tilemap::TileType::Water | crate::models::tilemap::TileType::DeepWater
        )
    });
    let inv = state.inventory.lock().unwrap();
    let has_boat = inventory::count_item(&inv, "boat_raft") > 0;
    let chosen_kind = if let Some(pref) = preferred_kind.filter(|k| vehicle::get_profile(k).is_some()) {
        if is_creative
            || (pref == "boat" && has_boat)
            || (pref == "car" && inventory::count_item(&inv, "car_key") > 0)
            || (pref == "motorbike" && inventory::count_item(&inv, "motorbike_key") > 0)
            || (pref == "horse" && inventory::count_item(&inv, "horse_saddle") > 0)
        {
            Some(pref)
        } else {
            None
        }
    } else if near_water && (has_boat || is_creative) {
        Some("boat".to_string())
    } else if has_boat && inventory::count_item(&inv, "car_key") == 0 && inventory::count_item(&inv, "motorbike_key") == 0 && inventory::count_item(&inv, "horse_saddle") == 0 {
        Some("boat".to_string())
    } else if inventory::count_item(&inv, "car_key") > 0 {
        Some("car".to_string())
    } else if inventory::count_item(&inv, "motorbike_key") > 0 {
        Some("motorbike".to_string())
    } else if inventory::count_item(&inv, "horse_saddle") > 0 {
        Some("horse".to_string())
    } else if is_creative {
        Some("motorbike".to_string())
    } else {
        None
    };
    drop(inv);

    if let Some(kind) = chosen_kind {
        if let Some(vs) = vehicle::new_vehicle_state(&kind, None, None, None) {
            let msg = if kind == "boat" {
                format!("⛵ Berlayar dengan {}! Jelajahi samudra & pulau tersembunyi (Tekan [V] di pantai untuk turun)", vs.name)
            } else {
                format!("🚀 Mengendarai {}! (Tekan [V] untuk turun/parkir, bawa Jerigen Bensin / Pakan untuk isi ulang)", vs.name)
            };
            state.player.lock().unwrap().mounted_vehicle = Some(vs.clone());
            return VehicleActionResult { success: true, message: msg, mounted_vehicle: Some(vs) };
        }
    }

    VehicleActionResult {
        success: false,
        message: "🐎 Dekati Kuda / kendaraan parkir untuk naik [V], atau buat Perahu Rakit Kayu (6 Kayu) di Crafting untuk berlayar di laut!".into(),
        mounted_vehicle: None,
    }
}

/// Refuels Motorbike/Car with `fuel_can` or feeds Horse with `apple`/`wheat`/`berry`!
#[tauri::command]
pub fn refuel_mounted_vehicle(state: State<'_, GameState>) -> VehicleActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut player = state.player.lock().unwrap();
    let Some(ref mut v) = player.mounted_vehicle else {
        return VehicleActionResult {
            success: false,
            message: "Naiki tunggangan/kendaraan terlebih dahulu ([V]) sebelum mengisi bensin/pakan!".into(),
            mounted_vehicle: None,
        };
    };

    let Some(prof) = vehicle::get_profile(&v.kind) else {
        return VehicleActionResult { success: false, message: "Profil kendaraan tidak ditemukan.".into(), mounted_vehicle: Some(v.clone()) };
    };

    if is_creative {
        v.energy = v.max_energy;
        let snap = v.clone();
        return VehicleActionResult {
            success: true,
            message: format!("⚡ {} terisi penuh 100% (Mode Creative)!", snap.name),
            mounted_vehicle: Some(snap),
        };
    }

    let mut inv = state.inventory.lock().unwrap();
    let mut used_name: Option<String> = None;
    for item_id in &prof.fuel_items {
        if inventory::count_item(&inv, item_id) > 0 && inventory::consume_item(&mut inv, item_id, 1) {
            used_name = inventory::get_item_def(item_id).map(|d| d.name).or_else(|| Some(item_id.clone()));
            break;
        }
    }

    if let Some(iname) = used_name {
        v.energy = (v.energy + prof.max_energy * 0.75).min(v.max_energy);
        let pct = ((v.energy / v.max_energy) * 100.0).round() as i32;
        let snap = v.clone();
        VehicleActionResult {
            success: true,
            message: format!("⛽ {} diisi dengan 1x {}! ({}: {}%)", snap.name, iname, prof.energy_label, pct),
            mounted_vehicle: Some(snap),
        }
    } else {
        let needed = if v.kind == "horse" { "Apel Hutan / Gandum / Beri" } else { "Jerigen Bensin (beli di Koperasi/Toko)" };
        let snap = v.clone();
        VehicleActionResult {
            success: false,
            message: format!("⛽ Butuh {} di dalam tas untuk mengisi {}!", needed, snap.name),
            mounted_vehicle: Some(snap),
        }
    }
}
