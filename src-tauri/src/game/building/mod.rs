use std::fs;
use std::path::PathBuf;
use serde::{Deserialize, Serialize};

/// Reusable Architect Blueprint definition saved as lightweight JSON (`blueprints/<id>.json`).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct BlueprintDef {
    pub blueprint_id: String,
    pub name: String,
    pub width: i32,          // Exterior footprint width in tiles (4..10)
    pub height: i32,         // Exterior footprint height in tiles (4..8)
    pub wall_material: String, // "wood" | "stone" | "brick"
    pub roof_style: String,    // "gable" | "flat" | "pagoda"
    pub roof_color: String,    // hex color e.g. "#b84a39"
    pub door_x: i32,           // relative X along front facade (1..width-2)
    #[serde(default)]
    pub windows: Vec<(i32, i32)>,
    #[serde(default)]
    pub ornaments: Vec<String>, // e.g. "chimney", "flower_box", "lantern"
}

/// Automatic RAB (Rencana Anggaran Biaya / Bill of Quantities) derived from Blueprint dimensions & materials.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct BillOfQuantities {
    pub wood: i32,
    pub stone: i32,
    pub iron_ore: i32,
    pub contractor_gold: i32,
    pub contractor_days: i32,
    pub diy_hunger_cost: f32,
}

/// Furniture item placed inside a building's expanded TARDIS interior (`InteriorScene`).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct FurnitureItem {
    pub kind: String, // "bed" | "lamp" | "table" | "chair" | "fireplace" | "bookshelf"
    pub x: i32,
    pub y: i32,
}

/// A single sparse building entry placed on the overworld (`WorldScene`) with lazy TARDIS interior state.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PlacedBuilding {
    pub building_id: String,
    pub blueprint_id: String,
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub wall_material: String,
    pub roof_style: String,
    pub roof_color: String,
    pub door_x: i32,
    #[serde(default)]
    pub windows: Vec<(i32, i32)>,
    #[serde(default)]
    pub ornaments: Vec<String>,
    /// "diy" | "contractor"
    pub build_mode: String,
    /// 0 = Patok & Tali, 1 = Scaffolding & Terpal + Tukang, 2 = Selesai!
    pub phase: i32,
    pub days_remaining: i32,
    /// TARDIS expanded interior dimensions (2x exterior footprint!)
    pub interior_w: i32,
    pub interior_h: i32,
    #[serde(default)]
    pub interior_furniture: Vec<FurnitureItem>,
    #[serde(default)]
    pub is_habitable: bool,
    #[serde(default)]
    pub resident_npc_id: Option<String>,
}

/// Organic Civic Progression (Perantau narrative: Pekerja -> Perintis -> Kepala Desa -> Walikota).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CivicStatus {
    pub rank_title: String,
    pub next_rank_hint: String,
    pub habitable_houses: usize,
    pub total_buildings: usize,
    pub population: usize,
    pub home_base_x: i32,
    pub home_base_y: i32,
    pub local_culture_name: String,
    pub local_culture_desc: String,
}

/// Computes automatic RAB (Bill of Quantities) from footprint area & wall material.
pub fn calculate_rab(bp: &BlueprintDef) -> BillOfQuantities {
    let w = bp.width.clamp(4, 10);
    let h = bp.height.clamp(4, 8);
    let area = w * h;
    let perimeter = 2 * (w + h);

    let (wood, stone, iron_ore) = match bp.wall_material.as_str() {
        "stone" => (
            (perimeter / 2).max(4),
            (area / 2 + 4).max(6),
            (bp.ornaments.len() as i32 + 1).max(1),
        ),
        "brick" => (
            (perimeter / 2 + 2).max(4),
            (area / 2 + 2).max(5),
            (bp.ornaments.len() as i32 + 2).max(2),
        ),
        _ => (
            (area / 2 + 4).max(6),
            (perimeter / 3).max(2),
            bp.ornaments.len() as i32,
        ),
    };

    let contractor_gold = (area * 12 + stone * 6 + iron_ore * 15).max(80);
    let contractor_days = if area <= 24 { 1 } else if area <= 48 { 2 } else { 3 };
    let diy_hunger_cost = (12.0 + area as f32 * 0.45).min(45.0);

    BillOfQuantities {
        wood,
        stone,
        iron_ore,
        contractor_gold,
        contractor_days,
        diy_hunger_cost,
    }
}

/// Terraria-style Habitability Detection:
/// Requires at least 1 Bed, 1 Light Source (Lamp or Fireplace), and 1 Table/Chair!
pub fn check_habitability(furniture: &[FurnitureItem]) -> bool {
    let has_bed = furniture.iter().any(|f| f.kind == "bed");
    let has_light = furniture.iter().any(|f| f.kind == "lamp" || f.kind == "fireplace");
    let has_table_or_chair = furniture.iter().any(|f| f.kind == "table" || f.kind == "chair");
    has_bed && has_light && has_table_or_chair
}

