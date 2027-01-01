use serde::{Deserialize, Serialize};

pub const INVENTORY_SIZE: usize = 27; // 9 hotbar + 18 backpack

/// Stackable slot-based inventory item.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InventorySlot {
    pub item_id: String,
    pub name: String,
    pub category: String, // "tool" | "food" | "resource" | "seed" | "placeable"
    pub quantity: i32,
    pub max_stack: i32,
}

/// Static item definition.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ItemDef {
    pub item_id: String,
    pub name: String,
    pub category: String,
    pub description: String,
    pub max_stack: i32,
    pub hunger_restore: f32,
    pub health_restore: f32,
}

/// Ingredient requirement for a crafting recipe.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Ingredient {
    pub item_id: String,
    pub name: String,
    pub quantity: i32,
}

/// Crafting recipe definition.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CraftRecipe {
    pub recipe_id: String,
    pub output_id: String,
    pub output_name: String,
    pub output_qty: i32,
    pub description: String,
    pub ingredients: Vec<Ingredient>,
}

/// Returns the complete catalog of built-in + enabled Mod items (used by Creative Mode Catalog!).
pub fn get_all_items() -> Vec<ItemDef> {
    let builtin_ids = [
        "wood_axe", "stone_axe", "wood_pickaxe", "stone_pickaxe", "iron_pickaxe", "gold_pickaxe", "diamond_pickaxe", "wood_hoe",
        "wood_sword", "stone_sword", "iron_sword", "fishing_rod", "watering_can",
        "wood", "plank", "stick", "stone", "coal", "iron_ore", "gold_ore", "diamond", "aether_crystal", "geode", "cave_mushroom", "bomb", "flower", "slime_gel",
        "wheat_seed", "carrot_seed", "cabbage_seed", "tomato_seed", "chili_seed", "eggplant_seed",
        "strawberry_seed", "blueberry_seed", "corn_seed", "grape_seed", "watermelon_seed", "pumpkin_seed", "coffee_seed",
        "wheat", "carrot", "cabbage", "tomato", "chili", "eggplant",
        "strawberry", "blueberry", "corn", "grape", "watermelon", "pumpkin", "coffee_bean",
        "fertilizer", "pumpkin_soup", "farm_pizza", "fresh_salad", "spicy_stirfry",
        "berry", "apple", "berry_jam", "bread",
        "raw_beef", "raw_chicken", "raw_mutton", "leather", "wool", "feather", "egg", "milk",
        "steak", "roast_chicken", "lamb_stew", "omelette", "cheese", "leather_bag",
        "fish_carp", "fish_salmon", "fish_golden_koi",
        "fence", "torch", "campfire",
        "fuel_can", "boat_raft", "horse_saddle", "motorbike_key", "car_key",
    ];
    let mut out = Vec::new();
    for id in builtin_ids {
        if let Some(def) = get_item_def(id) {
            out.push(def);
        }
    }
    for m in crate::game::mods::get_mod_items() {
        out.push(ItemDef {
            item_id: m.item_id,
            name: m.name,
            category: m.category,
            description: m.description,
            max_stack: m.max_stack.max(1),
            hunger_restore: m.hunger_restore,
            health_restore: m.health_restore,
        });
    }
    out
}

