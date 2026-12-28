use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::{OnceLock, RwLock};
use crate::game::inventory::{CraftRecipe, Ingredient, ItemDef};

/// Manifest file (`mods/<mod_id>/mod.json`).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ModManifest {
    pub mod_id: String,
    pub name: String,
    pub version: String,
    pub author: String,
    pub description: String,
    #[serde(default = "default_true")]
    pub enabled: bool,
}

fn default_true() -> bool {
    true
}

/// Custom building / structure definition (`structures.json`).
/// Layout symbols:
///   '#' = Wall, '.' = Floor, 'D' = Doorway (Floor), 'R' = Road, 'G' = Dirt, ' ' = keep terrain
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ModStructureDef {
    pub structure_id: String,
    pub name: String,
    #[serde(default = "default_biome")]
    pub biome: String, // "any" | "forest" | "desert" | "winter"
    #[serde(default = "default_spawn_chance")]
    pub spawn_chance: f32, // 0.0 .. 1.0 per 32x32 region
    pub layout: Vec<String>,
}

fn default_biome() -> String {
    "any".to_string()
}

fn default_spawn_chance() -> f32 {
    0.45
}

/// Custom NPC definition (`npcs.json`) with explicit lightweight psychological metadata!
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ModNpcDef {
    pub npc_id: String,
    pub name: String,
    pub family_name: String,
    #[serde(default = "default_npc_gender")]
    pub gender: String, // "Perempuan" | "Laki-laki"
    #[serde(default = "default_npc_age")]
    pub age_years: i32,
    #[serde(default)]
    pub attachment_style: String, // "" (auto) | "Aman" | "Cemas" | "Menghindar"
    #[serde(default)]
    pub love_language: String, // "" (auto) | "Sentuhan Fisik" | "Kata-Kata Afirmasi" | ...
    pub job: String,
    pub work_activity: String,
    pub trait_name: String,
    pub favorite_gift: String,
    pub favorite_gift_name: String,
    #[serde(default = "default_sprite")]
    pub sprite_key: String, // "npc_maya" | "npc_bram" | "npc_oren"
    pub dialogue: Vec<String>,
}

fn default_npc_gender() -> String {
    "Perempuan".to_string()
}

fn default_npc_age() -> i32 {
    24
}

fn default_sprite() -> String {
    "npc_maya".to_string()
}

/// Quest / Mission definition (`quests.json` & built-in quests).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct QuestDef {
    pub quest_id: String,
    pub title: String,
    pub description: String,
    pub target_item: String,
    pub target_item_name: String,
    pub target_qty: i32,
    pub reward_item: String,
    pub reward_item_name: String,
    pub reward_qty: i32,
    #[serde(default = "default_source")]
    pub source_mod: String,
}

fn default_source() -> String {
    "Core".to_string()
}

/// Lightweight summary sent to the Mod Menu UI.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ModSummary {
    pub mod_id: String,
    pub name: String,
    pub version: String,
    pub author: String,
    pub description: String,
    pub enabled: bool,
    pub folder_path: String,
    pub items_count: usize,
    pub recipes_count: usize,
    pub structures_count: usize,
    pub npcs_count: usize,
    pub quests_count: usize,
}

#[derive(Clone, Debug, Default)]
pub struct ModRegistry {
    pub summaries: Vec<ModSummary>,
    pub items: Vec<ItemDef>,
    pub recipes: Vec<CraftRecipe>,
    pub structures: Vec<ModStructureDef>,
    pub npcs: Vec<ModNpcDef>,
    pub quests: Vec<QuestDef>,
}

static MOD_REGISTRY: OnceLock<RwLock<ModRegistry>> = OnceLock::new();

pub fn mods_dir() -> PathBuf {
    let mut path = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    path.push("mods");
    path
}

fn read_json_vec<T: for<'de> Deserialize<'de>>(path: &PathBuf) -> Vec<T> {
    if !path.exists() {
        return vec![];
    }
    match fs::read_to_string(path) {
        Ok(text) => serde_json::from_str::<Vec<T>>(&text).unwrap_or_default(),
        Err(_) => vec![],
    }
}

