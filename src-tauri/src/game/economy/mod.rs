use serde::{Deserialize, Serialize};

/// Daily Market & Festival Snapshot (pure O(1) deterministic math from `day`!).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MarketSnapshot {
    pub day: i32,
    pub is_festival: bool,
    pub trend_id: String,
    pub title: String,
    pub description: String,
    pub buy_discount_pct: i32,
    pub boosted_category: String,
    pub sell_bonus_pct: i32,
}

/// Investable business / rental venture so players can grow from worker -> tycoon!
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct BusinessDef {
    pub business_id: String,
    pub name: String,
    pub description: String,
    pub cost: i32,
    pub daily_income: i32,
    pub icon: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct BusinessPortfolio {
    pub market: MarketSnapshot,
    pub businesses: Vec<BusinessDef>,
    pub owned_ids: Vec<String>,
    pub rented_houses: usize,
    pub daily_rental_income: i32,
    pub total_daily_income: i32,
    pub player_gold: i32,
    #[serde(default)]
    pub sell_prices: std::collections::HashMap<String, i32>,
    #[serde(default)]
    pub base_sell_prices: std::collections::HashMap<String, i32>,
}

pub fn get_all_businesses() -> Vec<BusinessDef> {
    vec![
        BusinessDef {
            business_id: "market_stall".into(),
            name: "Sewa Lapak Pasar".into(),
            description: "Lapak strategis di pusat pasar untuk menjual hasil bumi warga setiap hari.".into(),
            cost: 250,
            daily_income: 85,
            icon: "🏪".into(),
        },
        BusinessDef {
            business_id: "coffee_shop".into(),
            name: "Kedai Kopi & Roti".into(),
            description: "Kafe hangat favorit warga desa & kota. Pendapatan harian stabil & tinggi!".into(),
            cost: 800,
            daily_income: 260,
            icon: "☕".into(),
        },
        BusinessDef {
            business_id: "coffee_estate".into(),
            name: "Perkebunan Kopi Pinus".into(),
            description: "Lahan perkebunan ekspor kopi & jagung emas berskala besar.".into(),
            cost: 2500,
            daily_income: 780,
            icon: "🌱".into(),
        },
        BusinessDef {
            business_id: "pine_resort".into(),
            name: "Resort Lembah Pinus".into(),
            description: "Penginapan wisata mewah — puncak kejayaan bisnis di Pinenova!".into(),
            cost: 6000,
            daily_income: 2100,
            icon: "🏨".into(),
        },
    ]
}

/// Pure O(1) daily market & weekly Festival Lampion calculator!
pub fn get_daily_market(day: i32) -> MarketSnapshot {
    let d = day.max(1);
    if d % 7 == 0 {
        return MarketSnapshot {
            day: d,
            is_festival: true,
            trend_id: "festival".into(),
            title: "🏮 HARI FESTIVAL LAMPION!".into(),
            description: "Pasar Malam meriah! Diskon belanja 25% & SEMUA harga jual naik +35%!".into(),
            buy_discount_pct: 25,
            boosted_category: "all".into(),
            sell_bonus_pct: 35,
        };
    }

    match d % 4 {
        1 => MarketSnapshot {
            day: d,
            is_festival: false,
            trend_id: "harvest_boom".into(),
            title: "📈 Tren Pasar: Musim Panen Sayur, Buah & Kopi!".into(),
            description: "Permintaan hasil kebun (Gandum, Wortel, Tomat, Stroberi, Jagung, Labu, Kopi) naik +40% di Koperasi!".into(),
            buy_discount_pct: 0,
            boosted_category: "crop".into(),
            sell_bonus_pct: 40,
        },
        2 => MarketSnapshot {
            day: d,
            is_festival: false,
            trend_id: "mining_boom".into(),
            title: "⛏️ Tren Pasar: Proyek Bangunan Besar!".into(),
            description: "Permintaan tambang (Batu, Biji Besi, Kayu, Gel Slime) naik +45% hari ini!".into(),
            buy_discount_pct: 0,
            boosted_category: "mining".into(),
            sell_bonus_pct: 45,
        },
        3 => MarketSnapshot {
            day: d,
            is_festival: false,
            trend_id: "fish_boom".into(),
            title: "🐟 Tren Pasar: Pesta Ikan Segar!".into(),
            description: "Harga jual semua ikan (Mas, Salmon, Koi Emas) melambung +50% hari ini!".into(),
            buy_discount_pct: 0,
            boosted_category: "fish".into(),
            sell_bonus_pct: 50,
        },
        _ => MarketSnapshot {
            day: d,
            is_festival: false,
            trend_id: "craft_boom".into(),
            title: "🍞 Tren Pasar: Kuliner Tani & Produk Ternak!".into(),
            description: "Olahan tani & ternak (Roti, Selai, Keju, Sup Labu, Pizza Tani, Susu, Telur, Wol) naik +35% di Koperasi!".into(),
            buy_discount_pct: 0,
            boosted_category: "craft".into(),
            sell_bonus_pct: 35,
        },
    }
}

pub fn item_market_category(item_id: &str) -> &'static str {
    match item_id {
        "wheat" | "strawberry" | "corn" | "coffee_bean" | "carrot" | "tomato" | "pumpkin"
        | "cabbage" | "eggplant" | "chili" | "watermelon" | "blueberry" | "grape" => "crop",
        "stone" | "coal" | "iron_ore" | "gold_ore" | "diamond" | "aether_crystal" | "geode" | "cave_mushroom" | "bomb" | "wood" | "plank" | "slime_gel" => "mining",
        "fish_carp" | "fish_salmon" | "fish_golden_koi" => "fish",
        "bread" | "berry_jam" | "flower" | "apple" | "berry"
        | "steak" | "roast_chicken" | "lamb_stew" | "omelette" | "cheese"
        | "pumpkin_soup" | "farm_pizza" | "fresh_salad" | "spicy_stirfry" | "fertilizer"
        | "leather_bag" | "leather" | "wool" | "egg" | "milk"
        | "raw_beef" | "raw_chicken" | "raw_mutton" | "feather" => "craft",
        _ => "other",
    }
}

