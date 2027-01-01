use std::collections::HashMap;
use std::sync::OnceLock;
use serde::{Deserialize, Serialize};
use crate::models::tilemap::TileType;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct VehicleProfile {
    pub kind: String,
    pub name: String,
    pub base_move_delay_ms: u32,
    pub max_energy: f32,
    pub energy_cost_per_step: f32,
    pub energy_label: String,
    pub fuel_items: Vec<String>,
    pub wide_clearance: bool,
    #[serde(default)]
    pub water_capable: bool,
    pub terrain_modifiers: HashMap<String, f32>,
}

/// Unified mounted vehicle / steed state attached to `PlayerData.mounted_vehicle`.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct VehicleState {
    pub vehicle_id: String,
    pub kind: String, // "horse" | "motorbike" | "car"
    pub name: String,
    pub energy: f32,
    pub max_energy: f32,
    pub effective_move_delay_ms: u32,
    /// If mounted from an existing Horse NPC (e.g. Kuda Surya), stores its entity_id so dismounting restores it!
    #[serde(default)]
    pub source_npc_id: Option<String>,
}

static PROFILES: OnceLock<Vec<VehicleProfile>> = OnceLock::new();

pub fn get_profiles() -> &'static [VehicleProfile] {
    PROFILES.get_or_init(|| {
        let raw = include_str!("vehicles.json");
        serde_json::from_str(raw).expect("vehicles.json must be valid JSON")
    })
}

pub fn get_profile(kind: &str) -> Option<&'static VehicleProfile> {
    get_profiles().iter().find(|p| p.kind == kind)
}

pub fn tile_key(tile: TileType) -> &'static str {
    match tile {
        TileType::Grass | TileType::SakuraGrass | TileType::BambooGrass | TileType::SavannaGrass => "grass",
        TileType::Dirt | TileType::RedClay | TileType::SwampMud => "dirt",
        TileType::Sand => "sand",
        TileType::Road => "road",
        TileType::Asphalt => "asphalt",
        TileType::Sidewalk => "sidewalk",
        TileType::Water => "water",
        TileType::DeepWater => "deep_water",
        _ => "grass",
    }
}

/// Computes effective step delay in ms based on JSON vehicle profile, current terrain, & remaining fuel/stamina.
pub fn compute_effective_delay_ms(kind: &str, tile: TileType, energy: f32) -> u32 {
    let Some(prof) = get_profile(kind) else {
        return 155;
    };
    if energy <= 0.0 {
        // Out of fuel / exhausted horse -> limp speed slower than walking until refueled/fed!
        return 185;
    }
    let mult = prof
        .terrain_modifiers
        .get(tile_key(tile))
        .copied()
        .unwrap_or(0.85)
        .max(0.35);
    ((prof.base_move_delay_ms as f32) / mult).round().clamp(38.0, 210.0) as u32
}

pub fn new_vehicle_state(kind: &str, custom_name: Option<String>, energy_opt: Option<f32>, source_npc_id: Option<String>) -> Option<VehicleState> {
    let prof = get_profile(kind)?;
    let energy = energy_opt.unwrap_or(prof.max_energy).clamp(0.0, prof.max_energy);
    Some(VehicleState {
        vehicle_id: format!("veh_{}", kind),
        kind: prof.kind.clone(),
        name: custom_name.unwrap_or_else(|| prof.name.clone()),
        energy,
        max_energy: prof.max_energy,
        effective_move_delay_ms: prof.base_move_delay_ms,
        source_npc_id,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_vehicle_json_profiles_and_terrain_modifiers() {
        let car_asphalt = compute_effective_delay_ms("car", TileType::Asphalt, 100.0);
        let car_grass = compute_effective_delay_ms("car", TileType::Grass, 100.0);
        let horse_grass = compute_effective_delay_ms("horse", TileType::Grass, 100.0);
        let empty_car = compute_effective_delay_ms("car", TileType::Asphalt, 0.0);

        // Car is much faster on city asphalt than on grass; Horse is faster than Car on grass!
        assert!(car_asphalt < 50);
        assert!(car_grass > car_asphalt);
        assert!(horse_grass < car_grass);
        assert_eq!(empty_car, 185);
    }
}