/// Built-in starter quests so the Mission system works out of the box even before adding mods.
pub fn builtin_quests() -> Vec<QuestDef> {
    vec![
        QuestDef {
            quest_id: "core_gather_wood".into(),
            title: "Tukang Kayu Pemula".into(),
            description: "Tebang pohon dengan Kapak dan kumpulkan 5 Kayu untuk membantu perbaikan desa.".into(),
            target_item: "wood".into(),
            target_item_name: "Kayu".into(),
            target_qty: 5,
            reward_item: "berry_jam".into(),
            reward_item_name: "Selai Beri".into(),
            reward_qty: 2,
            source_mod: "Pinenova Core".into(),
        },
        QuestDef {
            quest_id: "core_mine_stone".into(),
            title: "Penambang Gunung".into(),
            description: "Tambang batu dengan Beliung dan kumpulkan 5 Batu untuk pondasi jembatan.".into(),
            target_item: "stone".into(),
            target_item_name: "Batu".into(),
            target_qty: 5,
            reward_item: "bread".into(),
            reward_item_name: "Roti Hangat".into(),
            reward_qty: 2,
            source_mod: "Pinenova Core".into(),
        },
        QuestDef {
            quest_id: "core_flower_gift".into(),
            title: "Buket Bunga Desa".into(),
            description: "Petik 3 Bunga Liar di padang rumput untuk dekorasi Alun-Alun.".into(),
            target_item: "flower".into(),
            target_item_name: "Bunga Liar".into(),
            target_qty: 3,
            reward_item: "wheat_seed".into(),
            reward_item_name: "Benih Gandum".into(),
            reward_qty: 5,
            source_mod: "Pinenova Core".into(),
        },
    ]
}

fn load_registry_from_disk() -> ModRegistry {
    let mut reg = ModRegistry::default();
    let dir = mods_dir();
    let _ = fs::create_dir_all(&dir);

    let Ok(entries) = fs::read_dir(&dir) else {
        return reg;
    };

    for entry in entries.filter_map(Result::ok) {
        let mod_path = entry.path();
        if !mod_path.is_dir() {
            continue;
        }
        let manifest_path = mod_path.join("mod.json");
        if !manifest_path.exists() {
            continue;
        }
        let Ok(manifest_text) = fs::read_to_string(&manifest_path) else {
            continue;
        };
        let Ok(manifest) = serde_json::from_str::<ModManifest>(&manifest_text) else {
            continue;
        };

        let items: Vec<ItemDef> = read_json_vec(&mod_path.join("items.json"));
        let recipes: Vec<CraftRecipe> = read_json_vec(&mod_path.join("recipes.json"));
        let structures: Vec<ModStructureDef> = read_json_vec(&mod_path.join("structures.json"));
        let npcs: Vec<ModNpcDef> = read_json_vec(&mod_path.join("npcs.json"));
        let mut quests: Vec<QuestDef> = read_json_vec(&mod_path.join("quests.json"));
        for q in quests.iter_mut() {
            q.source_mod = manifest.name.clone();
        }

        reg.summaries.push(ModSummary {
            mod_id: manifest.mod_id.clone(),
            name: manifest.name.clone(),
            version: manifest.version.clone(),
            author: manifest.author.clone(),
            description: manifest.description.clone(),
            enabled: manifest.enabled,
            folder_path: mod_path.to_string_lossy().to_string(),
            items_count: items.len(),
            recipes_count: recipes.len(),
            structures_count: structures.len(),
            npcs_count: npcs.len(),
            quests_count: quests.len(),
        });

        if manifest.enabled {
            reg.items.extend(items);
            reg.recipes.extend(recipes);
            reg.structures.extend(structures);
            reg.npcs.extend(npcs);
            reg.quests.extend(quests);
        }
    }

    reg.summaries.sort_by(|a, b| a.name.cmp(&b.name));
    reg
}

fn registry_lock() -> &'static RwLock<ModRegistry> {
    MOD_REGISTRY.get_or_init(|| RwLock::new(load_registry_from_disk()))
}

pub fn reload_all() -> Vec<ModSummary> {
    let fresh = load_registry_from_disk();
    let summaries = fresh.summaries.clone();
    if let Ok(mut guard) = registry_lock().write() {
        *guard = fresh;
    }
    summaries
}

pub fn get_summaries() -> Vec<ModSummary> {
    registry_lock().read().map(|r| r.summaries.clone()).unwrap_or_default()
}

pub fn get_mod_item(item_id: &str) -> Option<ItemDef> {
    registry_lock()
        .read()
        .ok()
        .and_then(|r| r.items.iter().find(|i| i.item_id == item_id).cloned())
}