pub fn effective_buy_price(base_price: i32, day: i32) -> i32 {
    let m = get_daily_market(day);
    if m.buy_discount_pct > 0 {
        ((base_price * (100 - m.buy_discount_pct)) / 100).max(1)
    } else {
        base_price
    }
}

pub fn effective_sell_price(item_id: &str, base_price: i32, day: i32) -> i32 {
    let m = get_daily_market(day);
    let boosted = m.boosted_category == "all" || m.boosted_category == item_market_category(item_id);
    if boosted && m.sell_bonus_pct > 0 {
        (base_price * (100 + m.sell_bonus_pct)) / 100
    } else {
        base_price
    }
}

/// Computes total daily passive income from owned businesses + habitable Blueprint rental houses (+150 G each).
pub fn compute_daily_passive_income(owned_ids: &[String], habitable_houses: usize) -> (i32, i32) {
    let defs = get_all_businesses();
    let biz_income: i32 = owned_ids
        .iter()
        .filter_map(|id| defs.iter().find(|d| &d.business_id == id))
        .map(|d| d.daily_income)
        .sum();
    let rent_income = (habitable_houses as i32) * 150;
    (biz_income, rent_income)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_festival_day_and_dynamic_market_prices() {
        let fest = get_daily_market(7);
        assert!(fest.is_festival);
        assert_eq!(effective_buy_price(100, 7), 75);
        assert_eq!(effective_sell_price("iron_ore", 100, 7), 135);

        // Day 2 = mining boom (+45%)
        assert_eq!(effective_sell_price("iron_ore", 100, 2), 145);
        assert_eq!(effective_sell_price("wheat", 100, 2), 100);

        let (biz, rent) = compute_daily_passive_income(&["market_stall".into(), "coffee_shop".into()], 2);
        assert_eq!(biz, 345);
        assert_eq!(rent, 300);
    }
}