/// Full catalog of items in Pinenova.
pub fn get_item_def(item_id: &str) -> Option<ItemDef> {
    let def = match item_id {
        // Tools
        "wood_axe" => ItemDef {
            item_id: "wood_axe".into(), name: "Kapak Kayu".into(), category: "tool".into(),
            description: "Tebang pohon untuk mendapatkan Kayu.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "wood_pickaxe" => ItemDef {
            item_id: "wood_pickaxe".into(), name: "Beliung Kayu".into(), category: "tool".into(),
            description: "Tambang batu untuk mendapatkan Batu & Biji Besi.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "wood_hoe" => ItemDef {
            item_id: "wood_hoe".into(), name: "Cangkul".into(), category: "tool".into(),
            description: "Cangkul rumput menjadi tanah kebun untuk menanam.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "wood_sword" => ItemDef {
            item_id: "wood_sword".into(), name: "Pedang Kayu".into(), category: "tool".into(),
            description: "Pedang ringan untuk memotong semak & bertarung.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "stone_axe" => ItemDef {
            item_id: "stone_axe".into(), name: "Kapak Batu".into(), category: "tool".into(),
            description: "Kapak kuat — dapat lebih banyak Kayu dari pohon!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "stone_pickaxe" => ItemDef {
            item_id: "stone_pickaxe".into(), name: "Beliung Batu".into(), category: "tool".into(),
            description: "Beliung kuat — lebih banyak Batu & Biji Besi!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "stone_sword" => ItemDef {
            item_id: "stone_sword".into(), name: "Pedang Batu".into(), category: "tool".into(),
            description: "Pedang batu tajam buatan tangan.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "iron_pickaxe" => ItemDef {
            item_id: "iron_pickaxe".into(), name: "Beliung Besi".into(), category: "tool".into(),
            description: "Beliung besi super kuat — bonus besar untuk Emas, Berlian & Gunung!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "iron_sword" => ItemDef {
            item_id: "iron_sword".into(), name: "Pedang Besi".into(), category: "tool".into(),
            description: "Pedang besi tempaan kuat (38 dmg) untuk berburu & menjaga diri di gua!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "coal" => ItemDef {
            item_id: "coal".into(), name: "Batu Bara".into(), category: "resource".into(),
            description: "Mineral bahan bakar dari tambang & gunung (jual 20 G).".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "gold_ore" => ItemDef {
            item_id: "gold_ore".into(), name: "Biji Emas".into(), category: "resource".into(),
            description: "Mineral berharga dari Gua Tambang Lantai 5+ (jual 95 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "diamond" => ItemDef {
            item_id: "diamond".into(), name: "Berlian Murni".into(), category: "resource".into(),
            description: "Permata langka dari Gua Tambang Lantai 10+ (jual 260 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "aether_crystal" => ItemDef {
            item_id: "aether_crystal".into(), name: "Kristal Aether".into(), category: "resource".into(),
            description: "Kristal bercahaya mistis dari Inti Bumi Lantai 20+ (jual 450 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "fuel_can" => ItemDef {
            item_id: "fuel_can".into(), name: "Jerigen Bensin".into(), category: "resource".into(),
            description: "Bahan bakar untuk Motor Klasik & Mobil Touring (tekan [R] saat berkendara untuk isi bensin!).".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "boat_raft" => ItemDef {
            item_id: "boat_raft".into(), name: "Perahu Rakit Kayu".into(), category: "tool".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
            description: "⛵ Perahu/Rakit Kayu! Tekan [V] atau tombol Aksi di tepi air untuk berlayar menyeberangi laut & samudra!".into(),
        },
        "horse_saddle" => ItemDef {
            item_id: "horse_saddle".into(), name: "Pelana Kuda".into(), category: "tool".into(),
            description: "Panggil & tunggangi Kuda cepat kapan saja dengan tombol [V]! (Pakan: Apel/Gandum)".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "motorbike_key" => ItemDef {
            item_id: "motorbike_key".into(), name: "Kunci Motor Klasik".into(), category: "tool".into(),
            description: "Kendarai Motor Klasik lincah dengan tombol [V]! Kencang di jalan raya & aspal kota.".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "car_key" => ItemDef {
            item_id: "car_key".into(), name: "Kunci Mobil Touring".into(), category: "tool".into(),
            description: "Kendarai Mobil Touring berkecepatan tertinggi di jalan raya dengan tombol [V]!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        // Resources
        "wood" => ItemDef {
            item_id: "wood".into(), name: "Kayu".into(), category: "resource".into(),
            description: "Bahan dasar bangunan dan alat.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "plank" => ItemDef {
            item_id: "plank".into(), name: "Papan Kayu".into(), category: "resource".into(),
            description: "Kayu olahan untuk crafting lanjutan.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "stick" => ItemDef {
            item_id: "stick".into(), name: "Tongkat".into(), category: "resource".into(),
            description: "Gagang alat dan obor.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "stone" => ItemDef {
            item_id: "stone".into(), name: "Batu".into(), category: "resource".into(),
            description: "Batu keras untuk upgrade alat batu.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "iron_ore" => ItemDef {
            item_id: "iron_ore".into(), name: "Biji Besi".into(), category: "resource".into(),
            description: "Mineral besi berharga dari tambang batu.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "flower" => ItemDef {
            item_id: "flower".into(), name: "Bunga Liar".into(), category: "resource".into(),
            description: "Bunga padang rumput yang harum.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        // Seeds & Placeables
        "wheat_seed" => ItemDef {
            item_id: "wheat_seed".into(), name: "Benih Gandum".into(), category: "seed".into(),
            description: "Tanam di tanah cangkulan (Dirt) atau buat Roti.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "fence" => ItemDef {
            item_id: "fence".into(), name: "Pagar Kayu".into(), category: "placeable".into(),
            description: "Pasang pagar di dunia untuk menghias kebun.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "torch" => ItemDef {
            item_id: "torch".into(), name: "Obor".into(), category: "placeable".into(),
            description: "Pasang obor untuk menerangi sekitar desa.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        // Food
        "berry" => ItemDef {
            item_id: "berry".into(), name: "Beri Segar".into(), category: "food".into(),
            description: "Pulihkan +18 Lapar & +8 Nyawa.".into(),
            max_stack: 99, hunger_restore: 18.0, health_restore: 8.0,
        },
        "apple" => ItemDef {
            item_id: "apple".into(), name: "Apel Hutan".into(), category: "food".into(),
            description: "Pulihkan +24 Lapar & +12 Nyawa.".into(),
            max_stack: 99, hunger_restore: 24.0, health_restore: 12.0,
        },
        "berry_jam" => ItemDef {
            item_id: "berry_jam".into(), name: "Selai Beri".into(), category: "food".into(),
            description: "Pulihkan +45 Lapar & +25 Nyawa!".into(),
            max_stack: 99, hunger_restore: 45.0, health_restore: 25.0,
        },
        "bread" => ItemDef {
            item_id: "bread".into(), name: "Roti Hangat".into(), category: "food".into(),
            description: "Pulihkan +55 Lapar & +20 Nyawa!".into(),
            max_stack: 99, hunger_restore: 55.0, health_restore: 20.0,
        },
        // Expansion: Fishing, Watering, High-Value Crops, Combat & Campfire
        "fishing_rod" => ItemDef {
            item_id: "fishing_rod".into(), name: "Pancingan".into(), category: "tool".into(),
            description: "Hadap ke air lalu Klik Kiri untuk memancing ikan & harta karun!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "watering_can" => ItemDef {
            item_id: "watering_can".into(), name: "Penyiram".into(), category: "tool".into(),
            description: "Siram tanaman agar cepat tumbuh siap panen!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "fish_carp" => ItemDef {
            item_id: "fish_carp".into(), name: "Ikan Mas".into(), category: "food".into(),
            description: "Ikan sungai segar (+25 Lapar, +10 Nyawa) atau jual 35 G!".into(),
            max_stack: 99, hunger_restore: 25.0, health_restore: 10.0,
        },
        "fish_salmon" => ItemDef {
            item_id: "fish_salmon".into(), name: "Ikan Salmon".into(), category: "food".into(),
            description: "Salmon lezat (+40 Lapar, +20 Nyawa) atau jual 65 G!".into(),
            max_stack: 99, hunger_restore: 40.0, health_restore: 20.0,
        },
        "fish_golden_koi" => ItemDef {
            item_id: "fish_golden_koi".into(), name: "Ikan Emas Langka".into(), category: "food".into(),
            description: "Ikan legendaris berkilau! Jual seharga 180 G di Toko Desa!".into(),
            max_stack: 99, hunger_restore: 60.0, health_restore: 40.0,
        },
        "strawberry_seed" => ItemDef {
            item_id: "strawberry_seed".into(), name: "Benih Stroberi".into(), category: "seed".into(),
            description: "Tanam di tanah cangkulan — panen Stroberi bernilai tinggi!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "strawberry" => ItemDef {
            item_id: "strawberry".into(), name: "Stroberi Segar".into(), category: "food".into(),
            description: "Manis & mahal! (+30 Lapar, +15 Nyawa, jual 55 G).".into(),
            max_stack: 99, hunger_restore: 30.0, health_restore: 15.0,
        },
        "wheat" => ItemDef {
            item_id: "wheat".into(), name: "Gandum Panen".into(), category: "resource".into(),
            description: "Hasil panen kebun — jual 25 G atau olah jadi Roti!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "slime_gel" => ItemDef {
            item_id: "slime_gel".into(), name: "Gel Slime".into(), category: "resource".into(),
            description: "Drop dari Slime! Jual 20 G atau pakai untuk craft Pancingan/Obor.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "campfire" => ItemDef {
            item_id: "campfire".into(), name: "Api Unggun".into(), category: "placeable".into(),
            description: "Pasang di mana saja untuk menghangatkan malam & tidur sampai pagi!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "herbal_medicine" => ItemDef {
            item_id: "herbal_medicine".into(), name: "Jamu / Obat Herbal".into(), category: "food".into(),
            description: "Obat darurat dari Klinik! Langsung menyembuhkan sakit & +40 Nyawa.".into(),
            max_stack: 99, hunger_restore: 10.0, health_restore: 40.0,
        },
        "corn_seed" => ItemDef {
            item_id: "corn_seed".into(), name: "Benih Jagung Emas".into(), category: "seed".into(),
            description: "Tanam di tanah cangkulan — panen Jagung Emas (jual 70 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "corn" => ItemDef {
            item_id: "corn".into(), name: "Jagung Emas".into(), category: "food".into(),
            description: "Hasil panen favorit pasar (+35 Lapar, +15 Nyawa, jual 70 G)!".into(),
            max_stack: 99, hunger_restore: 35.0, health_restore: 15.0,
        },
        "coffee_seed" => ItemDef {
            item_id: "coffee_seed".into(), name: "Benih Kopi Pinus".into(), category: "seed".into(),
            description: "Komoditas ekspor mahal! Panen Biji Kopi Premium (jual 125 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "coffee_bean" => ItemDef {
            item_id: "coffee_bean".into(), name: "Biji Kopi Premium".into(), category: "resource".into(),
            description: "Biji kopi aromatik kelas atas! Jual 125 G di Pasar (lebih tinggi saat tren!).".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        // Hunting, Livestock & Cooking
        "raw_beef" => ItemDef {
            item_id: "raw_beef".into(), name: "Daging Sapi Mentah".into(), category: "food".into(),
            description: "Hasil buruan Sapi (+18 Lapar). Masak jadi Steak Panggang untuk energi besar!".into(),
            max_stack: 99, hunger_restore: 18.0, health_restore: 5.0,
        },
        "raw_chicken" => ItemDef {
            item_id: "raw_chicken".into(), name: "Daging Ayam Mentah".into(), category: "food".into(),
            description: "Hasil buruan Ayam/Kelinci (+14 Lapar). Masak jadi Ayam Panggang!".into(),
            max_stack: 99, hunger_restore: 14.0, health_restore: 4.0,
        },
        "raw_mutton" => ItemDef {
            item_id: "raw_mutton".into(), name: "Daging Domba Mentah".into(), category: "food".into(),
            description: "Hasil buruan Domba (+16 Lapar). Olah jadi Sup Daging Domba!".into(),
            max_stack: 99, hunger_restore: 16.0, health_restore: 5.0,
        },
        "leather" => ItemDef {
            item_id: "leather".into(), name: "Kulit Hewan".into(), category: "resource".into(),
            description: "Kulit berkualitas dari Sapi/Kuda/Kelinci. Bahan Tas Kulit atau jual 35 G!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "wool" => ItemDef {
            item_id: "wool".into(), name: "Wol Domba".into(), category: "resource".into(),
            description: "Wol lembut dari Domba (dicukur atau berburu). Bahan kerajinan atau jual 30 G!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "feather" => ItemDef {
            item_id: "feather".into(), name: "Bulu Ayam".into(), category: "resource".into(),
            description: "Bulu halus hasil peternakan/berburu. Jual 18 G di Pasar.".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "egg" => ItemDef {
            item_id: "egg".into(), name: "Telur Segar".into(), category: "food".into(),
            description: "Hasil ternak Ayam (+18 Lapar, +8 Nyawa). Masak jadi Telur Dadar!".into(),
            max_stack: 99, hunger_restore: 18.0, health_restore: 8.0,
        },
        "milk" => ItemDef {
            item_id: "milk".into(), name: "Susu Sapi Segar".into(), category: "food".into(),
            description: "Hasil perahan Sapi (+22 Lapar, +15 Nyawa). Olah jadi Keju Susu!".into(),
            max_stack: 99, hunger_restore: 22.0, health_restore: 15.0,
        },
        "steak" => ItemDef {
            item_id: "steak".into(), name: "Steak Panggang".into(), category: "food".into(),
            description: "Steak juicy panggang kayu (+55 Lapar, +35 Nyawa, jual 65 G)!".into(),
            max_stack: 99, hunger_restore: 55.0, health_restore: 35.0,
        },
        "roast_chicken" => ItemDef {
            item_id: "roast_chicken".into(), name: "Ayam Panggang".into(), category: "food".into(),
            description: "Ayam panggang renyah (+45 Lapar, +25 Nyawa, jual 50 G)!".into(),
            max_stack: 99, hunger_restore: 45.0, health_restore: 25.0,
        },
        "lamb_stew" => ItemDef {
            item_id: "lamb_stew".into(), name: "Sup Daging Domba".into(), category: "food".into(),
            description: "Sup hangat bergizi tinggi (+60 Lapar, +40 Nyawa, jual 75 G)!".into(),
            max_stack: 99, hunger_restore: 60.0, health_restore: 40.0,
        },
        "omelette" => ItemDef {
            item_id: "omelette".into(), name: "Telur Dadar Hangat".into(), category: "food".into(),
            description: "Sarapan favorit warga (+38 Lapar, +20 Nyawa, jual 45 G)!".into(),
            max_stack: 99, hunger_restore: 38.0, health_restore: 20.0,
        },
        "cheese" => ItemDef {
            item_id: "cheese".into(), name: "Keju Susu".into(), category: "food".into(),
            description: "Keju artisan peternakan (+42 Lapar, +28 Nyawa, jual 85 G)!".into(),
            max_stack: 99, hunger_restore: 42.0, health_restore: 28.0,
        },
        "leather_bag" => ItemDef {
            item_id: "leather_bag".into(), name: "Tas Kulit Kerajinan".into(), category: "resource".into(),
            description: "Produk kerajinan mewah dari Kulit & Wol! Jual mahal 160 G di Koperasi Desa!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "carrot_seed" => ItemDef {
            item_id: "carrot_seed".into(), name: "Benih Wortel Manis".into(), category: "seed".into(),
            description: "Tanam di tanah cangkulan & siram rutin — panen Wortel Manis (jual 42 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "carrot" => ItemDef {
            item_id: "carrot".into(), name: "Wortel Manis".into(), category: "food".into(),
            description: "Sayuran renyah hasil kebun (+28 Lapar, +12 Nyawa, pakan favorit Kuda & Kelinci, jual 42 G)!".into(),
            max_stack: 99, hunger_restore: 28.0, health_restore: 12.0,
        },
        "tomato_seed" => ItemDef {
            item_id: "tomato_seed".into(), name: "Benih Tomat Segar".into(), category: "seed".into(),
            description: "Tanaman rambat BERBUAH ULANG! Setelah panen tetap hidup & berbuah lagi (jual 52 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "tomato" => ItemDef {
            item_id: "tomato".into(), name: "Tomat Segar".into(), category: "food".into(),
            description: "Tomat merah ranum (+26 Lapar, +14 Nyawa, bahan Pizza Tani Keju, jual 52 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 26.0, health_restore: 14.0,
        },
        "pumpkin_seed" => ItemDef {
            item_id: "pumpkin_seed".into(), name: "Benih Labu Panen".into(), category: "seed".into(),
            description: "Komoditas unggulan! Panen Labu Panen jumbo (jual mahal 115 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "pumpkin" => ItemDef {
            item_id: "pumpkin".into(), name: "Labu Panen".into(), category: "food".into(),
            description: "Labu jumbo manis (+40 Lapar, +20 Nyawa, bahan Sup Labu Krim, jual 115 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 40.0, health_restore: 20.0,
        },
        "fertilizer" => ItemDef {
            item_id: "fertilizer".into(), name: "Pupuk Kompos Organik".into(), category: "placeable".into(),
            description: "Pupuk subur dari peternakan! Klik Kiri pada tanaman kebun untuk langsung mempercepat +1 tahap tumbuh!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "pumpkin_soup" => ItemDef {
            item_id: "pumpkin_soup".into(), name: "Sup Labu Krim".into(), category: "food".into(),
            description: "Olahan Labu Panen & Susu Segar (+68 Lapar, +45 Nyawa, jual 155 G di Koperasi Desa)!".into(),
            max_stack: 99, hunger_restore: 68.0, health_restore: 45.0,
        },
        "farm_pizza" => ItemDef {
            item_id: "farm_pizza".into(), name: "Pizza Tani Keju".into(), category: "food".into(),
            description: "Hidangan spesial Gandum, Tomat & Keju Susu (+78 Lapar, +52 Nyawa, jual 195 G di Koperasi Desa)!".into(),
            max_stack: 99, hunger_restore: 78.0, health_restore: 52.0,
        },
        "cabbage_seed" => ItemDef {
            item_id: "cabbage_seed".into(), name: "Benih Kubis Segar".into(), category: "seed".into(),
            description: "Tanam di tanah cangkulan — panen Kubis renyah (jual 48 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "cabbage" => ItemDef {
            item_id: "cabbage".into(), name: "Kubis Segar".into(), category: "food".into(),
            description: "Sayuran kubis renyah segar (+26 Lapar, +14 Nyawa, jual 48 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 26.0, health_restore: 14.0,
        },
        "eggplant_seed" => ItemDef {
            item_id: "eggplant_seed".into(), name: "Benih Terong Ungu".into(), category: "seed".into(),
            description: "Berbuah berulang! Panen Terong Ungu berkali-kali (jual 62 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "eggplant" => ItemDef {
            item_id: "eggplant".into(), name: "Terong Ungu".into(), category: "food".into(),
            description: "Terong ungu segar dari kebun (+30 Lapar, +16 Nyawa, jual 62 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 30.0, health_restore: 16.0,
        },
        "chili_seed" => ItemDef {
            item_id: "chili_seed".into(), name: "Benih Cabai Merah".into(), category: "seed".into(),
            description: "Berbuah berulang! Panen Cabai Pedas favorit dapur desa (jual 54 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "chili" => ItemDef {
            item_id: "chili".into(), name: "Cabai Merah Pedas".into(), category: "food".into(),
            description: "Cabai segar hangat di badan (+18 Lapar, +10 Nyawa, jual 54 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 18.0, health_restore: 10.0,
        },
        "watermelon_seed" => ItemDef {
            item_id: "watermelon_seed".into(), name: "Benih Semangka".into(), category: "seed".into(),
            description: "Buah jumbo segar bernilai tinggi! Panen Semangka Manis (jual 130 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "watermelon" => ItemDef {
            item_id: "watermelon".into(), name: "Semangka Manis".into(), category: "food".into(),
            description: "Buah semangka besar menyegarkan (+52 Lapar, +32 Nyawa, jual 130 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 52.0, health_restore: 32.0,
        },
        "blueberry_seed" => ItemDef {
            item_id: "blueberry_seed".into(), name: "Benih Bluberi".into(), category: "seed".into(),
            description: "Berbuah berulang & panen melimpah! Jual Bluberi Hutan (68 G) di Koperasi!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "blueberry" => ItemDef {
            item_id: "blueberry".into(), name: "Bluberi Hutan".into(), category: "food".into(),
            description: "Buah bluberi manis kaya vitamin (+28 Lapar, +18 Nyawa, jual 68 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 28.0, health_restore: 18.0,
        },
        "grape_seed" => ItemDef {
            item_id: "grape_seed".into(), name: "Benih Anggur Ungu".into(), category: "seed".into(),
            description: "Rambatan kebun anggur berbuah berulang! Panen Anggur Ungu (jual 85 G)!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "grape" => ItemDef {
            item_id: "grape".into(), name: "Anggur Ungu".into(), category: "food".into(),
            description: "Gugusan anggur ungu manis premium (+36 Lapar, +22 Nyawa, jual 85 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 36.0, health_restore: 22.0,
        },
        "fresh_salad" => ItemDef {
            item_id: "fresh_salad".into(), name: "Salad Kebun Segar".into(), category: "food".into(),
            description: "Perpaduan Kubis, Tomat & Wortel segar (+62 Lapar, +42 Nyawa, jual 148 G di Koperasi)!".into(),
            max_stack: 99, hunger_restore: 62.0, health_restore: 42.0,
        },
        "spicy_stirfry" => ItemDef {
            item_id: "spicy_stirfry".into(), name: "Tumis Terong Balado".into(), category: "food".into(),
            description: "Masakan pedas khas desa dari Terong, Cabai & Tomat (+72 Lapar, +46 Nyawa, jual 175 G)!".into(),
            max_stack: 99, hunger_restore: 72.0, health_restore: 46.0,
        },
        "gold_pickaxe" => ItemDef {
            item_id: "gold_pickaxe".into(), name: "Beliung Emas".into(), category: "tool".into(),
            description: "Beliung berkilau super cepat! Hancurkan batu keras & bonus +3 mineral gua!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "diamond_pickaxe" => ItemDef {
            item_id: "diamond_pickaxe".into(), name: "Beliung Berlian".into(), category: "tool".into(),
            description: "Beliung legendaris! Pecahkan hampir semua urat mineral dalam 1 pukulan & bonus +4 mineral!".into(),
            max_stack: 1, hunger_restore: 0.0, health_restore: 0.0,
        },
        "bomb" => ItemDef {
            item_id: "bomb".into(), name: "Bom Tambang".into(), category: "tool".into(),
            description: "Tekan [B] di dalam gua untuk meledakkan area 3×3 batu, bijih, peti & monster gua!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        "cave_mushroom" => ItemDef {
            item_id: "cave_mushroom".into(), name: "Jamur Gua Bercahaya".into(), category: "food".into(),
            description: "Jamur bioluminesen gua (+24 Nyawa & +18 Lapar, tekan [H] di gua atau jual 45 G)!".into(),
            max_stack: 99, hunger_restore: 18.0, health_restore: 24.0,
        },
        "geode" => ItemDef {
            item_id: "geode".into(), name: "Geode Mineral".into(), category: "resource".into(),
            description: "Batu geode penuh kristal langka dari gua dalam! Jual mahal (140 G) di Koperasi Desa!".into(),
            max_stack: 99, hunger_restore: 0.0, health_restore: 0.0,
        },
        _ => return crate::game::mods::get_mod_item(item_id),
    };
    Some(def)
}

/// All crafting recipes available in Pinenova (Base Core + Active Mod Add-Ons!).
pub fn get_all_recipes() -> Vec<CraftRecipe> {
    let mut recipes = vec![
        CraftRecipe {
            recipe_id: "craft_plank".into(),
            output_id: "plank".into(),
            output_name: "Papan Kayu".into(),
            output_qty: 2,
            description: "Olah Kayu menjadi 2 Papan Kayu.".into(),
            ingredients: vec![
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_stick".into(),
            output_id: "stick".into(),
            output_name: "Tongkat".into(),
            output_qty: 2,
            description: "Buat 2 Tongkat untuk gagang alat & obor.".into(),
            ingredients: vec![
                Ingredient { item_id: "plank".into(), name: "Papan Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_stone_axe".into(),
            output_id: "stone_axe".into(),
            output_name: "Kapak Batu".into(),
            output_qty: 1,
            description: "Upgrade kapak — panen Kayu lebih banyak!".into(),
            ingredients: vec![
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 2 },
                Ingredient { item_id: "stone".into(), name: "Batu".into(), quantity: 3 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_stone_pickaxe".into(),
            output_id: "stone_pickaxe".into(),
            output_name: "Beliung Batu".into(),
            output_qty: 1,
            description: "Upgrade beliung — tambang Batu & Besi lebih banyak!".into(),
            ingredients: vec![
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 2 },
                Ingredient { item_id: "stone".into(), name: "Batu".into(), quantity: 3 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_stone_sword".into(),
            output_id: "stone_sword".into(),
            output_name: "Pedang Batu".into(),
            output_qty: 1,
            description: "Pedang batu kokoh untuk petualangan.".into(),
            ingredients: vec![
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 1 },
                Ingredient { item_id: "stone".into(), name: "Batu".into(), quantity: 3 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_berry_jam".into(),
            output_id: "berry_jam".into(),
            output_name: "Selai Beri".into(),
            output_qty: 1,
            description: "Makanan manis (+45 Lapar, +25 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "berry".into(), name: "Beri Segar".into(), quantity: 3 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_bread".into(),
            output_id: "bread".into(),
            output_name: "Roti Hangat".into(),
            output_qty: 1,
            description: "Roti mengenyangkan (+55 Lapar, +20 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "wheat_seed".into(), name: "Benih Gandum".into(), quantity: 2 },
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_fence".into(),
            output_id: "fence".into(),
            output_name: "Pagar Kayu".into(),
            output_qty: 3,
            description: "Buat 3 Pagar Kayu untuk dipasang di dunia.".into(),
            ingredients: vec![
                Ingredient { item_id: "plank".into(), name: "Papan Kayu".into(), quantity: 2 },
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_torch".into(),
            output_id: "torch".into(),
            output_name: "Obor".into(),
            output_qty: 2,
            description: "Buat 2 Obor untuk menerangi sekitar rumah.".into(),
            ingredients: vec![
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 1 },
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_campfire".into(),
            output_id: "campfire".into(),
            output_name: "Api Unggun".into(),
            output_qty: 1,
            description: "Pasang Api Unggun untuk tidur & pulihkan tenaga!".into(),
            ingredients: vec![
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 3 },
                Ingredient { item_id: "stone".into(), name: "Batu".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_wheat_bread".into(),
            output_id: "bread".into(),
            output_name: "Roti Hangat".into(),
            output_qty: 2,
            description: "Olah Gandum Panen menjadi 2 Roti Hangat!".into(),
            ingredients: vec![
                Ingredient { item_id: "wheat".into(), name: "Gandum Panen".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_steak".into(),
            output_id: "steak".into(),
            output_name: "Steak Panggang".into(),
            output_qty: 1,
            description: "Panggang Daging Sapi (+55 Lapar, +35 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "raw_beef".into(), name: "Daging Sapi Mentah".into(), quantity: 1 },
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_roast_chicken".into(),
            output_id: "roast_chicken".into(),
            output_name: "Ayam Panggang".into(),
            output_qty: 1,
            description: "Panggang Daging Ayam (+45 Lapar, +25 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "raw_chicken".into(), name: "Daging Ayam Mentah".into(), quantity: 1 },
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_lamb_stew".into(),
            output_id: "lamb_stew".into(),
            output_name: "Sup Daging Domba".into(),
            output_qty: 1,
            description: "Masak Sup Daging Domba (+60 Lapar, +40 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "raw_mutton".into(), name: "Daging Domba Mentah".into(), quantity: 1 },
                Ingredient { item_id: "wheat".into(), name: "Gandum Panen".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_omelette".into(),
            output_id: "omelette".into(),
            output_name: "Telur Dadar Hangat".into(),
            output_qty: 1,
            description: "Masak 2 Telur Segar (+38 Lapar, +20 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "egg".into(), name: "Telur Segar".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_cheese".into(),
            output_id: "cheese".into(),
            output_name: "Keju Susu".into(),
            output_qty: 1,
            description: "Olah 2 Susu Sapi jadi Keju bernilai jual tinggi (85 G)!".into(),
            ingredients: vec![
                Ingredient { item_id: "milk".into(), name: "Susu Sapi Segar".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_fertilizer".into(),
            output_id: "fertilizer".into(),
            output_name: "Pupuk Kompos Organik".into(),
            output_qty: 3,
            description: "Olah bahan alam menjadi 3 Pupuk Kompos untuk mempercepat panen kebun!".into(),
            ingredients: vec![
                Ingredient { item_id: "berry".into(), name: "Beri Segar".into(), quantity: 2 },
                Ingredient { item_id: "wood".into(), name: "Kayu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_strawberry_jam".into(),
            output_id: "berry_jam".into(),
            output_name: "Selai Beri".into(),
            output_qty: 1,
            description: "Olah 2 Stroberi panen kebun menjadi Selai manis (+45 Lapar, jual 40 G)!".into(),
            ingredients: vec![
                Ingredient { item_id: "strawberry".into(), name: "Stroberi".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_pumpkin_soup".into(),
            output_id: "pumpkin_soup".into(),
            output_name: "Sup Labu Krim".into(),
            output_qty: 1,
            description: "Padukan Labu Panen & Susu Ternak (+68 Lapar, jual 155 G di Koperasi)!".into(),
            ingredients: vec![
                Ingredient { item_id: "pumpkin".into(), name: "Labu Panen".into(), quantity: 1 },
                Ingredient { item_id: "milk".into(), name: "Susu Sapi Segar".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_farm_pizza".into(),
            output_id: "farm_pizza".into(),
            output_name: "Pizza Tani Keju".into(),
            output_qty: 1,
            description: "Mahakarya Gandum + Tomat + Keju (+78 Lapar, jual 195 G di Koperasi)!".into(),
            ingredients: vec![
                Ingredient { item_id: "wheat".into(), name: "Gandum Panen".into(), quantity: 1 },
                Ingredient { item_id: "tomato".into(), name: "Tomat Segar".into(), quantity: 1 },
                Ingredient { item_id: "cheese".into(), name: "Keju Susu".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_fresh_salad".into(),
            output_id: "fresh_salad".into(),
            output_name: "Salad Kebun Segar".into(),
            output_qty: 1,
            description: "Olah Kubis + Tomat + Wortel segar (+62 Lapar, jual 148 G di Koperasi)!".into(),
            ingredients: vec![
                Ingredient { item_id: "cabbage".into(), name: "Kubis Segar".into(), quantity: 1 },
                Ingredient { item_id: "tomato".into(), name: "Tomat Segar".into(), quantity: 1 },
                Ingredient { item_id: "carrot".into(), name: "Wortel Manis".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_spicy_stirfry".into(),
            output_id: "spicy_stirfry".into(),
            output_name: "Tumis Terong Balado".into(),
            output_qty: 1,
            description: "Tumis Terong + Cabai + Tomat (+72 Lapar, jual 175 G di Koperasi)!".into(),
            ingredients: vec![
                Ingredient { item_id: "eggplant".into(), name: "Terong Ungu".into(), quantity: 1 },
                Ingredient { item_id: "chili".into(), name: "Cabai Merah Pedas".into(), quantity: 1 },
                Ingredient { item_id: "tomato".into(), name: "Tomat Segar".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_leather_bag".into(),
            output_id: "leather_bag".into(),
            output_name: "Tas Kulit Kerajinan".into(),
            output_qty: 1,
            description: "Kerajinan mewah dari Kulit & Wol — jual 160 G di Pasar!".into(),
            ingredients: vec![
                Ingredient { item_id: "leather".into(), name: "Kulit Hewan".into(), quantity: 3 },
                Ingredient { item_id: "wool".into(), name: "Wol Domba".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_iron_pickaxe".into(),
            output_id: "iron_pickaxe".into(),
            output_name: "Beliung Besi".into(),
            output_qty: 1,
            description: "Upgrade Beliung kuat untuk Emas, Berlian & menambang gunung!".into(),
            ingredients: vec![
                Ingredient { item_id: "iron_ore".into(), name: "Biji Besi".into(), quantity: 3 },
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_iron_sword".into(),
            output_id: "iron_sword".into(),
            output_name: "Pedang Besi".into(),
            output_qty: 1,
            description: "Pedang besi tajam (38 dmg) untuk berburu & gua dalam!".into(),
            ingredients: vec![
                Ingredient { item_id: "iron_ore".into(), name: "Biji Besi".into(), quantity: 3 },
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_bomb".into(),
            output_id: "bomb".into(),
            output_name: "Bom Tambang".into(),
            output_qty: 2,
            description: "Ledakkan area 3×3 di dalam gua [B] untuk panen bijih & kalahkan monster!".into(),
            ingredients: vec![
                Ingredient { item_id: "coal".into(), name: "Batu Bara".into(), quantity: 2 },
                Ingredient { item_id: "iron_ore".into(), name: "Biji Besi".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_gold_pickaxe".into(),
            output_id: "gold_pickaxe".into(),
            output_name: "Beliung Emas".into(),
            output_qty: 1,
            description: "Beliung super cepat + bonus +3 hasil tambang!".into(),
            ingredients: vec![
                Ingredient { item_id: "gold_ore".into(), name: "Biji Emas".into(), quantity: 3 },
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 2 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_boat_raft".into(),
            output_id: "boat_raft".into(),
            output_name: "Perahu Rakit Kayu".into(),
            output_qty: 1,
            description: "⛵ Rakit & perahu kayu ringan untuk berlayar menyeberangi laut & menemukan pulau tersembunyi!".into(),
            ingredients: vec![
                Ingredient { item_id: "wood".into(), name: "Kayu Pinus".into(), quantity: 6 },
            ],
        },
        CraftRecipe {
            recipe_id: "craft_diamond_pickaxe".into(),
            output_id: "diamond_pickaxe".into(),
            output_name: "Beliung Berlian".into(),
            output_qty: 1,
            description: "Beliung terkuat! 1-pukul hampir semua mineral + bonus +4 hasil tambang!".into(),
            ingredients: vec![
                Ingredient { item_id: "diamond".into(), name: "Berlian Murni".into(), quantity: 3 },
                Ingredient { item_id: "stick".into(), name: "Tongkat".into(), quantity: 2 },
            ],
        },
    ];
    recipes.extend(crate::game::mods::get_mod_recipes());
    recipes
}

/// Shop offer definition for the Stardew-style Village Market (`Toko Desa`).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ShopOffer {
    pub item_id: String,
    pub name: String,
    pub description: String,
    pub buy_price: i32,
}

pub fn get_shop_offers() -> Vec<ShopOffer> {
    vec![
        // 🌾 Koperasi Pertanian: Benih Sayur, Buah & Pupuk
        ShopOffer { item_id: "wheat_seed".into(), name: "Benih Gandum".into(), description: "🌾 Benih Pangan: Panen Gandum untuk Roti & Pakan Ternak (jual 25 G).".into(), buy_price: 15 },
        ShopOffer { item_id: "carrot_seed".into(), name: "Benih Wortel Manis".into(), description: "🥕 Benih Sayur: Panen Wortel renyah favorit Kuda & Kelinci (jual 42 G)!".into(), buy_price: 24 },
        ShopOffer { item_id: "cabbage_seed".into(), name: "Benih Kubis Segar".into(), description: "🥬 Benih Sayur: Kubis hijau renyah bahan Salad Kebun (jual 48 G)!".into(), buy_price: 28 },
        ShopOffer { item_id: "tomato_seed".into(), name: "Benih Tomat Segar".into(), description: "🍅 Berbuah Ulang: Panen berkali-kali tanpa tanam ulang (jual 52 G)!".into(), buy_price: 38 },
        ShopOffer { item_id: "chili_seed".into(), name: "Benih Cabai Merah".into(), description: "🌶️ Berbuah Ulang: Cabai pedas produktif untuk kuliner desa (jual 54 G)!".into(), buy_price: 40 },
        ShopOffer { item_id: "strawberry_seed".into(), name: "Benih Stroberi".into(), description: "🍓 Berbuah Ulang: Semak buah manis panen berulang (jual 55 G)!".into(), buy_price: 42 },
        ShopOffer { item_id: "eggplant_seed".into(), name: "Benih Terong Ungu".into(), description: "🍆 Berbuah Ulang: Semak terong ungu produktif (jual 62 G)!".into(), buy_price: 45 },
        ShopOffer { item_id: "blueberry_seed".into(), name: "Benih Bluberi".into(), description: "🫐 Berbuah Ulang: Panen buah bluberi melimpah setiap siklus (jual 68 G)!".into(), buy_price: 52 },
        ShopOffer { item_id: "corn_seed".into(), name: "Benih Jagung Emas".into(), description: "🌽 Berbuah Ulang: Batang jagung produktif bernilai tinggi (jual 70 G)!".into(), buy_price: 48 },
        ShopOffer { item_id: "grape_seed".into(), name: "Benih Anggur Ungu".into(), description: "🍇 Berbuah Ulang: Rambatan anggur manis kelas premium (jual 85 G)!".into(), buy_price: 62 },
        ShopOffer { item_id: "pumpkin_seed".into(), name: "Benih Labu Panen".into(), description: "🎃 Buah Jumbo: Panen Labu besar bernilai jual tinggi (jual 115 G)!".into(), buy_price: 60 },
        ShopOffer { item_id: "watermelon_seed".into(), name: "Benih Semangka".into(), description: "🍉 Buah Jumbo: Semangka manis menyegarkan harga tinggi (jual 130 G)!".into(), buy_price: 68 },
        ShopOffer { item_id: "coffee_seed".into(), name: "Benih Kopi Pinus".into(), description: "☕ Perkebunan Ekspor (Berbuah Ulang): Panen Biji Kopi Premium (jual 125 G)!".into(), buy_price: 80 },
        ShopOffer { item_id: "fertilizer".into(), name: "Pupuk Kompos Organik".into(), description: "🌱 Pupuk Kebun: Percepat pertumbuhan tanaman +1 tahap secara instan!".into(), buy_price: 18 },
        ShopOffer { item_id: "herbal_medicine".into(), name: "Jamu / Obat Herbal".into(), description: "💊 Kesehatan: Sembuhkan sakit di mana saja +40 Nyawa!".into(), buy_price: 30 },
        ShopOffer { item_id: "bread".into(), name: "Roti Hangat".into(), description: "🍞 Makanan: Pulihkan +55 Lapar & +20 Nyawa.".into(), buy_price: 30 },
        ShopOffer { item_id: "berry_jam".into(), name: "Selai Beri".into(), description: "🍓 Makanan: +45 Lapar, +25 Nyawa (syarat lamaran!).".into(), buy_price: 45 },
        ShopOffer { item_id: "torch".into(), name: "Obor Gua".into(), description: "🔥 Perlengkapan Tambang: Pasang di dalam gua [T] untuk menerangi terowongan gelap!".into(), buy_price: 12 },
        ShopOffer { item_id: "bomb".into(), name: "Bom Tambang".into(), description: "💣 Perlengkapan Tambang: Ledakkan area 3×3 di dalam gua [B] untuk panen cepat!".into(), buy_price: 55 },
        // 🧱 Toko Bahan Bangunan (untuk Cetak Biru [B] & renovasi!)
        ShopOffer { item_id: "wood".into(), name: "Kayu Bangunan".into(), description: "🧱 Toko Bangunan: Bahan utama dinding & atap Cetak Biru [B].".into(), buy_price: 12 },
        ShopOffer { item_id: "stone".into(), name: "Batu Pondasi".into(), description: "🧱 Toko Bangunan: Bahan pondasi & dinding batu Cetak Biru [B].".into(), buy_price: 15 },
        ShopOffer { item_id: "iron_ore".into(), name: "Biji Besi Proyek".into(), description: "🧱 Toko Bangunan: Bahan rangka besi proyek & peralatan.".into(), buy_price: 45 },
        ShopOffer { item_id: "fence".into(), name: "Pagar Kayu".into(), description: "🧱 Toko Bangunan: Hias halaman rumah & kebunmu.".into(), buy_price: 20 },
        ShopOffer { item_id: "campfire".into(), name: "Api Unggun".into(), description: "🏕️ Peralatan: Pasang di mana saja untuk berkemah.".into(), buy_price: 40 },
        // 🚗 Tunggangan, Kendaraan & Bahan Bakar
        ShopOffer { item_id: "fuel_can".into(), name: "Jerigen Bensin".into(), description: "⛽ Otomotif: Isi bahan bakar Motor Klasik & Mobil Touring ([R]).".into(), buy_price: 45 },
        ShopOffer { item_id: "boat_raft".into(), name: "Perahu Rakit Kayu".into(), description: "⛵ Pelayaran: Rakit/perahu kecil untuk menjelajahi laut & pulau tersembunyi ([V] di tepi air).".into(), buy_price: 120 },
        ShopOffer { item_id: "horse_saddle".into(), name: "Pelana Kuda".into(), description: "🐎 Tunggangan: Tunggangi Kuda cepat di padang & desa ([V]).".into(), buy_price: 350 },
        ShopOffer { item_id: "motorbike_key".into(), name: "Kunci Motor Klasik".into(), description: "🛵 Kendaraan: Motor klasik lincah & cepat di aspal kota ([V]).".into(), buy_price: 650 },
        ShopOffer { item_id: "car_key".into(), name: "Kunci Mobil Touring".into(), description: "🚗 Kendaraan: Mobil konvertibel kecepatan tertinggi di jalan raya ([V]).".into(), buy_price: 1800 },
    ]
}

/// Sell price in Gold for any item (0 = cannot be sold, e.g. tools).
pub fn get_sell_price(item_id: &str) -> i32 {
    match item_id {
        "wood" => 5,
        "plank" => 8,
        "stick" => 4,
        "stone" => 6,
        "coal" => 20,
        "iron_ore" => 25,
        "gold_ore" => 95,
        "diamond" => 260,
        "aether_crystal" => 450,
        "flower" => 15,
        "berry" => 12,
        "apple" => 18,
        "berry_jam" => 40,
        "bread" => 28,
        "wheat" => 25,
        "carrot" => 42,
        "cabbage" => 48,
        "tomato" => 52,
        "chili" => 54,
        "strawberry" => 55,
        "eggplant" => 62,
        "blueberry" => 68,
        "corn" => 70,
        "grape" => 85,
        "pumpkin" => 115,
        "watermelon" => 130,
        "coffee_bean" => 125,
        "fertilizer" => 10,
        "fresh_salad" => 148,
        "pumpkin_soup" => 155,
        "spicy_stirfry" => 175,
        "farm_pizza" => 195,
        "wheat_seed" => 7,
        "carrot_seed" => 12,
        "cabbage_seed" => 14,
        "tomato_seed" => 18,
        "chili_seed" => 19,
        "strawberry_seed" => 20,
        "eggplant_seed" => 21,
        "corn_seed" => 22,
        "blueberry_seed" => 25,
        "pumpkin_seed" => 28,
        "grape_seed" => 30,
        "watermelon_seed" => 32,
        "coffee_seed" => 35,
        "herbal_medicine" => 20,
        "fish_carp" => 35,
        "fish_salmon" => 65,
        "fish_golden_koi" => 180,
        "slime_gel" => 20,
        "raw_beef" => 24,
        "raw_chicken" => 18,
        "raw_mutton" => 22,
        "leather" => 35,
        "wool" => 30,
        "feather" => 18,
        "egg" => 20,
        "milk" => 28,
        "steak" => 65,
        "roast_chicken" => 50,
        "lamb_stew" => 75,
        "omelette" => 45,
        "cheese" => 85,
        "leather_bag" => 160,
        "geode" => 140,
        "cave_mushroom" => 45,
        "bomb" => 35,
        _ => 15,
    }
}

/// Creates a fresh starter kit inventory (Stardew Valley + Minecraft full adventure kit!).
pub fn create_starter_inventory() -> Vec<Option<InventorySlot>> {
    let mut inv = vec![None; INVENTORY_SIZE];
    add_item(&mut inv, "wood_axe", 1);
    add_item(&mut inv, "wood_pickaxe", 1);
    add_item(&mut inv, "wood_hoe", 1);
    add_item(&mut inv, "wood_sword", 1);
    add_item(&mut inv, "fishing_rod", 1);
    add_item(&mut inv, "watering_can", 1);
    add_item(&mut inv, "wheat_seed", 6);
    add_item(&mut inv, "carrot_seed", 3);
    add_item(&mut inv, "strawberry_seed", 2);
    add_item(&mut inv, "fertilizer", 2);
    add_item(&mut inv, "berry", 4);
    inv
}

/// Adds `quantity` of `item_id` into stackable slots. Returns true if all fit.
pub fn add_item(inventory: &mut Vec<Option<InventorySlot>>, item_id: &str, mut quantity: i32) -> bool {
    let def = match get_item_def(item_id) {
        Some(d) => d,
        None => return false,
    };

    // 1. Fill existing stacks first
    for slot in inventory.iter_mut() {
        if quantity <= 0 {
            return true;
        }
        if let Some(s) = slot {
            if s.item_id == item_id && s.quantity < s.max_stack {
                let space = s.max_stack - s.quantity;
                let add = space.min(quantity);
                s.quantity += add;
                quantity -= add;
            }
        }
    }

    // 2. Put remainder into empty slots
    for slot in inventory.iter_mut() {
        if quantity <= 0 {
            return true;
        }
        if slot.is_none() {
            let add = def.max_stack.min(quantity);
            *slot = Some(InventorySlot {
                item_id: def.item_id.clone(),
                name: def.name.clone(),
                category: def.category.clone(),
                quantity: add,
                max_stack: def.max_stack,
            });
            quantity -= add;
        }
    }

    quantity <= 0
}

/// Counts total quantity of `item_id` across all slots.
pub fn count_item(inventory: &[Option<InventorySlot>], item_id: &str) -> i32 {
    inventory
        .iter()
        .filter_map(|s| s.as_ref())
        .filter(|s| s.item_id == item_id)
        .map(|s| s.quantity)
        .sum()
}

/// Removes `quantity` of `item_id` across slots. Returns false if insufficient.
pub fn consume_item(inventory: &mut Vec<Option<InventorySlot>>, item_id: &str, mut quantity: i32) -> bool {
    if count_item(inventory, item_id) < quantity {
        return false;
    }
    for slot in inventory.iter_mut() {
        if quantity <= 0 {
            break;
        }
        if let Some(s) = slot {
            if s.item_id == item_id {
                let take = s.quantity.min(quantity);
                s.quantity -= take;
                quantity -= take;
                if s.quantity <= 0 {
                    *slot = None;
                }
            }
        }
    }
    true
}

/// Consumes 1 item from a specific slot index.
pub fn consume_from_slot(inventory: &mut Vec<Option<InventorySlot>>, slot_idx: usize) -> bool {
    if let Some(Some(s)) = inventory.get_mut(slot_idx) {
        s.quantity -= 1;
        if s.quantity <= 0 {
            inventory[slot_idx] = None;
        }
        return true;
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_inventory_no_duplication_and_stack_conservation() {
        let mut inv = vec![None; INVENTORY_SIZE];
        assert!(add_item(&mut inv, "wood", 50));
        assert_eq!(count_item(&inv, "wood"), 50);
        assert!(add_item(&mut inv, "wood", 60)); // splits cleanly across 2 stacks (99 + 11)
        assert_eq!(count_item(&inv, "wood"), 110);
        assert!(consume_item(&mut inv, "wood", 35));
        assert_eq!(count_item(&inv, "wood"), 75);
        // Consuming more than owned must fail cleanly without partial loss
        assert!(!consume_item(&mut inv, "wood", 999));
        assert_eq!(count_item(&inv, "wood"), 75);
    }
}