pub fn get_mod_items() -> Vec<ItemDef> {
    registry_lock().read().map(|r| r.items.clone()).unwrap_or_default()
}

pub fn get_mod_recipes() -> Vec<CraftRecipe> {
    registry_lock().read().map(|r| r.recipes.clone()).unwrap_or_default()
}

pub fn get_mod_structures() -> Vec<ModStructureDef> {
    registry_lock().read().map(|r| r.structures.clone()).unwrap_or_default()
}

pub fn get_mod_npcs() -> Vec<ModNpcDef> {
    registry_lock().read().map(|r| r.npcs.clone()).unwrap_or_default()
}

pub fn get_all_quests() -> Vec<QuestDef> {
    let mut all = builtin_quests();
    if let Ok(r) = registry_lock().read() {
        all.extend(r.quests.clone());
    }
    all
}

pub fn toggle_mod(mod_id: &str, enabled: bool) -> Result<Vec<ModSummary>, String> {
    let dir = mods_dir();
    let entries = fs::read_dir(&dir).map_err(|e| e.to_string())?;
    for entry in entries.filter_map(Result::ok) {
        let manifest_path = entry.path().join("mod.json");
        if !manifest_path.exists() {
            continue;
        }
        if let Ok(text) = fs::read_to_string(&manifest_path) {
            if let Ok(mut m) = serde_json::from_str::<ModManifest>(&text) {
                if m.mod_id == mod_id {
                    m.enabled = enabled;
                    let updated = serde_json::to_string_pretty(&m).map_err(|e| e.to_string())?;
                    fs::write(&manifest_path, updated).map_err(|e| e.to_string())?;
                    return Ok(reload_all());
                }
            }
        }
    }
    Err(format!("Mod '{}' tidak ditemukan.", mod_id))
}

/// Generates a complete, ready-to-play Minecraft-style Template Add-On in `mods/pinenova_template_addon/`
/// so users can duplicate, edit JSON, and immediately see their custom items, recipes,
/// buildings (with custom spawn_chance %), NPCs, and quests in-game!
pub fn export_template_addon() -> Result<String, String> {
    let addon_dir = mods_dir().join("pinenova_template_addon");
    fs::create_dir_all(addon_dir.join("assets")).map_err(|e| e.to_string())?;

    let manifest = ModManifest {
        mod_id: "pinenova_template_addon".into(),
        name: "Kedai Roti Desa (Template Add-On)".into(),
        version: "1.0.0".into(),
        author: "Pinenova Creator".into(),
        description: "Template resmi ala Minecraft Add-On! Menambah Kue Apel, resep craft, bangunan Kedai Roti (spawn 65%), NPC Chef Clara, dan Misi baru.".into(),
        enabled: true,
    };

    let items = vec![
        ItemDef {
            item_id: "apple_pie".into(),
            name: "Kue Apel Hangat".into(),
            category: "food".into(),
            description: "Kue apel spesial dari Mod! Pulihkan +70 Lapar & +40 Nyawa.".into(),
            max_stack: 99,
            hunger_restore: 70.0,
            health_restore: 40.0,
        },
        ItemDef {
            item_id: "herbal_tea".into(),
            name: "Teh Bunga Herbal".into(),
            category: "food".into(),
            description: "Minuman hangat dari Bunga Liar (+30 Lapar & +35 Nyawa).".into(),
            max_stack: 99,
            hunger_restore: 30.0,
            health_restore: 35.0,
        },
    ];

    let recipes = vec![
        CraftRecipe {
            recipe_id: "mod_craft_apple_pie".into(),
            output_id: "apple_pie".into(),
            output_name: "Kue Apel Hangat".into(),
            output_qty: 1,
            description: "Resep Add-On: 2 Apel + 1 Benih Gandum -> Kue Apel (+70 Lapar, +40 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "apple".into(), name: "Apel Hutan".into(), quantity: 2 },
                Ingredient { item_id: "wheat_seed".into(), name: "Benih Gandum".into(), quantity: 1 },
            ],
        },
        CraftRecipe {
            recipe_id: "mod_craft_herbal_tea".into(),
            output_id: "herbal_tea".into(),
            output_name: "Teh Bunga Herbal".into(),
            output_qty: 1,
            description: "Resep Add-On: 2 Bunga Liar + 1 Beri -> Teh Herbal (+30 Lapar, +35 Nyawa).".into(),
            ingredients: vec![
                Ingredient { item_id: "flower".into(), name: "Bunga Liar".into(), quantity: 2 },
                Ingredient { item_id: "berry".into(), name: "Beri Segar".into(), quantity: 1 },
            ],
        },
    ];

    let structures = vec![
        ModStructureDef {
            structure_id: "mod_village_bakery".into(),
            name: "Kedai Roti Clara".into(),
            biome: "any".into(),
            spawn_chance: 0.65,
            layout: vec![
                "#######".into(),
                "#.....#".into(),
                "#.....#".into(),
                "#.....#".into(),
                "###D###".into(),
                "   R   ".into(),
            ],
        },
    ];

    let npcs = vec![
        ModNpcDef {
            npc_id: "mod_npc_clara".into(),
            name: "Clara Manis".into(),
            family_name: "Manis".into(),
            gender: "Perempuan".into(),
            age_years: 24,
            attachment_style: "Aman".into(),
            love_language: "Kata-Kata Afirmasi".into(),
            job: "Pembuat Roti (Mod)".into(),
            work_activity: "Memanggang kue apel di Kedai Roti".into(),
            trait_name: "Penyayang".into(),
            favorite_gift: "apple".into(),
            favorite_gift_name: "Apel Hutan".into(),
            sprite_key: "npc_maya".into(),
            dialogue: vec![
                "Halo! Aku Clara dari Template Add-On! Kamu bisa edit aku di mods/pinenova_template_addon/npcs.json!".into(),
                "Kalau kamu punya Apel Hutan, ayo buat Kue Apel Hangat di meja crafting!".into(),
                "Kamu bisa bikin ratusan NPC, bangunan, dan misi sendiri seperti Lego di folder mods/!".into(),
            ],
        },
    ];

    let quests = vec![
        QuestDef {
            quest_id: "mod_quest_bakery_wood".into(),
            title: "Oven Kedai Roti Clara".into(),
            description: "Kumpulkan 4 Kayu untuk oven roti Clara dan dapatkan hadiah 2 Kue Apel Hangat!".into(),
            target_item: "wood".into(),
            target_item_name: "Kayu".into(),
            target_qty: 4,
            reward_item: "apple_pie".into(),
            reward_item_name: "Kue Apel Hangat".into(),
            reward_qty: 2,
            source_mod: "Kedai Roti Desa (Template Add-On)".into(),
        },
    ];

    let how_to = r#"=== PANDUAN MEMBUAT MOD / ADD-ON PINENOVA (SEPERTI LEGO!) ===