/// Computes organic civic rank from player-built habitable homes & town population.
pub fn compute_civic_rank(habitable_houses: usize, population: usize) -> (String, String) {
    if habitable_houses >= 6 && population >= 12 {
        (
            "Walikota".to_string(),
            "Puncak kepemimpinan! Kotamu berkembang pesat dan makmur.".to_string(),
        )
    } else if habitable_houses >= 3 {
        (
            "Kepala Desa".to_string(),
            format!("Bangun {} rumah layak huni lagi untuk menjadi Walikota!", 6usize.saturating_sub(habitable_houses)),
        )
    } else if habitable_houses >= 1 {
        (
            "Perintis".to_string(),
            format!("Bangun {} rumah layak huni lagi untuk diangkat menjadi Kepala Desa!", 3usize.saturating_sub(habitable_houses)),
        )
    } else {
        (
            "Perantau / Pekerja".to_string(),
            "Rancang Cetak Biru [B], bangun 1 rumah, dan lengkapi Kasur + Lampu + Meja agar menjadi Perintis!".to_string(),
        )
    }
}

/// Advances all contractor construction sites by 1 day (called when sleeping / new day).
/// Returns status announcements for completed buildings!
pub fn advance_contractor_sites(buildings: &mut [PlacedBuilding]) -> Vec<String> {
    let mut news = Vec::new();
    for b in buildings.iter_mut() {
        if b.phase >= 2 {
            continue;
        }
        b.days_remaining = (b.days_remaining - 1).max(0);
        if b.days_remaining == 0 {
            b.phase = 2;
            news.push(format!("🏗️ Proyek '{}' selesai dibangun oleh tukang! Siap dimasuki & didekorasi.", b.name));
        } else {
            b.phase = 1; // Scaffolding + tarp active!
            news.push(format!("👷 Tukang sedang mengerjakan '{}' ({} hari lagi).", b.name, b.days_remaining));
        }
    }
    news
}

pub fn blueprints_dir() -> PathBuf {
    let mut p = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    p.push("blueprints");
    p
}

pub fn builtin_blueprints() -> Vec<BlueprintDef> {
    vec![
        BlueprintDef {
            blueprint_id: "bp_cottage_wood".into(),
            name: "Pondok Perintis Kayu".into(),
            width: 5,
            height: 4,
            wall_material: "wood".into(),
            roof_style: "gable".into(),
            roof_color: "#b84a39".into(),
            door_x: 2,
            windows: vec![(1, 2), (3, 2)],
            ornaments: vec!["flower_box".into()],
        },
        BlueprintDef {
            blueprint_id: "bp_stone_manor".into(),
            name: "Rumah Batu Hangat".into(),
            width: 6,
            height: 5,
            wall_material: "stone".into(),
            roof_style: "gable".into(),
            roof_color: "#3b6ea5".into(),
            door_x: 3,
            windows: vec![(1, 2), (4, 2)],
            ornaments: vec!["chimney".into(), "lantern".into()],
        },
        BlueprintDef {
            blueprint_id: "bp_brick_shop".into(),
            name: "Kedai Bata Desa".into(),
            width: 6,
            height: 4,
            wall_material: "brick".into(),
            roof_style: "pagoda".into(),
            roof_color: "#3f7d4d".into(),
            door_x: 2,
            windows: vec![(1, 2), (4, 2)],
            ornaments: vec!["lantern".into()],
        },
    ]
}

pub fn list_all_blueprints() -> Vec<BlueprintDef> {
    let mut list = builtin_blueprints();
    let dir = blueprints_dir();
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.filter_map(Result::ok) {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(raw) = fs::read_to_string(&path) {
                    if let Ok(bp) = serde_json::from_str::<BlueprintDef>(&raw) {
                        if let Some(pos) = list.iter().position(|b| b.blueprint_id == bp.blueprint_id) {
                            list[pos] = bp;
                        } else {
                            list.push(bp);
                        }
                    }
                }
            }
        }
    }
    list
}

pub fn save_blueprint_json(bp: &BlueprintDef) -> Result<String, String> {
    let dir = blueprints_dir();
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safe_id: String = bp
        .blueprint_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .collect();
    let file = dir.join(format!("{}.json", if safe_id.is_empty() { "custom_bp" } else { &safe_id }));
    let json = serde_json::to_string_pretty(bp).map_err(|e| e.to_string())?;
    fs::write(&file, json).map_err(|e| e.to_string())?;
    Ok(file.to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rab_scaling_and_materials() {
        let small = builtin_blueprints()[0].clone();
        let big = BlueprintDef { width: 8, height: 6, wall_material: "stone".into(), ..small.clone() };
        let rab_s = calculate_rab(&small);
        let rab_b = calculate_rab(&big);
        assert!(rab_b.contractor_gold > rab_s.contractor_gold);
        assert!(rab_b.stone > rab_s.stone);
        assert!(rab_b.contractor_days >= rab_s.contractor_days);
    }

    #[test]
    fn test_terraria_habitability_requires_all_three() {
        let mut f = vec![FurnitureItem { kind: "bed".into(), x: 1, y: 1 }];
        assert!(!check_habitability(&f));
        f.push(FurnitureItem { kind: "lamp".into(), x: 3, y: 1 });
        assert!(!check_habitability(&f));
        f.push(FurnitureItem { kind: "table".into(), x: 5, y: 3 });
        assert!(check_habitability(&f));
    }

    #[test]
    fn test_civic_rank_progression() {
        assert_eq!(compute_civic_rank(0, 5).0, "Perantau / Pekerja");
        assert_eq!(compute_civic_rank(1, 6).0, "Perintis");
        assert_eq!(compute_civic_rank(3, 8).0, "Kepala Desa");
        assert_eq!(compute_civic_rank(6, 12).0, "Walikota");
    }
}
