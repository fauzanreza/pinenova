use serde::{Deserialize, Serialize};
use crate::game::world::infinite::{hash_coords, INF_REGION_SIZE};

/// Data-driven Culture Preset ("Beda Kota, Beda Budaya") for 32x32 regions.
/// Easily extensible via JSON mods without changing engine code.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CulturePreset {
    pub culture_id: String,
    pub name: String,
    pub description: String,
    pub default_wall: String,     // "wood" | "stone" | "brick"
    pub default_roof_color: String,
    pub signature_crop: String,   // "wheat" | "strawberry"
    pub favored_gift: String,     // "flower" | "berry" | "iron_ore" | "fish_salmon"
    pub market_price_mult: f32,   // regional supply-demand multiplier (0.85..1.35)
}

/// Deterministically resolves the Culture Preset for any world coordinate `(x, y)` in O(1).
pub fn get_culture_for_coords(seed: u32, terrain_type: &str, x: i32, y: i32) -> CulturePreset {
    let rx = x.div_euclid(INF_REGION_SIZE);
    let ry = y.div_euclid(INF_REGION_SIZE);
    let h = hash_coords(seed.wrapping_add(5050), rx, ry);

    // Starter region (0, 0) is always the warm curated "Lembah Pinus" starter village
    if rx == 0 && ry == 0 {
        return CulturePreset {
            culture_id: "lembah_pinus".into(),
            name: "Budaya Lembah Pinus".into(),
            description: "Desa perantau yang hangat dengan rumah kayu beratap merah dan kebun gandum subur.".into(),
            default_wall: "wood".into(),
            default_roof_color: "#b84a39".into(),
            signature_crop: "wheat".into(),
            favored_gift: "flower".into(),
            market_price_mult: 1.0,
        };
    }

    match terrain_type.to_lowercase().as_str() {
        "desert" => CulturePreset {
            culture_id: "oasis_pasir".into(),
            name: "Budaya Oasis Gurun".into(),
            description: "Pemukiman batu pasir cerah yang menghargai air, buah segar, dan kerajinan besi.".into(),
            default_wall: "stone".into(),
            default_roof_color: "#d49a3a".into(),
            signature_crop: "wheat".into(),
            favored_gift: "berry".into(),
            market_price_mult: 1.2,
        },
        "winter" => CulturePreset {
            culture_id: "puncak_salju".into(),
            name: "Budaya Puncak Salju".into(),
            description: "Desa pegunungan beratap biru kokoh dengan tradisi pandai besi & roti hangat.".into(),
            default_wall: "stone".into(),
            default_roof_color: "#3b6ea5".into(),
            signature_crop: "wheat".into(),
            favored_gift: "iron_ore".into(),
            market_price_mult: 1.15,
        },
        _ => match h % 3 {
            0 => CulturePreset {
                culture_id: "rimba_hijau".into(),
                name: "Budaya Rimba Hijau".into(),
                description: "Pengrajin kayu & kebun stroberi di bawah rindangnya pohon raksasa.".into(),
                default_wall: "wood".into(),
                default_roof_color: "#3f7d4d".into(),
                signature_crop: "strawberry".into(),
                favored_gift: "berry".into(),
                market_price_mult: 1.05,
            },
            1 => CulturePreset {
                culture_id: "pesisir_biru".into(),
                name: "Budaya Pesisir Danau".into(),
                description: "Desa nelayan ramah yang gemar ikan segar dan rumah bata hangat.".into(),
                default_wall: "brick".into(),
                default_roof_color: "#3b6ea5".into(),
                signature_crop: "wheat".into(),
                favored_gift: "fish_salmon".into(),
                market_price_mult: 1.12,
            },
            _ => CulturePreset {
                culture_id: "lembah_bunga".into(),
                name: "Budaya Lembah Bunga".into(),
                description: "Komunitas seniman & petani bunga dengan rumah beratap terakota cerah.".into(),
                default_wall: "wood".into(),
                default_roof_color: "#b84a39".into(),
                signature_crop: "strawberry".into(),
                favored_gift: "flower".into(),
                market_price_mult: 0.95,
            },
        },
    }
}