1. Duplikasi folder ini di dalam folder `mods/` (misal: `mods/kerajaan_ku/`).
2. Edit `mod.json` -> ganti `mod_id`, `name`, `author`, `description`.
3. Tambahkan konten sesuka hati di file JSON (semua file opsional!):
   - `items.json`      -> Tambah item, makanan, atau bahan baru.
   - `recipes.json`    -> Tambah resep crafting baru (otomatis masuk Meja Crafting!).
   - `structures.json` -> Tambah bangunan/struktur baru dengan `spawn_chance` (0.0 - 1.0, contoh 0.35 = 35% per region 32x32) dan `layout` ASCII:
       '#' = Dinding, '.' = Lantai, 'D' = Pintu, 'R' = Jalan, 'G' = Tanah Kebun, ' ' = Biarkan terrain asli.
   - `npcs.json`       -> Tambah NPC baru lengkap dengan pekerjaan, jadwal, hadiah favorit, dialog (otomatis bisa dipacari, dinikahi, & punya anak!).
   - `quests.json`     -> Tambah misi baru lengkap dengan target item & hadiah!
4. Buka menu `Mods` di Main Menu -> klik `Reload Mods` (atau aktif/nonaktifkan mod dengan 1 klik)!
"#;

    fs::write(addon_dir.join("mod.json"), serde_json::to_string_pretty(&manifest).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("items.json"), serde_json::to_string_pretty(&items).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("recipes.json"), serde_json::to_string_pretty(&recipes).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("structures.json"), serde_json::to_string_pretty(&structures).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("npcs.json"), serde_json::to_string_pretty(&npcs).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("quests.json"), serde_json::to_string_pretty(&quests).unwrap()).map_err(|e| e.to_string())?;
    fs::write(addon_dir.join("HOW_TO_MOD.txt"), how_to).map_err(|e| e.to_string())?;

    reload_all();
    Ok(addon_dir.to_string_lossy().to_string())
}
