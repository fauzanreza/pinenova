pub mod dialogue;
pub mod ecology;

use std::collections::HashSet;
use rand::Rng;
use serde::{Deserialize, Serialize};
use crate::game::world::infinite::{self, WORLD_BORDER};

const MAX_VILLAGERS: usize = 36;

const FEMALE_NAMES: &[&str] = &[
    "Sari", "Nadia", "Laras", "Wulan", "Kira", "Mila", "Hana", "Cinta", "Dewi", "Citra", "Nala", "Maya", "Clara",
];

const MALE_NAMES: &[&str] = &[
    "Raka", "Dika", "Bima", "Fajar", "Taro", "Arka", "Gala", "Reno", "Yoga", "Awan", "Bayu", "Saka", "Bram", "Oren",
];

const FIRST_NAMES: &[&str] = &[
    "Raka", "Sari", "Dika", "Nadia", "Bima", "Laras", "Fajar", "Wulan",
    "Taro", "Kira", "Arka", "Mila", "Gala", "Hana", "Reno", "Cinta",
    "Yoga", "Dewi", "Awan", "Senja", "Bayu", "Citra", "Nala", "Saka",
];

const FAMILY_NAMES: &[&str] = &[
    "Putra", "Wijaya", "Santoso", "Pratama", "Lestari", "Kusuma",
    "Nugroho", "Surya", "Rimba", "Pines", "Bumi", "Angkasa",
];

const TRAITS: &[&str] = &[
    "Ramah", "Ceria", "Pekerja Keras", "Pemalu", "Bijaksana", "Penyayang", "Petualang",
];

const FAV_GIFTS: &[(&str, &str)] = &[
    ("flower", "Bunga Liar"),
    ("berry", "Beri Segar"),
    ("apple", "Apel Hutan"),
    ("berry_jam", "Selai Beri"),
    ("bread", "Roti Hangat"),
    ("iron_ore", "Biji Besi"),
];

const VILLAGER_SPRITES: &[&str] = &["npc_maya", "npc_bram", "npc_oren"];

const JOBS: &[(&str, &str)] = &[
    ("Petani", "Merawat ladang gandum desa"),
    ("Penebang Kayu", "Mengumpulkan kayu di tepi hutan"),
    ("Pandai Besi", "Menempa alat di bengkel"),
    ("Penjual Bunga", "Merawat bunga liar di desa"),
    ("Kepala Desa", "Mengawasi keamanan alun-alun"),
];

fn default_job() -> String {
    "Warga Desa".to_string()
}

fn default_activity() -> String {
    "Jalan-jalan di desa".to_string()
}

fn default_pillar() -> f32 {
    58.0
}

fn default_love_language() -> String {
    "Sentuhan Fisik".to_string()
}

fn default_mood_state() -> String {
    "Nyaman".to_string()
}

fn default_gender() -> String {
    "Perempuan".to_string()
}

fn default_attachment() -> String {
    "Aman".to_string()
}

fn default_age_years() -> i32 {
    24
}

fn infer_gender(name: &str, sprite_key: &str) -> String {
    let first = name.split_whitespace().next().unwrap_or(name);
    if FEMALE_NAMES.iter().any(|&f| f.eq_ignore_ascii_case(first)) {
        return "Perempuan".to_string();
    }
    if MALE_NAMES.iter().any(|&m| m.eq_ignore_ascii_case(first)) {
        return "Laki-laki".to_string();
    }
    if sprite_key.contains("maya") || sprite_key.contains("florist") {
        "Perempuan".to_string()
    } else {
        "Laki-laki".to_string()
    }
}

/// Psychologically coherent auto-assignment of Bowlby Attachment Style & Gary Chapman Love Language
/// based on entity hash + trait + gender (O(1), zero overhead!).
fn infer_psychology_profile(entity_id: &str, trait_name: &str, gender: &str) -> (String, String) {
    let h = entity_id.bytes().fold(17usize, |acc, b| acc.wrapping_mul(31).wrapping_add(b as usize));
    let attachment = match trait_name {
        "Pemalu" | "Penyayang" => if h % 3 == 0 { "Aman" } else { "Cemas" },
        "Pekerja Keras" | "Petualang" => if h % 3 == 0 { "Aman" } else { "Menghindar" },
        "Bijaksana" | "Ramah" => "Aman",
        _ => match h % 3 {
            0 => "Aman",
            1 => "Cemas",
            _ => "Menghindar",
        },
    };
    let love_lang = match (gender, h % 5) {
        ("Perempuan", 0) => "Kata-Kata Afirmasi",
        ("Perempuan", 1) => "Waktu Berkualitas",
        ("Perempuan", 2) => "Sentuhan Fisik",
        ("Perempuan", 3) => "Menerima Hadiah",
        ("Perempuan", _) => "Tindakan Melayani",
        (_, 0) => "Sentuhan Fisik",
        (_, 1) => "Waktu Berkualitas",
        (_, 2) => "Tindakan Melayani",
        (_, 3) => "Kata-Kata Afirmasi",
        _ => "Menerima Hadiah",
    };
    (attachment.to_string(), love_lang.to_string())
}

const LOVE_LANGUAGES: &[&str] = &[
    "Sentuhan Fisik",
    "Kata-Kata Afirmasi",
    "Waktu Berkualitas",
    "Menerima Hadiah",
    "Tindakan Melayani",
];

/// NPC schedule entry.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ScheduleEntry {
    pub hour: f32,
    pub action: String,
    pub target_x: i32,
    pub target_y: i32,
}

/// NPC & Animal data structure with full Stardew-style relationship,
/// marriage, and generative family/children support.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct NpcData {
    pub entity_id: String,
    pub name: String,
    pub family_name: String,
    pub trait_name: String,
    pub favorite_gift: String,
    pub favorite_gift_name: String,
    pub age_stage: String, // "adult" | "child"
    pub is_animal: bool,
    pub definition_id: String,
    pub sprite_key: String,
    pub dialogue: Vec<String>,
    pub x: i32,
    pub y: i32,
    pub home_x: i32,
    pub home_y: i32,
    pub target_x: i32,
    pub target_y: i32,
    pub direction: String,
    pub state: String,
    pub schedule: Vec<ScheduleEntry>,
    pub current_schedule_idx: usize,
    // Social & Family fields
    pub relationship_points: i32,   // 0..1000 (100 pts = 1 heart, max 10 hearts)
    pub relationship_status: String, // "Kenalan" | "Teman" | "Sahabat" | "Pacar" | "Pasangan" | "Anak" | "Menikah"
    pub spouse_id: Option<String>,   // "player" or another npc entity_id
    pub spouse_name: Option<String>,
    pub parent_a: Option<String>,
    pub parent_b: Option<String>,
    pub children_count: i32,
    pub age_days: i32,
    pub days_married: i32,
    // Job & live schedule status
    #[serde(default = "default_job")]
    pub job: String,
    #[serde(default = "default_activity")]
    pub current_activity: String,
    // Expressive AI reactivity fields (emotes & spontaneous player-aware speech)
    #[serde(default)]
    pub mood_emote: String,
    #[serde(default)]
    pub speech_bubble: Option<String>,
    #[serde(default)]
    pub speech_seq: u32,
    /// True when holding hands / walking together with the player!
    #[serde(default)]
    pub following_player: bool,
    // --- Real-World Relationship Psychology Dynamics (Unlocked when Pacar / Pasangan!) ---
    /// Sternberg's 3 Pillars of Love (0.0..100.0)
    #[serde(default = "default_pillar")]
    pub intimacy: f32,
    #[serde(default = "default_pillar")]
    pub passion: f32,
    #[serde(default = "default_pillar")]
    pub commitment: f32,
    /// Gary Chapman's 5 Love Languages
    #[serde(default = "default_love_language")]
    pub love_language: String,
    /// Gender ("Perempuan" | "Laki-laki") for accurate psychological communication patterns
    #[serde(default = "default_gender")]
    pub gender: String,
    /// Explicit age in years (adults 19..65, children start at 5 -> grow to 18)
    #[serde(default = "default_age_years")]
    pub age_years: i32,
    /// Bowlby Attachment Style ("Aman" | "Cemas" | "Menghindar")
    #[serde(default = "default_attachment")]
    pub attachment_style: String,
    /// Gottman Emotional State: "Bahagia" | "Mesra" | "Nyaman" | "Kesepian" | "Merajuk"
    #[serde(default = "default_mood_state")]
    pub mood_state: String,
    /// Active Partner Mini-Quest / Desire
    #[serde(default)]
    pub partner_desire_kind: Option<String>,
    #[serde(default)]
    pub partner_desire_target: Option<String>,
    #[serde(default)]
    pub partner_desire_text: Option<String>,
    #[serde(default)]
    pub days_since_talked: i32,
    /// Consecutive days in relationship crisis (low intimacy/commitment). At >= 2 -> autonomous breakup/divorce!
    #[serde(default)]
    pub crisis_days: i32,
    /// Active jealousy / betrayal distress (0.0..100.0) triggered if player flirts/romances others without consent!
    #[serde(default)]
    pub jealousy_level: f32,
    /// True when this partner has consciously & consensually agreed to polygamy / open marriage!
    #[serde(default)]
    pub polygamy_consent: bool,
    /// Cooldown in days before player can bring up the polygamy discussion again after a refusal.
    #[serde(default)]
    pub polygamy_cooldown_days: i32,
    /// Lightweight 1-slot Event Memory so NPCs remember recent meaningful moments with the player!
    #[serde(default)]
    pub last_memory: String,
    /// Tracks which day this partner already performed a proactive morning gift/greeting.
    #[serde(default)]
    pub proactive_done_day: i32,
    /// True when the NPC has walked home and entered their house for the night!
    #[serde(default)]
    pub is_indoors: bool,
    /// Name of the house this NPC owns / lives in (matches house entity state)
    #[serde(default)]
    pub home_name: String,
    /// Realistic Pregnancy Cycle: "" | "early_signs" | "trimester_1" | "trimester_2" | "trimester_3" | "labor"
    #[serde(default)]
    pub pregnancy_stage: String,
    /// Days pregnant (1 in-game day = 1 month; reaches labor at Day 9!)
    #[serde(default)]
    pub pregnancy_days: i32,
    /// True when a newborn baby (`age_stage == "baby"`) is resting in the home crib (vs carried in player's arms!)
    #[serde(default)]
    pub in_crib: bool,
    // --- O(1) Smart Wildlife, Hunting, Livestock & Breeding Ecosystem ---
    #[serde(default)]
    pub animal_hp: f32,
    #[serde(default)]
    pub animal_max_hp: f32,
    #[serde(default)]
    pub in_love_timer: f32,
    #[serde(default)]
    pub breed_cooldown: f32,
    #[serde(default)]
    pub flee_timer: f32,
    #[serde(default)]
    pub produce_ready: bool,
    #[serde(default)]
    pub is_tamed: bool,
    #[serde(default)]
    pub is_baby_animal: bool,
    /// Live biological/ecological state: "" | "graze" | "drink" | "sleep" | "shelter" | "alert" | "fear_fire" | "hunt" | "guide"
    #[serde(default)]
    pub eco_state: String,
    #[serde(skip)]
    pub produce_timer: f32,
    #[serde(skip)]
    pub greet_cooldown: f32,
    #[serde(skip)]
    pub emote_timer: f32,
    #[serde(skip)]
    pub move_timer: f32,
    #[serde(skip)]
    pub pause_timer: f32,
    #[serde(skip)]
    pub attentive_timer: f32,
    #[serde(skip)]
    pub attentive_cooldown: f32,
    #[serde(skip)]
    pub dialogue_idx: usize,
}

impl NpcData {
    pub fn new_villager(
        entity_id: &str,
        name: &str,
        family_name: &str,
        trait_name: &str,
        favorite_gift: &str,
        favorite_gift_name: &str,
        sprite_key: &str,
        home_x: i32,
        home_y: i32,
        dialogue: Vec<String>,
    ) -> Self {
        Self::new_villager_with_job(
            entity_id,
            name,
            family_name,
            trait_name,
            "Warga Desa",
            "Bekerja di desa",
            favorite_gift,
            favorite_gift_name,
            sprite_key,
            home_x,
            home_y,
            home_x + 3,
            home_y + 2,
            home_x,
            home_y + 3,
            dialogue,
        )
    }

    #[allow(clippy::too_many_arguments)]
    pub fn new_villager_with_job(
        entity_id: &str,
        name: &str,
        family_name: &str,
        trait_name: &str,
        job: &str,
        work_activity: &str,
        favorite_gift: &str,
        favorite_gift_name: &str,
        sprite_key: &str,
        home_x: i32,
        home_y: i32,
        work_x: i32,
        work_y: i32,
        plaza_x: i32,
        plaza_y: i32,
        dialogue: Vec<String>,
    ) -> Self {
        let gender = infer_gender(name, sprite_key);
        let (attachment_style, love_language) = infer_psychology_profile(entity_id, trait_name, &gender);
        Self {
            entity_id: entity_id.to_string(),
            name: name.to_string(),
            family_name: family_name.to_string(),
            trait_name: trait_name.to_string(),
            favorite_gift: favorite_gift.to_string(),
            favorite_gift_name: favorite_gift_name.to_string(),
            age_stage: "adult".to_string(),
            is_animal: false,
            definition_id: "character.npc.civilian.basic".to_string(),
            sprite_key: sprite_key.to_string(),
            dialogue,
            x: home_x,
            y: home_y,
            home_x,
            home_y,
            target_x: work_x,
            target_y: work_y,
            direction: "south".to_string(),
            state: "idle".to_string(),
            schedule: vec![
                ScheduleEntry { hour: 0.0, action: "Istirahat di rumah".to_string(), target_x: home_x, target_y: home_y },
                ScheduleEntry { hour: 7.0, action: "Jalan pagi di desa".to_string(), target_x: plaza_x, target_y: plaza_y },
                ScheduleEntry { hour: 8.5, action: work_activity.to_string(), target_x: work_x, target_y: work_y },
                ScheduleEntry { hour: 15.5, action: "Bersantai di alun-alun".to_string(), target_x: plaza_x, target_y: plaza_y },
                ScheduleEntry { hour: 19.5, action: "Pulang & istirahat".to_string(), target_x: home_x, target_y: home_y },
            ],
            current_schedule_idx: 0,
            relationship_points: 100,
            relationship_status: "Kenalan".to_string(),
            spouse_id: None,
            spouse_name: None,
            parent_a: None,
            parent_b: None,
            children_count: 0,
            age_days: 20,
            days_married: 0,
            job: job.to_string(),
            current_activity: work_activity.to_string(),
            mood_emote: String::new(),
            speech_bubble: None,
            speech_seq: 0,
            following_player: false,
            intimacy: 60.0,
            passion: 55.0,
            commitment: 60.0,
            love_language,
            gender,
            age_years: 24,
            attachment_style,
            mood_state: "Nyaman".to_string(),
            partner_desire_kind: None,
            partner_desire_target: None,
            partner_desire_text: None,
            days_since_talked: 0,
            crisis_days: 0,
            jealousy_level: 0.0,
            polygamy_consent: false,
            polygamy_cooldown_days: 0,
            last_memory: String::new(),
            proactive_done_day: 0,
            is_indoors: false,
            home_name: String::new(),
            pregnancy_stage: String::new(),
            pregnancy_days: 0,
            in_crib: false,
            animal_hp: 0.0,
            animal_max_hp: 0.0,
            in_love_timer: 0.0,
            breed_cooldown: 0.0,
            flee_timer: 0.0,
            produce_ready: false,
            is_tamed: false,
            is_baby_animal: false,
            eco_state: String::new(),
            produce_timer: 65.0,
            greet_cooldown: 2.0,
            emote_timer: 0.0,
            move_timer: 0.4,
            pause_timer: 1.0,
            attentive_timer: 0.0,
            attentive_cooldown: 0.0,
            dialogue_idx: 0,
        }
    }

    pub fn new_animal(
        entity_id: &str,
        name: &str,
        sprite_key: &str,
        home_x: i32,
        home_y: i32,
        dialogue: Vec<String>,
    ) -> Self {
        let mut a = Self::new_villager(
            entity_id,
            name,
            "",
            "Jinak",
            "berry",
            "Beri Segar",
            sprite_key,
            home_x,
            home_y,
            dialogue,
        );
        a.is_animal = true;
        a.definition_id = format!("character.animal.{}", sprite_key);
        a.relationship_status = "Hewan".to_string();
        let max_hp = Self::species_max_hp(sprite_key);
        a.animal_hp = max_hp;
        a.animal_max_hp = max_hp;
        a.produce_ready = matches!(Self::species_from_key(sprite_key), "cow" | "sheep" | "chicken");
        a.produce_timer = 75.0;
        let (feed_id, feed_name) = Self::species_favorite_feed(sprite_key);
        a.favorite_gift = feed_id.to_string();
        a.favorite_gift_name = feed_name.to_string();
        a
    }

    pub fn species_from_key(key: &str) -> &'static str {
        if key.contains("cow") { "cow" }
        else if key.contains("sheep") { "sheep" }
        else if key.contains("chicken") { "chicken" }
        else if key.contains("rabbit") { "rabbit" }
        else if key.contains("horse") { "horse" }
        else if key.contains("cat") { "cat" }
        else if key.contains("dog") { "dog" }
        else if key.contains("bird") { "bird" }
        else if key.contains("duck") { "duck" }
        else if key.contains("deer") { "deer" }
        else if key.contains("fox") { "fox" }
        else if key.contains("goat") { "goat" }
        else if key.contains("wolf") { "wolf" }
        else if key.contains("wisp") { "wisp" }
        else if key.contains("owl") { "owl" }
        else if key.contains("slime") { "slime" }
        else { "chicken" }
    }

    pub fn species_max_hp(key: &str) -> f32 {
        match Self::species_from_key(key) {
            "cow" => 45.0,
            "horse" => 50.0,
            "deer" => 38.0,
            "wolf" => 42.0,
            "dog" => 35.0,
            "goat" => 32.0,
            "sheep" => 30.0,
            "slime" => 30.0,
            "fox" => 26.0,
            "wisp" => 25.0,
            "cat" => 24.0,
            "owl" | "duck" => 22.0,
            "chicken" | "rabbit" | "bird" => 20.0,
            _ => 25.0,
        }
    }

    pub fn species_favorite_feed(key: &str) -> (&'static str, &'static str) {
        match Self::species_from_key(key) {
            "cow" | "sheep" | "goat" => ("wheat", "Gandum Panen"),
            "chicken" | "duck" | "bird" => ("wheat_seed", "Benih Gandum"),
            "horse" | "deer" => ("apple", "Apel Hutan"),
            "rabbit" | "fox" => ("berry", "Beri Segar"),
            "cat" => ("milk", "Susu Sapi Segar"),
            "dog" => ("bread", "Roti Hangat"),
            _ => ("wheat", "Gandum Panen"),
        }
    }

    pub fn animal_species(&self) -> &'static str {
        Self::species_from_key(&self.sprite_key)
    }

    pub fn ensure_animal_hp(&mut self) {
        if self.is_animal && self.animal_max_hp <= 0.0 {
            let max_hp = Self::species_max_hp(&self.sprite_key);
            self.animal_max_hp = max_hp;
            self.animal_hp = max_hp;
        }
    }

    /// Spawns a cute baby animal (scale 0.68x in frontend, grows into adult in 2 days!).
    pub fn spawn_baby_animal(species: &str, x: i32, y: i32, seq: usize) -> Self {
        let (name, sprite, sound) = match species {
            "cow" => ("Anak Sapi", "animal_cow", "Mooo kecil! 🐮💕"),
            "sheep" => ("Anak Domba", "animal_sheep", "Mbeee kecil! 🐑💕"),
            "goat" => ("Anak Kambing", "animal_goat", "Mbekk kecil! 🐐💕"),
            "chicken" => ("Anak Ayam", "animal_chicken", "Ciap ciap! 🐤💕"),
            "duck" => ("Anak Bebek", "animal_duck", "Kwek kecil! 🦆💕"),
            "bird" => ("Anak Burung", "animal_bird", "Cuit cuit! 🐦💕"),
            "cat" => ("Anak Kucing", "animal_cat", "Meow kecil~ 🐱💕"),
            "dog" => ("Anak Anjing", "animal_dog", "Guk kecil~ 🐶💕"),
            "deer" => ("Anak Rusa", "animal_deer", "*tatapan polos lembut* 🦌💕"),
            "fox" => ("Anak Rubah", "animal_fox", "Yip yip~ 🦊💕"),
            "horse" => ("Anak Kuda", "animal_horse", "Hiii kecil! 🐴💕"),
            _ => ("Anak Kelinci", "animal_rabbit", "Cit cit! 🐰💕"),
        };
        let mut baby = Self::new_animal(
            &format!("animal_baby_{}_{}", species, seq),
            name,
            sprite,
            x,
            y,
            vec![sound.to_string(), "Senang bermain di padang rumput! ♥".to_string()],
        );
        baby.is_baby_animal = true;
        baby.is_tamed = true;
        baby.produce_ready = false;
        baby.age_days = 0;
        baby.animal_max_hp = (baby.animal_max_hp * 0.65).max(12.0);
        baby.animal_hp = baby.animal_max_hp;
        baby.trigger_reaction("heart", sound, 4.0);
        baby
    }

    /// Creates a generatively named child NPC from two parents (Player+NPC or NPC+NPC).
    pub fn spawn_child(
        child_num: usize,
        family_name: &str,
        parent_a_name: &str,
        parent_b_name: &str,
        is_player_child: bool,
        x: i32,
        y: i32,
    ) -> Self {
        let mut rng = rand::thread_rng();
        let is_female = rng.gen_bool(0.5);
        let gender = if is_female { "Perempuan" } else { "Laki-laki" };
        let first = if is_female {
            FEMALE_NAMES[rng.gen_range(0..FEMALE_NAMES.len())]
        } else {
            MALE_NAMES[rng.gen_range(0..MALE_NAMES.len())]
        };
        let trait_name = TRAITS[rng.gen_range(0..TRAITS.len())];
        let (fav_id, fav_name) = FAV_GIFTS[rng.gen_range(0..FAV_GIFTS.len())];
        let female_pool = ["npc_nala", "skin_florist", "npc_sinta", "npc_maya"];
        let male_pool = ["npc_bima", "npc_bram", "skin_adventurer", "skin_blacksmith"];
        let sprite = if is_female {
            female_pool[rng.gen_range(0..female_pool.len())]
        } else {
            male_pool[rng.gen_range(0..male_pool.len())]
        };
        let full_name = format!("{} {}", first, family_name);

        let lines = if is_player_child {
            vec![
                "Halo! Aku suka banget main di padang rumput sama kupu-kupu!".to_string(),
                "Nanti ajarin aku menanam gandum ya!".to_string(),
                "Aku sayang keluarga kita di Pinenova! ♥".to_string(),
            ]
        } else {
            vec![
                format!("Halo! Aku {}! Orang tuaku {} dan {}.", first, parent_a_name, parent_b_name),
                "Aku lagi main petak umpet di dekat pohon besar!".to_string(),
                "Kupu-kupunya lucu banget hari ini!".to_string(),
            ]
        };

        let mut child = Self::new_villager(
            &format!("npc_child_{}_{}", child_num, rng.gen_range(100..999)),
            &full_name,
            family_name,
            trait_name,
            fav_id,
            fav_name,
            sprite,
            x,
            y,
            lines,
        );
        child.age_stage = "child".to_string();
        child.age_days = 0;
        child.age_years = 5;
        child.gender = gender.to_string();
        child.parent_a = Some(parent_a_name.to_string());
        child.parent_b = Some(parent_b_name.to_string());
        child.relationship_points = if is_player_child { 600 } else { 200 };
        child.relationship_status = if is_player_child { "Anak".to_string() } else { "Kenalan".to_string() };
        child
    }

    /// Spawns a newborn baby (`age_stage = "baby"`, resting inside the home crib!)
    /// Delivered at the Clinic after a full 9-day (9-month) pregnancy cycle!
    pub fn spawn_newborn_baby(
        child_num: usize,
        family_name: &str,
        parent_a_name: &str,
        parent_b_name: &str,
        home_x: i32,
        home_y: i32,
        home_name: &str,
    ) -> Self {
        let mut baby = Self::spawn_child(child_num, family_name, parent_a_name, parent_b_name, true, home_x, home_y);
        baby.age_stage = "baby".to_string();
        baby.age_days = 0;
        baby.age_years = 0;
        baby.in_crib = true;
        baby.is_indoors = true;
        baby.home_x = home_x;
        baby.home_y = home_y;
        baby.home_name = home_name.to_string();
        baby.job = "Bayi Baru Lahir".to_string();
        baby.current_activity = format!("Tidur pulas di boks bayi ({})", home_name);
        baby.dialogue = vec![
            "Goo-goo~ gaa-gaa~ ♥".to_string(),
            "*Bayi tersenyum manis melihatmu!* 👶✨".to_string(),
        ];
        baby
    }

    /// Applies explicit lightweight JSON/profile metadata directly in O(1) (no guessing!).
    pub fn with_metadata(
        mut self,
        gender: &str,
        age_years: i32,
        attachment_style: Option<&str>,
        love_language: Option<&str>,
    ) -> Self {
        if !gender.is_empty() {
            self.gender = gender.to_string();
        }
        if age_years > 0 {
            self.age_years = age_years;
        }
        let (auto_att, auto_ll) = infer_psychology_profile(&self.entity_id, &self.trait_name, &self.gender);
        self.attachment_style = attachment_style
            .filter(|s| !s.is_empty())
            .map(|s| s.to_string())
            .unwrap_or(auto_att);
        self.love_language = love_language
            .filter(|s| !s.is_empty())
            .map(|s| s.to_string())
            .unwrap_or(auto_ll);
        self
    }

    pub fn hearts(&self) -> i32 {
        (self.relationship_points / 100).clamp(0, 10)
    }

    pub fn is_romantic_partner(&self) -> bool {
        self.relationship_status == "Pacar" || self.relationship_status == "Pasangan"
    }

    /// Updates Gottman Emotional State based on Sternberg's 3 Pillars (Intimacy, Passion, Commitment).
    pub fn recompute_mood(&mut self) {
        if !self.is_romantic_partner() {
            self.mood_state = "Nyaman".to_string();
            return;
        }
        if self.jealousy_level >= 35.0 {
            self.mood_state = "Cemburu".to_string();
        } else if self.intimacy < 30.0 || self.commitment < 30.0 {
            self.mood_state = "Merajuk".to_string();
        } else if self.intimacy < 50.0 || self.days_since_talked >= 2 {
            self.mood_state = "Kesepian".to_string();
        } else if self.passion >= 78.0 && self.intimacy >= 65.0 {
            self.mood_state = "Mesra".to_string();
        } else if self.intimacy >= 72.0 && self.commitment >= 70.0 {
            self.mood_state = "Bahagia".to_string();
        } else {
            self.mood_state = "Nyaman".to_string();
        }
    }

    /// Applies real-world psychological deltas with automatic:
    /// 1) 1.7x Gary Chapman Love Language multiplier
    /// 2) Bowlby Attachment Style sensitivity (Anxious craves reassurance; Avoidant values steady trust)
    /// 3) Gender-informed emotional nuance (Validation & Safety vs. Appreciation & Shared Action)
    pub fn apply_psychology(&mut self, d_int: f32, d_pas: f32, d_com: f32, action_category: &str) -> bool {
        if !self.is_romantic_partner() {
            return false;
        }
        let matched = match self.love_language.as_str() {
            "Sentuhan Fisik" => action_category == "touch",
            "Kata-Kata Afirmasi" => action_category == "words",
            "Waktu Berkualitas" => action_category == "time",
            "Menerima Hadiah" => action_category == "gift",
            "Tindakan Melayani" => action_category == "service",
            _ => false,
        };
        let ll_mult = if matched { 1.7 } else { 1.0 };

        // Attachment style resonance
        let attach_int = match self.attachment_style.as_str() {
            "Cemas" if action_category == "words" || action_category == "touch" => 1.25,
            "Menghindar" if action_category == "time" || action_category == "service" => 1.2,
            _ => 1.0,
        };
        let attach_com = match self.attachment_style.as_str() {
            "Menghindar" if action_category == "time" || action_category == "service" => 1.25,
            "Aman" => 1.1,
            _ => 1.0,
        };

        // Gender-informed emotional responsiveness (Emotional Validation vs. Respect & Shared Action)
        let gender_int = if self.gender == "Perempuan" && (action_category == "words" || action_category == "touch") {
            1.15
        } else {
            1.0
        };
        let gender_com = if self.gender == "Laki-laki" && (action_category == "time" || action_category == "service") {
            1.15
        } else {
            1.0
        };

        self.intimacy = (self.intimacy + d_int * ll_mult * attach_int * gender_int).clamp(0.0, 100.0);
        self.passion = (self.passion + d_pas * ll_mult).clamp(0.0, 100.0);
        self.commitment = (self.commitment + d_com * ll_mult * attach_com * gender_com).clamp(0.0, 100.0);
        if d_int > 0.0 || d_com > 0.0 {
            self.jealousy_level = (self.jealousy_level - if matched { 18.0 } else { 11.0 }).max(0.0);
        }
        self.days_since_talked = 0;
        if self.intimacy >= 40.0 && self.commitment >= 40.0 {
            self.crisis_days = 0;
        }
        self.recompute_mood();
        matched
    }

    /// Calculates realistic psychological probability (0.0..0.82) that this partner will consensually
    /// agree to polygamy / open marriage based on Attachment Style, Trait, Sternberg Pillars, & Jealousy.
    pub fn polygamy_acceptance_chance(&self) -> f32 {
        if self.polygamy_consent {
            return 1.0;
        }
        let mut p: f32 = match self.attachment_style.as_str() {
            "Aman" => 0.36,       // Secure attachment handles openness with highest emotional safety
            "Menghindar" => 0.20, // Avoidant values autonomy, moderate openness
            _ => 0.07,            // Anxious fears replacement — very hard without near-perfect trust
        };
        p += match self.trait_name.as_str() {
            "Bijaksana" | "Petualang" => 0.18,
            "Ramah" | "Ceria" => 0.10,
            "Penyayang" | "Pekerja Keras" => 0.04,
            "Pemalu" => -0.05,
            _ => 0.0,
        };
        let avg_pillars = (self.intimacy + self.passion + self.commitment) / 3.0;
        if avg_pillars >= 88.0 {
            p += 0.16;
        } else if avg_pillars >= 80.0 {
            p += 0.08;
        }
        if self.days_married >= 5 && self.crisis_days == 0 {
            p += 0.10;
        }
        // Any active jealousy sharply reduces trust for this conversation
        p -= (self.jealousy_level / 100.0) * 0.45;
        p.clamp(0.05, 0.82)
    }

    /// Generates a fresh, emotionally meaningful Partner Desire / Mini-Quest!
    /// During pregnancy, automatically generates real-world prenatal support quests & education for the husband!
    pub fn roll_partner_desire(&mut self) {
        if !self.is_romantic_partner() {
            return;
        }
        if !self.pregnancy_stage.is_empty() {
            let (kind, target, text) = match self.pregnancy_stage.as_str() {
                "early_signs" => (
                    "clinic_check",
                    "clinic",
                    "Aku agak mual & pusing pagi ini... temani aku periksa ke Klinik ya sayang? 🩺".to_string(),
                ),
                "trimester_1" => {
                    let mut rng = rand::thread_rng();
                    if rng.gen_bool(0.5) {
                        ("item", "apple", "🤰 Trimester 1 (Mual Pagi): Lagi ngidam buah segar! Bawakan 1x Apel Hutan ya sayang 🍎".to_string())
                    } else {
                        ("hug", "hug", "🤰 Trimester 1 (Hormon Sensitif): Aku agak lemas & cemas... peluk aku dong [H] 🤗".to_string())
                    }
                }
                "trimester_2" => {
                    let mut rng = rand::thread_rng();
                    if rng.gen_bool(0.5) {
                        ("item", "bread", "🤰 Trimester 2 (Ngidam): Lagi ingin banget makan 1x Roti Hangat! 🍞".to_string())
                    } else {
                        ("follow", "follow", "🤰 Trimester 2 (Jalan Santai): Ajak aku jalan santai bergandengan [G] biar sehat ya sayang! 🤝".to_string())
                    }
                }
                "trimester_3" => (
                    "hug",
                    "hug",
                    "🤰 Trimester 3 (Menjelang Lahiran): Pinggangku pegal & agak gugup... peluk & tenangkan aku ya sayang [H] ♥".to_string(),
                ),
                "labor" => (
                    "clinic_labor",
                    "clinic",
                    "🏥 KONTRAKSI! Sudah waktunya melahirkan! Segera ke Klinik untuk proses persalinan!! 👶".to_string(),
                ),
                _ => ("hug", "hug", "Peluk aku ya sayang [H] 🤗".to_string()),
            };
            self.partner_desire_kind = Some(kind.to_string());
            self.partner_desire_target = Some(target.to_string());
            self.partner_desire_text = Some(text);
            return;
        }
        let mut rng = rand::thread_rng();
        let is_married = self.relationship_status == "Pasangan";
        let roll = rng.gen_range(0..if is_married { 7 } else { 5 });

        let (kind, target, text) = match roll {
            0 => ("hug", "hug", "Aku lagi kangen banget... peluk aku dong [H]! 🤗".to_string()),
            1 => ("kiss", "kiss", "Boleh minta satu ciuman manis hari ini [K]? 💋".to_string()),
            2 => ("follow", "follow", "Ajak aku gandengan tangan jalan-jalan sebentar yuk [G]! 🤝".to_string()),
            3 => ("item", "flower", "Aku lagi pengen banget lihat Bunga Liar segar dari kamu 🌸 (1x Bunga Liar)".to_string()),
            4 => ("item", "berry", "Lagi ngidam Beri Segar nih sayang... bawain 2 Beri Segar dong! 🍓".to_string()),
            5 => ("dinner", "romantic_dinner", "Malam ini kita Kencan Malam Lilin [18+] berdua yuk! 🍷🕯️".to_string()),
            _ => ("woohoo", "woohoo", "Malam ini aku pengen waktu intim berdua saja sama kamu... 🔥 [18+]".to_string()),
        };

        self.partner_desire_kind = Some(kind.to_string());
        self.partner_desire_target = Some(target.to_string());
        self.partner_desire_text = Some(text);
    }

    /// Checks if performing `action_kind` fulfills the partner's active desire!
    pub fn check_fulfill_action_desire(&mut self, action_kind: &str) -> Option<String> {
        if !self.is_romantic_partner() {
            return None;
        }
        if self.partner_desire_kind.as_deref() == Some(action_kind) {
            self.partner_desire_kind = None;
            self.partner_desire_target = None;
            self.partner_desire_text = None;
            self.apply_psychology(22.0, 14.0, 20.0, "service");
            self.add_affinity(80);
            return Some("🎉 Keinginan pasangan terpenuhi! (+22 Keintiman, +20 Komitmen, +80 Poin Hati!)".to_string());
        }
        None
    }

    /// Adds relationship points and updates automatic friendship tiers.
    /// Note: "Keluarga" (e.g. Kakek Darma) stays "Keluarga" all the way up to 10/10 hearts!
    pub fn add_affinity(&mut self, delta: i32) {
        self.relationship_points = (self.relationship_points + delta).clamp(0, 1000);
        if self.is_animal
            || self.relationship_status == "Pacar"
            || self.relationship_status == "Pasangan"
            || self.relationship_status == "Anak"
            || self.relationship_status == "Keluarga"
            || self.relationship_status == "Menikah"
        {
            return;
        }
        let h = self.hearts();
        self.relationship_status = if h >= 5 {
            "Sahabat".to_string()
        } else if h >= 2 {
            "Teman".to_string()
        } else {
            "Kenalan".to_string()
        };
    }

    /// Returns relationship-aware dialogue for speech bubbles.
    pub fn next_dialogue(&mut self) -> String {
        self.next_dialogue_contextual(1, 10.0, "sunny")
    }

    /// Generates an O(1) combinatorial, context-aware, non-repetitive Indonesian dialogue line!
    pub fn next_dialogue_contextual(&mut self, day: u32, hour: f32, weather: &str) -> String {
        if self.is_animal {
            let line = self.dialogue.get(self.dialogue_idx % self.dialogue.len().max(1))
                .cloned()
                .unwrap_or_else(|| "♥".to_string());
            self.dialogue_idx = self.dialogue_idx.wrapping_add(1);
            return line;
        }
        let line = dialogue::generate_dialogue(self, day, hour, weather);
        self.dialogue_idx = self.dialogue_idx.wrapping_add(1);
        line
    }

    /// Turns this NPC to look directly at `(tx, ty)`.
    pub fn face_towards(&mut self, tx: i32, ty: i32) {
        let dx = tx - self.x;
        let dy = ty - self.y;
        if dx.abs() >= dy.abs() {
            if dx < 0 { self.direction = "west".to_string(); }
            else if dx > 0 { self.direction = "east".to_string(); }
        } else {
            if dy < 0 { self.direction = "north".to_string(); }
            else if dy > 0 { self.direction = "south".to_string(); }
        }
    }

    /// Triggers an immediate expressive emote + floating speech bubble reaction!
    pub fn trigger_reaction(&mut self, emote: &str, speech: impl Into<String>, duration: f32) {
        self.mood_emote = emote.to_string();
        self.speech_bubble = Some(speech.into());
        self.speech_seq = self.speech_seq.wrapping_add(1);
        self.emote_timer = duration;
        self.pause_timer = self.pause_timer.max(3.0);
    }

    /// Advance NPC AI step-by-step using O(1) infinite terrain sampling + Smart Player Awareness!
    /// Automatically sleeps NPCs farther than 96 tiles from the player for zero distant CPU cost.
    #[allow(clippy::too_many_arguments)]
    pub fn tick(
        &mut self,
        dt: f32,
        current_hour: f32,
        seed: u32,
        terrain_type: &str,
        structure_type: &str,
        world_w: i32,
        world_h: i32,
        player_pos: (i32, i32),
        held_item_id: Option<&str>,
        other_positions: &[(i32, i32)],
        blocked_tiles: &HashSet<(i32, i32)>,
    ) {
        if (self.x - player_pos.0).abs() > 96 || (self.y - player_pos.1).abs() > 96 {
            if !self.following_player {
                return;
            }
        }

        if self.greet_cooldown > 0.0 {
            self.greet_cooldown = (self.greet_cooldown - dt).max(0.0);
        }
        if self.emote_timer > 0.0 {
            self.emote_timer = (self.emote_timer - dt).max(0.0);
            if self.emote_timer <= 0.0 {
                self.mood_emote.clear();
            }
        }

        // HAND-HOLDING / COMPANION FOLLOW MODE: stay right beside the player anywhere in the Infinite World!
        let dist_to_player = (self.x - player_pos.0).abs() + (self.y - player_pos.1).abs();
        if self.following_player && !self.is_animal {
            // If separated by > 10 tiles (e.g. crossing a river), gently catch up right next to player
            if dist_to_player > 10 {
                let (cx, cy) = find_walkable_near(seed, terrain_type, player_pos.0 + 1, player_pos.1);
                self.x = cx;
                self.y = cy;
                self.face_towards(player_pos.0, player_pos.1);
                return;
            }
            if dist_to_player <= 1 {
                self.face_towards(player_pos.0, player_pos.1);
                self.state = "idle".to_string();
                return;
            }
            self.move_timer -= dt;
            if self.move_timer > 0.0 {
                return;
            }
            self.move_timer = 0.22; // brisk affectionate pace to keep up holding hands!
            let dx = player_pos.0 - self.x;
            let dy = player_pos.1 - self.y;
            let mut candidates: Vec<(i32, i32, &str)> = Vec::new();
            if dx.abs() >= dy.abs() {
                if dx > 0 { candidates.push((1, 0, "east")); }
                else if dx < 0 { candidates.push((-1, 0, "west")); }
                if dy > 0 { candidates.push((0, 1, "south")); }
                else if dy < 0 { candidates.push((0, -1, "north")); }
            } else {
                if dy > 0 { candidates.push((0, 1, "south")); }
                else if dy < 0 { candidates.push((0, -1, "north")); }
                if dx > 0 { candidates.push((1, 0, "east")); }
                else if dx < 0 { candidates.push((-1, 0, "west")); }
            }
            for (sx, sy, dir) in candidates {
                let nx = self.x + sx;
                let ny = self.y + sy;
                if (nx, ny) == player_pos || other_positions.contains(&(nx, ny)) || blocked_tiles.contains(&(nx, ny)) {
                    continue;
                }
                if infinite::is_within_world_bounds(nx, ny, world_w, world_h)
                    && infinite::sample_base_tile_for_mode(seed, terrain_type, structure_type, nx, ny).is_walkable()
                {
                    self.x = nx;
                    self.y = ny;
                    self.direction = dir.to_string();
                    self.state = "walking".to_string();
                    return;
                }
            }
            return;
        }

        if !self.is_animal && self.age_stage == "baby" {
            self.is_indoors = true;
            self.x = self.home_x;
            self.y = self.home_y;
            self.state = "idle".to_string();
            return;
        }

        let mut heading_home = false;
        if !self.is_animal && !self.following_player {
            let is_player_spouse = self.spouse_id.as_deref() == Some("player");
            // Natural staggered bedtime: Children 18:30, Elders 19:00, Spouses 18:30, Adults 19:30–19:55!
            let id_stagger = (self.entity_id.bytes().fold(0u32, |a, b| a.wrapping_add(b as u32)) % 5) as f32 * 0.08;
            let is_sleep_time = if self.age_stage == "child" {
                current_hour >= 18.5 || current_hour < 7.0
            } else if is_player_spouse {
                let is_shopkeeper = self.job.to_lowercase().contains("koperasi");
                if is_shopkeeper {
                    current_hour >= 18.5 || current_hour < 7.75
                } else {
                    current_hour >= 18.5 || current_hour < 8.5
                }
            } else if self.age_years >= 52 {
                current_hour >= 19.0 || current_hour < 6.5
            } else {
                current_hour >= (19.5 + id_stagger) || current_hour < 6.5
            };
            let wants_rain_shelter = self.eco_state == "shelter_home";
            if is_sleep_time || wants_rain_shelter {
                let door_x = self.home_x;
                let door_y = self.home_y + 1;
                let dist_door = (self.x - door_x).abs() + (self.y - door_y).abs();
                let dist_home = (self.x - self.home_x).abs() + (self.y - self.home_y).abs();
                if dist_door <= 1 || dist_home <= 2 {
                    self.direction = "north".to_string();
                    self.is_indoors = true;
                    self.x = self.home_x;
                    self.y = self.home_y;
                    self.state = "idle".to_string();
                    self.pause_timer = 0.0;
                    self.attentive_timer = 0.0;
                    self.current_activity = if wants_rain_shelter && !is_sleep_time {
                        format!("Berteduh dari hujan di dalam {}", self.home_name)
                    } else if is_player_spouse {
                        format!("Menunggumu di dalam {}", self.home_name)
                    } else {
                        format!("Istirahat di {}", self.home_name)
                    };
                    return;
                } else {
                    heading_home = true;
                    self.is_indoors = false;
                    self.target_x = door_x;
                    self.target_y = door_y;
                    self.pause_timer = 0.0;
                    self.attentive_timer = 0.0;
                    self.current_activity = if wants_rain_shelter && !is_sleep_time {
                        format!("Cepat-cepat pulang berteduh ke {}", self.home_name)
                    } else {
                        format!("Pulang ke {}", self.home_name)
                    };
                }
            } else if self.is_indoors {
                // Morning wakeup or rain cleared: step back out onto their front doorstep!
                self.is_indoors = false;
                self.x = self.home_x;
                self.y = self.home_y + 1;
                self.direction = "south".to_string();
                self.current_activity = format!("Keluar dari {}", self.home_name);
            }
        } else {
            self.is_indoors = false;
        }

        // Living Sky-Soaring Bird AI: Perch briefly on the ground (6-12s), then take off & fly high into the sky!
        let is_flying_bird = self.is_animal && self.animal_species() == "bird" && self.eco_state == "flying";
        if self.is_animal && self.animal_species() == "bird" {
            let mut rng = rand::thread_rng();
            if self.eco_state == "flying" {
                let d_target = (self.target_x - self.x).abs() + (self.target_y - self.y).abs();
                if d_target <= 1 || dist_to_player > 36 {
                    // Land gently in a distant grove or perch again
                    self.eco_state = "perched".to_string();
                    self.pause_timer = rng.gen_range(2.5..5.5);
                } else {
                    self.pause_timer = 0.0;
                }
            } else {
                // Startle & take off into the sky if player approaches within 2 tiles, or naturally every ~8-12s!
                if dist_to_player <= 2 || rng.gen_bool((dt as f64) * 0.11) {
                    self.eco_state = "flying".to_string();
                    let angle = rng.gen_range(0.0..(std::f32::consts::TAU));
                    let fly_dist = rng.gen_range(22.0..34.0);
                    let max_c = WORLD_BORDER - 2;
                    self.target_x = (self.x + (angle.cos() * fly_dist) as i32).clamp(-max_c, max_c);
                    self.target_y = (self.y + (angle.sin() * fly_dist) as i32).clamp(-max_c, max_c);
                    self.pause_timer = 0.0;
                    self.move_timer = 0.0;
                }
            }
        }

        // Smart O(1) Animal Ecosystem AI: Flee when attacked, Temptation/Herding when player holds feed, Love & Produce cycle!
        if self.is_animal && !self.definition_id.contains("slime") {
            self.ensure_animal_hp();
            if self.in_love_timer > 0.0 {
                self.in_love_timer = (self.in_love_timer - dt).max(0.0);
                if self.emote_timer <= 0.0 {
                    self.mood_emote = "heart".to_string();
                    self.emote_timer = 1.6;
                }
            }
            if self.breed_cooldown > 0.0 {
                self.breed_cooldown = (self.breed_cooldown - dt).max(0.0);
            }
            if !self.is_baby_animal && !self.produce_ready && matches!(self.animal_species(), "cow" | "sheep" | "chicken" | "goat" | "duck") {
                self.produce_timer -= dt;
                if self.produce_timer <= 0.0 {
                    self.produce_ready = true;
                    self.produce_timer = 90.0;
                }
            }
            if self.flee_timer > 0.0 {
                self.flee_timer = (self.flee_timer - dt).max(0.0);
                // Panic flee away from player!
                let fx = (self.x - player_pos.0).signum();
                let fy = (self.y - player_pos.1).signum();
                self.target_x = self.x + (if fx == 0 { 1 } else { fx }) * 4;
                self.target_y = self.y + (if fy == 0 { 1 } else { fy }) * 4;
                self.pause_timer = 0.0;
            } else if dist_to_player <= 6 {
                let (fav_feed, _) = Self::species_favorite_feed(&self.sprite_key);
                if held_item_id == Some(fav_feed) {
                    // Temptation AI: follow player holding favorite feed so player can herd animals into fenced pens!
                    self.face_towards(player_pos.0, player_pos.1);
                    if dist_to_player >= 2 {
                        self.target_x = player_pos.0;
                        self.target_y = player_pos.1;
                        self.pause_timer = 0.0;
                    }
                    if self.greet_cooldown <= 0.0 {
                        self.greet_cooldown = 7.0;
                        self.mood_emote = "sparkle".to_string();
                        self.emote_timer = 2.4;
                    }
                }
            }
        }

        // Smart Player-Aware Social AI: Natural Attentive Pause!
        // Skip stopping when the villager is hurrying home for bedtime/rain so they visibly walk into their door!
        if !self.is_animal && !heading_home {
            if self.attentive_cooldown > 0.0 {
                self.attentive_cooldown = (self.attentive_cooldown - dt).max(0.0);
            }
            if dist_to_player <= 3 {
                if self.attentive_timer <= 0.0 && self.attentive_cooldown <= 0.0 {
                    self.attentive_timer = if self.mood_state == "Merajuk" || self.mood_state == "Cemburu" {
                        4.5
                    } else if self.relationship_status == "Pasangan" || self.attachment_style == "Cemas" {
                        10.0
                    } else if self.relationship_status == "Pacar"
                        || self.relationship_status == "Keluarga"
                        || self.relationship_status == "Sahabat"
                        || self.relationship_status == "Anak"
                    {
                        8.5
                    } else {
                        7.5
                    };
                }
                if self.attentive_timer > 0.0 {
                    let prev_t = self.attentive_timer;
                    self.attentive_timer = (self.attentive_timer - dt).max(0.0);

                    // Natural idle nudge if player lingers attentively for a few seconds without acting
                    if prev_t > 2.2 && self.attentive_timer <= 2.2 && self.emote_timer <= 0.0 {
                        let nudge = if self.mood_state == "Merajuk" || self.mood_state == "Cemburu" {
                            "Kalau nggak ada yang mau dibilang, aku lanjut dulu ya..."
                        } else if self.relationship_status == "Pasangan" {
                            "Iya, sayang? Ada yang mau kamu bicarakan? ♥"
                        } else if self.relationship_status == "Pacar" {
                            "Hehe, kok diam aja? Jadi ngobrol nggak nih? 💕"
                        } else if self.relationship_status == "Keluarga" {
                            "Ada yang perlu kakek bantu, nak?"
                        } else {
                            "Hmm? Ada yang mau kamu tanyakan?"
                        };
                        self.mood_emote = if self.mood_state == "Merajuk" || self.mood_state == "Cemburu" {
                            "question".to_string()
                        } else if self.relationship_status == "Pasangan" || self.relationship_status == "Pacar" {
                            "heart".to_string()
                        } else {
                            "question".to_string()
                        };
                        self.speech_bubble = Some(nudge.to_string());
                        self.speech_seq = self.speech_seq.wrapping_add(1);
                        self.emote_timer = 2.6;
                    }

                    if self.attentive_timer <= 0.0 {
                        self.attentive_cooldown = 7.5;
                    }
                    self.face_towards(player_pos.0, player_pos.1);
                    self.state = "idle".to_string();
                    self.pause_timer = self.pause_timer.max(0.6);
                }
            } else if self.attentive_timer > 0.0 {
                // Player walked away -> resume normal routine immediately
                self.attentive_timer = 0.0;
            }
        }

        if !self.is_animal && dist_to_player <= 3 {
            self.face_towards(player_pos.0, player_pos.1);

            if self.greet_cooldown <= 0.0 {
                self.greet_cooldown = 16.0;
                let mut rng = rand::thread_rng();

                // 1. Notice if player is holding this villager's favorite gift!
                if held_item_id == Some(self.favorite_gift.as_str()) {
                    let msg = format!("Wah, itu {} ya?! Aku suka banget sama itu! ✨", self.favorite_gift_name);
                    self.trigger_reaction("sparkle", msg, 4.2);
                } else {
                    match self.relationship_status.as_str() {
                        "Pasangan" => {
                            let lines = [
                                "Sayang! Akhirnya kamu datang, aku kangen banget ♥",
                                "Jangan lupa istirahat ya sayang, peluk dulu yuk? 🤗♥",
                                "Hari-hariku selalu indah sejak menikah denganmu ♥",
                            ];
                            self.trigger_reaction("heart", lines[rng.gen_range(0..lines.len())], 4.5);
                            // Happily step closer to spouse if 2-3 tiles away!
                            if dist_to_player >= 2 {
                                self.target_x = player_pos.0;
                                self.target_y = player_pos.1;
                                self.pause_timer = 0.0;
                            }
                        }
                        "Pacar" => {
                            let lines = [
                                "Eh, kamu datang! Deg-degan nih tiap ketemu kamu 😳💕",
                                "Jalan bareng yuk sayang? Aku senang banget lihat kamu ♥",
                                "Hehe, kamu makin manis aja hari ini 💕",
                            ];
                            self.trigger_reaction("blush", lines[rng.gen_range(0..lines.len())], 4.2);
                        }
                        "Keluarga" => {
                            let lines = [
                                "Sudah makan belum, nak? Jangan terlalu memaksakan diri bekerja ya ♥",
                                "Kakek senang sekali melihatmu bersemangat di halaman ini, nak!",
                                "Kalau lelah, istirahatlah di gubukmu atau mampir minum teh bersama kakek.",
                            ];
                            self.trigger_reaction("happy", lines[rng.gen_range(0..lines.len())], 4.2);
                        }
                        "Anak" => {
                            let lines = [
                                "Ayah/Ibu! Ayo main bareng aku! ✨",
                                "Lihat deh, aku tadi nemu kupu-kupu cantik banget!",
                                "Peluk aku dong! Aku sayang banget sama kamu ♥",
                            ];
                            self.trigger_reaction("sparkle", lines[rng.gen_range(0..lines.len())], 4.0);
                            if dist_to_player >= 2 {
                                self.target_x = player_pos.0;
                                self.target_y = player_pos.1;
                                self.pause_timer = 0.0;
                            }
                        }
                        "Sahabat" => {
                            let w = if self.eco_state == "umbrella" { "rain" } else { "sunny" };
                            let msg = dialogue::generate_proactive_bubble(self, 1, current_hour, w, rng.gen::<u64>());
                            self.trigger_reaction("happy", msg, 3.8);
                        }
                        "Teman" => {
                            let w = if self.eco_state == "umbrella" { "rain" } else { "sunny" };
                            let msg = dialogue::generate_proactive_bubble(self, 1, current_hour, w, rng.gen::<u64>());
                            self.trigger_reaction("wave", msg, 3.5);
                        }
                        _ => {
                            let w = if self.eco_state == "umbrella" { "rain" } else { "sunny" };
                            let msg = dialogue::generate_proactive_bubble(self, 1, current_hour, w, rng.gen::<u64>());
                            self.trigger_reaction("wave", msg, 3.4);
                        }
                    }
                }
            }
        }

        let max_coord = WORLD_BORDER - 2;
        if !heading_home && !self.schedule.is_empty() {
            let mut best_idx = 0;
            for (i, entry) in self.schedule.iter().enumerate() {
                if current_hour >= entry.hour {
                    best_idx = i;
                }
            }
            if best_idx != self.current_schedule_idx {
                self.current_schedule_idx = best_idx;
                let entry = &self.schedule[best_idx];
                self.target_x = entry.target_x.clamp(-max_coord, max_coord);
                self.target_y = entry.target_y.clamp(-max_coord, max_coord);
                self.current_activity = entry.action.clone();
            }
        }

        if self.pause_timer > 0.0 && !heading_home && !is_flying_bird {
            self.pause_timer -= dt;
            self.state = "idle".to_string();
            if self.pause_timer <= 0.0 {
                let mut rng = rand::thread_rng();
                let anchor = self.schedule.get(self.current_schedule_idx);
                let ax = anchor.map(|a| a.target_x).unwrap_or(self.home_x);
                let ay = anchor.map(|a| a.target_y).unwrap_or(self.home_y);
                let roam = if self.age_stage == "child" { 3 } else { 5 };
                self.target_x = (ax + rng.gen_range(-roam..=roam)).clamp(-max_coord, max_coord);
                self.target_y = (ay + rng.gen_range(-roam..=roam)).clamp(-max_coord, max_coord);
            }
            return;
        }

        self.move_timer -= dt;
        if self.move_timer > 0.0 {
            return;
        }
        self.move_timer = if is_flying_bird {
            0.14
        } else if self.flee_timer > 0.0 {
            0.22
        } else if heading_home {
            0.28
        } else if self.age_stage == "child" || self.is_baby_animal {
            0.36
        } else {
            0.45
        };

        let dx = self.target_x - self.x;
        let dy = self.target_y - self.y;

        if dx == 0 && dy == 0 {
            let mut rng = rand::thread_rng();
            self.state = "idle".to_string();
            self.pause_timer = rng.gen_range(1.5..4.0);
            return;
        }

        let mut candidates: Vec<(i32, i32, &str)> = Vec::new();
        if dx.abs() >= dy.abs() {
            if dx > 0 { candidates.push((1, 0, "east")); }
            else if dx < 0 { candidates.push((-1, 0, "west")); }
            if dy > 0 { candidates.push((0, 1, "south")); }
            else if dy < 0 { candidates.push((0, -1, "north")); }
            if heading_home {
                // Allow sidestepping cleanly around fences/house corners on the way to the front door!
                candidates.push((0, 1, "south"));
                candidates.push((0, -1, "north"));
            }
        } else {
            if dy > 0 { candidates.push((0, 1, "south")); }
            else if dy < 0 { candidates.push((0, -1, "north")); }
            if dx > 0 { candidates.push((1, 0, "east")); }
            else if dx < 0 { candidates.push((-1, 0, "west")); }
            if heading_home {
                candidates.push((1, 0, "east"));
                candidates.push((-1, 0, "west"));
            }
        }

        let mut moved = false;
        for (sx, sy, dir) in candidates {
            let nx = self.x + sx;
            let ny = self.y + sy;
            if !infinite::is_within_world_bounds(nx, ny, world_w, world_h) {
                continue;
            }
            if !is_flying_bird {
                if !infinite::sample_base_tile_for_mode(seed, terrain_type, structure_type, nx, ny).is_walkable() {
                    continue;
                }
                if (nx, ny) == player_pos || other_positions.contains(&(nx, ny)) || blocked_tiles.contains(&(nx, ny)) {
                    continue;
                }
            }
            self.x = nx;
            self.y = ny;
            self.direction = dir.to_string();
            self.state = "walking".to_string();
            moved = true;
            break;
        }

        if !moved {
            let mut rng = rand::thread_rng();
            self.state = "idle".to_string();
            self.pause_timer = if heading_home { 0.25 } else { rng.gen_range(1.0..2.5) };
        }
    }
}

/// Lightweight daily village simulation:
/// - Ages children into adults
/// - Pairs up single adult NPCs to marry
/// - Married NPC couples can have generatively named children (capped at MAX_VILLAGERS)
pub fn simulate_village_day(npcs: &mut Vec<NpcData>, seed: u32, terrain_type: &str) -> Vec<String> {
    let mut news = Vec::new();
    let mut rng = rand::thread_rng();

    // 1. Age up villagers, animals & children + Daily Relationship Psychology Simulation for Pacar / Pasangan!
    for npc in npcs.iter_mut() {
        if npc.is_animal {
            npc.age_days += 1;
            if npc.is_baby_animal && npc.age_days >= 2 {
                npc.is_baby_animal = false;
                let sp = npc.animal_species();
                npc.name = match sp {
                    "cow" => "Sapi Ternak".to_string(),
                    "sheep" => "Domba Ternak".to_string(),
                    "chicken" => "Ayam Ternak".to_string(),
                    "horse" => "Kuda Ternak".to_string(),
                    _ => "Kelinci Ternak".to_string(),
                };
                let max_hp = NpcData::species_max_hp(&npc.sprite_key);
                npc.animal_max_hp = max_hp;
                npc.animal_hp = max_hp;
                news.push(format!("🐾 {} telah tumbuh dewasa di peternakanmu!", npc.name));
            }
            if !npc.is_baby_animal && matches!(npc.animal_species(), "cow" | "sheep" | "chicken" | "goat" | "duck") {
                npc.produce_ready = true;
            }
            continue;
        }
        npc.age_days += 1;
        if npc.spouse_id.is_some() {
            npc.days_married += 1;
        }
        if npc.is_romantic_partner() {
            npc.days_since_talked += 1;
            let neglect = if npc.days_since_talked >= 2 { 1.7 } else { 1.0 };
            // Attachment-driven decay: Anxious feels distance faster; Avoidant handles brief space calmly
            let attach_decay = match npc.attachment_style.as_str() {
                "Cemas" => 1.25,
                "Menghindar" => 0.85,
                _ => 1.0,
            };
            npc.intimacy = (npc.intimacy - 7.0 * neglect * attach_decay).clamp(0.0, 100.0);
            npc.passion = (npc.passion - 9.0 * neglect).clamp(0.0, 100.0);
            npc.commitment = (npc.commitment - 4.0 * neglect).clamp(0.0, 100.0);
            npc.jealousy_level = (npc.jealousy_level - 6.0).max(0.0);
            npc.polygamy_cooldown_days = (npc.polygamy_cooldown_days - 1).max(0);
            npc.recompute_mood();

            let avg_pillars = (npc.intimacy + npc.passion + npc.commitment) / 3.0;
            let in_crisis = npc.intimacy < 25.0 || npc.commitment < 25.0 || avg_pillars < 25.0;

            if in_crisis {
                npc.crisis_days += 1;
                npc.following_player = false;
                if npc.crisis_days >= 2 {
                    // AUTONOMOUS FREE WILL: Partner decides to Break Up or Divorce!
                    let was_married = npc.relationship_status == "Pasangan";
                    npc.relationship_status = "Kenalan".to_string();
                    npc.spouse_id = None;
                    npc.spouse_name = None;
                    npc.relationship_points = if was_married { 100 } else { 150 };
                    npc.days_married = 0;
                    npc.crisis_days = 0;
                    npc.partner_desire_kind = None;
                    npc.partner_desire_target = None;
                    npc.partner_desire_text = None;
                    npc.mood_state = "Merajuk".to_string();

                    if was_married {
                        npc.trigger_reaction(
                            "wave",
                            "Aku sudah mencoba bertahan, tapi rumah tangga kita terasa hampa. Aku minta cerai... 💔",
                            6.0,
                        );
                        news.push(format!(
                            "💔 PERCERAIAN: {} resmi meminta cerai darimu karena terlalu lama diabaikan!",
                            npc.name
                        ));
                    } else {
                        npc.trigger_reaction(
                            "wave",
                            "Maaf, aku tidak kuat lagi merasa sendirian saat bersamamu. Kita putus saja... 💔",
                            6.0,
                        );
                        news.push(format!(
                            "💔 PUTUS: {} memutuskan hubungan pacaran denganmu karena merasa tidak diperdulikan!",
                            npc.name
                        ));
                    }
                    continue;
                } else {
                    // Day 1 Crisis Warning!
                    npc.trigger_reaction(
                        "wave",
                        "Kita perlu bicara serius... kalau kamu terus mengabaikanku, aku tidak yakin bisa bertahan! 💔",
                        5.5,
                    );
                    news.push(format!(
                        "🚨 KRISIS HUBUNGAN: {} mempertimbangkan untuk {} besok jika tidak segera kamu tenangkan!",
                        npc.name,
                        if npc.relationship_status == "Pasangan" { "CERAI" } else { "PUTUS" }
                    ));
                }
            } else {
                if npc.intimacy >= 40.0 && npc.commitment >= 40.0 {
                    npc.crisis_days = 0;
                }
                if npc.partner_desire_text.is_none() {
                    npc.roll_partner_desire();
                }

                if npc.intimacy >= 80.0 && npc.passion >= 78.0 && npc.commitment >= 80.0 {
                    if npc.relationship_status == "Pacar" {
                        news.push(format!(
                            "💍 {} jatuh cinta sedalam-dalamnya padamu! (\"Aku ingin menikah denganmu suatu hari nanti ♥\")",
                            npc.name
                        ));
                    } else {
                        news.push(format!(
                            "👑 Cinta Sempurna! {} tersenyum bahagia menyambut pagimu dengan penuh kasih sayang ♥",
                            npc.name
                        ));
                    }
                } else if npc.mood_state == "Bahagia" || npc.mood_state == "Mesra" {
                    news.push(format!("💌 {} tersenyum bahagia memikirkanmu pagi ini! (Emosi: {})", npc.name, npc.mood_state));
                } else if npc.mood_state == "Merajuk" {
                    news.push(format!("😤 {} sedang merajuk! Ajak ngobrol, peluk, atau beri hadiah favoritnya hari ini.", npc.name));
                }
            }
        }
        // Realistic 9-Day (= 9-Month) Pregnancy Cycle progression!
        if !npc.pregnancy_stage.is_empty() && npc.spouse_id.as_deref() == Some("player") {
            match npc.pregnancy_stage.as_str() {
                "early_signs" => {
                    npc.pregnancy_days += 1;
                    npc.roll_partner_desire();
                    npc.trigger_reaction(
                        "wave",
                        "Sayang... pagi ini aku mual dan agak pusing. Coba temani aku periksa ke Klinik yuk? 🩺",
                        6.0,
                    );
                    news.push(format!(
                        "🩺 {} merasa mual pagi ini! Pergilah ke Klinik (Dokter Sari) untuk memeriksakannya.",
                        npc.name
                    ));
                }
                "trimester_1" | "trimester_2" | "trimester_3" => {
                    npc.pregnancy_days += 1;
                    let month = npc.pregnancy_days.min(9);
                    if npc.pregnancy_days >= 9 {
                        npc.pregnancy_stage = "labor".to_string();
                        npc.roll_partner_desire();
                        npc.trigger_reaction(
                            "sparkle",
                            "Sayang!! Perutku kontraksi! Bayi kita mau lahir sekarang! Bawa aku ke Klinik!! 🏥👶",
                            7.0,
                        );
                        news.push(format!(
                            "🚨🏥 PERSALINAN! {} memasuki Bulan ke-9 & siap melahirkan! Segera ke Klinik sekarang!",
                            npc.name
                        ));
                    } else if npc.pregnancy_days >= 7 {
                        npc.pregnancy_stage = "trimester_3".to_string();
                        npc.roll_partner_desire();
                        news.push(format!(
                            "🤰 Kehamilan {} memasuki Bulan ke-{} (Trimester 3). Dampingi & tenangkan hatinya menjelang persalinan!",
                            npc.name, month
                        ));
                    } else if npc.pregnancy_days >= 4 {
                        npc.pregnancy_stage = "trimester_2".to_string();
                        npc.roll_partner_desire();
                        news.push(format!(
                            "🤰 Kehamilan {} memasuki Bulan ke-{} (Trimester 2). Penuhi ngidamnya & ajak jalan santai!",
                            npc.name, month
                        ));
                    } else {
                        npc.roll_partner_desire();
                        news.push(format!(
                            "🤰 Kehamilan {} memasuki Bulan ke-{} (Trimester 1). Beri perhatian, pelukan, & buah segar!",
                            npc.name, month
                        ));
                    }
                }
                "labor" => {
                    npc.roll_partner_desire();
                    news.push(format!(
                        "🚨🏥 {} masih menunggu proses persalinan! Segera pergi ke Klinik untuk melahirkan bayi kalian!",
                        npc.name
                    ));
                }
                _ => {}
            }
        }

        // Realistic, steady child growth: Baby (0-5 days) -> Child (6-17 days) -> Adult (18+ days)!
        if npc.age_stage == "baby" && npc.age_days >= 6 {
            npc.age_stage = "child".to_string();
            npc.age_years = 4;
            npc.in_crib = false;
            npc.is_indoors = false;
            npc.job = "Anak Kecil".to_string();
            npc.current_activity = "Belajar berjalan & bermain ceria".to_string();
            news.push(format!("👣 {} kini mulai belajar berjalan & tumbuh menjadi balita ceria!", npc.name));
        } else if npc.age_stage == "child" && npc.age_days >= 18 {
            npc.age_stage = "adult".to_string();
            npc.age_years = 18;
            npc.job = "Warga Muda".to_string();
            news.push(format!("🎂 {} kini sudah tumbuh dewasa (18 thn)!", npc.name));
        }
    }

    let villager_count = npcs.iter().filter(|n| !n.is_animal).count();

    // 2. Autonomous NPC-NPC marriage (predominantly opposite-gender ~97%, rare same-gender ~3%; never Keluarga/Anak!)
    let singles: Vec<usize> = npcs
        .iter()
        .enumerate()
        .filter(|(_, n)| {
            !n.is_animal
                && n.age_stage == "adult"
                && n.spouse_id.is_none()
                && n.relationship_status != "Pacar"
                && n.relationship_status != "Pasangan"
                && n.relationship_status != "Keluarga"
                && n.relationship_status != "Anak"
        })
        .map(|(i, _)| i)
        .collect();

    if singles.len() >= 2 && rng.gen_bool(0.35) {
        let male_singles: Vec<usize> = singles.iter().copied().filter(|&i| npcs[i].gender == "Laki-laki").collect();
        let female_singles: Vec<usize> = singles.iter().copied().filter(|&i| npcs[i].gender == "Perempuan").collect();

        let chosen_pair: Option<(usize, usize)> = if !male_singles.is_empty() && !female_singles.is_empty() && !rng.gen_bool(0.03) {
            // 97% realistic opposite-gender pairing!
            let m = male_singles[rng.gen_range(0..male_singles.len())];
            let f = female_singles[rng.gen_range(0..female_singles.len())];
            Some((m, f))
        } else if rng.gen_bool(0.03) && singles.len() >= 2 {
            // 3% rare same-gender pairing
            let a = singles[rng.gen_range(0..singles.len())];
            let rest: Vec<usize> = singles.iter().copied().filter(|&x| x != a).collect();
            let b = rest[rng.gen_range(0..rest.len())];
            Some((a, b))
        } else {
            None
        };

        if let Some((a_idx, b_idx)) = chosen_pair {
            let a_id = npcs[a_idx].entity_id.clone();
            let a_name = npcs[a_idx].name.clone();
            let b_id = npcs[b_idx].entity_id.clone();
            let b_name = npcs[b_idx].name.clone();

            npcs[a_idx].spouse_id = Some(b_id);
            npcs[a_idx].spouse_name = Some(b_name.clone());
            npcs[a_idx].relationship_status = "Menikah".to_string();

            npcs[b_idx].spouse_id = Some(a_id);
            npcs[b_idx].spouse_name = Some(a_name.clone());
            npcs[b_idx].relationship_status = "Menikah".to_string();
            // Move home close together
            npcs[b_idx].home_x = npcs[a_idx].home_x;
            npcs[b_idx].home_y = npcs[a_idx].home_y;
            npcs[b_idx].home_name = npcs[a_idx].home_name.clone();

            news.push(format!("💍 Kabar Desa: {} & {} resmi menikah!", a_name, b_name));
        }
    }

    // 3. Autonomous NPC-NPC childbirth (opposite-gender couples only, capped so game stays super lightweight!)
    if villager_count < MAX_VILLAGERS {
        let mut newborn: Option<NpcData> = None;
        for i in 0..npcs.len() {
            if npcs[i].is_animal || npcs[i].children_count >= 2 {
                continue;
            }
            if let Some(sp_id) = npcs[i].spouse_id.clone() {
                if sp_id != "player" && npcs[i].days_married >= 2 {
                    let opposite_gender = npcs
                        .iter()
                        .find(|n| n.entity_id == sp_id)
                        .map(|sp| sp.gender != npcs[i].gender)
                        .unwrap_or(false);
                    if opposite_gender && rng.gen_bool(0.4) {
                        let parent_a = npcs[i].name.clone();
                        let parent_b = npcs[i].spouse_name.clone().unwrap_or_else(|| "Pasangan".to_string());
                        let fam = npcs[i].family_name.clone();
                        let (cx, cy) = find_walkable_near(seed, terrain_type, npcs[i].x, npcs[i].y);
                        let child = NpcData::spawn_child(villager_count + 1, &fam, &parent_a, &parent_b, false, cx, cy);
                        let child_name = child.name.clone();
                        npcs[i].children_count += 1;
                        if let Some(sp) = npcs.iter_mut().find(|n| n.entity_id == sp_id) {
                            sp.children_count += 1;
                        }
                        news.push(format!("👶 Lahir warga baru: {} (anak dari {} & {})!", child_name, parent_a, parent_b));
                        newborn = Some(child);
                        break;
                    }
                }
            }
        }
        if let Some(c) = newborn {
            npcs.push(c);
        }
    }

    news
}

/// Finds a walkable tile near `(start_x, start_y)` using O(1) infinite terrain sampling.
pub fn find_walkable_near(seed: u32, terrain_type: &str, start_x: i32, start_y: i32) -> (i32, i32) {
    let max_c = WORLD_BORDER - 2;
    for r in 0..=8 {
        for dy in -r..=r {
            for dx in -r..=r {
                let x = (start_x + dx).clamp(-max_c, max_c);
                let y = (start_y + dy).clamp(-max_c, max_c);
                if infinite::sample_base_tile(seed, terrain_type, x, y).is_walkable() {
                    return (x, y);
                }
            }
        }
    }
    (start_x.clamp(-max_c, max_c), start_y.clamp(-max_c, max_c))
}

/// On-demand village NPC spawner for infinite exploration!
/// Whenever the player streams a chunk in a new 32x32 village region `(rx, ry)`,
/// 3 unique deterministic villagers + 2 farm animals + 1 slime spawn there automatically.
pub fn ensure_village_npcs_for_region(
    seed: u32,
    terrain_type: &str,
    rx: i32,
    ry: i32,
    npcs: &mut Vec<NpcData>,
    spawned_regions: &mut HashSet<(i32, i32)>,
) {
    if !spawned_regions.insert((rx, ry)) {
        return;
    }
    if rx == 0 && ry == 0 {
        return; // Starter village is spawned at world creation
    }
    // Cap total global NPCs so memory stays ultra-light even after exploring 100+ villages
    if npcs.len() >= 120 {
        return;
    }
    let Some((vx, vy)) = infinite::region_village_center(seed, rx, ry) else {
        return;
    };

    let vtag = format!("r{}_{}", rx, ry);
    let h = infinite::hash_coords(seed.wrapping_add(31337), rx, ry);
    let v_garden_x = vx + 5;
    let v_garden_y = vy;

    for slot in 0..3 {
        let id = format!("npc_{}_{}", vtag, slot);
        if npcs.iter().any(|n| n.entity_id == id) {
            continue;
        }
        let sh = h.wrapping_add((slot as u64 + 1).wrapping_mul(0x9E3779B97F4A7C15));
        // Gender determined FIRST explicitly -> name & sprite guaranteed 100% matched!
        let is_female = (sh & 1) == 0;
        let gender = if is_female { "Perempuan" } else { "Laki-laki" };
        let first = if is_female {
            FEMALE_NAMES[((sh >> 1) as usize) % FEMALE_NAMES.len()]
        } else {
            MALE_NAMES[((sh >> 1) as usize) % MALE_NAMES.len()]
        };
        let fam = FAMILY_NAMES[((sh >> 8) as usize) % FAMILY_NAMES.len()];
        let (fav_id, fav_name) = FAV_GIFTS[((sh >> 16) as usize) % FAV_GIFTS.len()];
        let (job, act) = if slot == 0 {
            ("Penjaga Koperasi", "Melayani warga di Koperasi Desa (08:00-18:00)")
        } else {
            JOBS[((sh >> 24) as usize) % JOBS.len()]
        };
        let trait_name = TRAITS[((sh >> 32) as usize) % TRAITS.len()];
        let age_years = 19 + (((sh >> 40) % 24) as i32);
        let female_sprites = ["npc_maya", "npc_ratna", "npc_sinta", "npc_nala", "skin_florist"];
        let male_sprites = ["npc_bram", "npc_bima", "skin_blacksmith", "skin_adventurer", "npc_oren"];
        let sprite = if is_female {
            female_sprites[((sh >> 44) as usize) % female_sprites.len()]
        } else if age_years >= 42 {
            "npc_oren"
        } else {
            male_sprites[((sh >> 44) as usize) % (male_sprites.len() - 1)]
        };
        let (home_dx, home_dy) = match slot {
            0 => (5, 6),   // Koperasi Desa
            1 => (-5, -2), // NW Cottage
            _ => (5, -2),  // NE Cottage
        };
        let (nx, ny) = find_walkable_near(seed, terrain_type, vx + home_dx, vy + home_dy);
        let mut villager = NpcData::new_villager_with_job(
            &id,
            &format!("{} {}", first, fam),
            fam,
            trait_name,
            job,
            act,
            fav_id,
            fav_name,
            sprite,
            nx,
            ny,
            v_garden_x,
            v_garden_y,
            vx,
            vy,
            vec![
                format!("Selamat datang di Desa ({},{})! Aku {} {}, seorang {}.", rx, ry, first, fam, job),
                format!("Kalau kamu mampir lagi, aku suka sekali {} lho!", fav_name),
                "Luar biasa kamu menjelajah sejauh ini di dunia tak terbatas Pinenova!".to_string(),
            ],
        )
        .with_metadata(gender, age_years, None, None);
        villager.home_x = vx + home_dx;
        villager.home_y = vy + home_dy;
        villager.home_name = if slot == 0 {
            format!("Koperasi Desa ({},{})", rx, ry)
        } else {
            format!("Rumah {} {}", first, fam)
        };
        npcs.push(villager);
    }

    // Farm & village companion animals per discovered village (cats & dogs ONLY live in villages/cities!)
    let (ax1, ay1) = find_walkable_near(seed, terrain_type, vx - 3, vy + 3);
    let (ax2, ay2) = find_walkable_near(seed, terrain_type, vx + 3, vy + 3);
    let (ax3, ay3) = find_walkable_near(seed, terrain_type, vx - 1, vy + 2);
    let (ax4, ay4) = find_walkable_near(seed, terrain_type, vx + 2, vy + 1);
    let a1_id = format!("animal_{}_1", vtag);
    if !npcs.iter().any(|n| n.entity_id == a1_id) {
        npcs.push(NpcData::new_animal(&a1_id, "Ayam", "animal_chicken", ax1, ay1, vec!["Petok petok~ ♥".into()]));
    }
    let a2_id = format!("animal_{}_2", vtag);
    if !npcs.iter().any(|n| n.entity_id == a2_id) {
        npcs.push(NpcData::new_animal(&a2_id, "Domba", "animal_sheep", ax2, ay2, vec!["Mbeee~ ♥".into()]));
    }
    let a3_id = format!("animal_{}_cat", vtag);
    if !npcs.iter().any(|n| n.entity_id == a3_id) {
        let mut cat = NpcData::new_animal(&a3_id, "Kucing Desa", "animal_cat", ax3, ay3, vec!["Meow~ *menggesek kaki ramah* 🐱♥".into(), "*mendengkur hangat di dekat rumah* 🐱".into()]);
        cat.is_tamed = true;
        npcs.push(cat);
    }
    let a4_id = format!("animal_{}_dog", vtag);
    if !npcs.iter().any(|n| n.entity_id == a4_id) {
        let mut dog = NpcData::new_animal(&a4_id, "Anjing Desa", "animal_dog", ax4, ay4, vec!["Guk guk! *mengibaskan ekor senang* 🐶♥".into()]);
        dog.is_tamed = true;
        npcs.push(dog);
    }
}

/// Backward-compatible default NPC spawner (defaults to `"Village"` mode).
pub fn spawn_default_npcs(seed: u32, terrain_type: &str) -> Vec<NpcData> {
    spawn_default_npcs_for_mode(seed, terrain_type, "Village")
}

/// Spawns mode-appropriate starter NPCs & wildlife:
/// - `"None"` (Wilderness): pure nature wildlife + slimes, ZERO villagers/Grandpa!
/// - `"City"` (Grand City): Mayor Ardi + urban citizens, shopkeepers, & city kids (NO Grandpa Darma)!
/// - `"Village"` (Default): Grandpa Darma + Surya + Starter Village at `(20, 0)`!
pub fn spawn_default_npcs_for_mode(seed: u32, terrain_type: &str, structure_type: &str) -> Vec<NpcData> {
    let mode_low = structure_type.to_lowercase();

    // =========================================================================
    // MODE A: "None" (Alam Liar Kosong) — No starter villagers, only nature & wildlife!
    // =========================================================================
    if mode_low == "none" {
        let mut list = vec![
            NpcData::new_animal("animal_wild_horse", "Kuda Liar", "animal_horse", -5, 2, vec!["*Kuda liar mengendus angin bebas* 🐴✨".into()]),
            NpcData::new_animal("animal_rabbit_1", "Kelinci Liar", "animal_rabbit", 4, 2, vec!["*lompat lincah* ♥".into()]),
            NpcData::new_animal("animal_rabbit_2", "Kelinci Liar", "animal_rabbit", -3, -4, vec!["*telinga bergerak lucu* ♥".into()]),
            NpcData::new_animal("animal_sheep_1", "Domba Gunung", "animal_sheep", 6, -3, vec!["Mbeee~ ♥".into()]),
            NpcData::new_animal("animal_chicken_1", "Ayam Hutan", "animal_chicken", -6, -2, vec!["Petok petok~ ♥".into()]),
            NpcData::new_animal("animal_deer_1", "Rusa Hutan", "animal_deer", 8, 4, vec!["*rusa berdiri anggun di padang* 🦌✨".into()]),
            NpcData::new_animal("animal_fox_1", "Rubah Rimba", "animal_fox", -7, 5, vec!["Yip~ *ekor berbulu mengibas* 🦊".into()]),
            NpcData::new_animal("animal_bird_1", "Burung Biru", "animal_bird", 3, -6, vec!["Cuit cuit~ 🐦✨".into()]),
            NpcData::new_animal("animal_duck_1", "Bebek Liar", "animal_duck", -4, -6, vec!["Kwek kwek~ 🦆".into()]),
            NpcData::new_animal("animal_goat_1", "Kambing Gunung", "animal_goat", 7, -5, vec!["Mbekk~ 🐐".into()]),
        ];
        for (idx, (ox, oy)) in [(-11, -9), (12, 10), (-10, 11)].iter().enumerate() {
            let (sx, sy) = find_walkable_near(seed, terrain_type, *ox, *oy);
            let mut slime = NpcData::new_animal(
                &format!("mob_slime_{}", idx + 1),
                "Slime Hijau",
                "mob_slime",
                sx,
                sy,
                vec!["*boing boing* (Gunakan Pedang untuk melawannya!)".into()],
            );
            slime.definition_id = "character.mob.slime".to_string();
            slime.relationship_status = "Monster".to_string();
            list.push(slime);
        }
        return list;
    }

    // =========================================================================
    // MODE B: "City" (Kota Pinenova) — Mayor Ardi, Urban Citizens, Co-op, & City Kids (NO Kakek Darma!)
    // =========================================================================
    if mode_low == "city" {
        let mut list = vec![
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_mayor_ardi",
                    "Wali Kota Ardi",
                    "Nugraha",
                    "Bijaksana",
                    "Wali Kota",
                    "Memimpin revitalisasi di Balai Kota",
                    "bread",
                    "Roti Hangat",
                    "npc_oren",
                    8,
                    -5,
                    2,
                    2,
                    0,
                    2,
                    vec![
                        "Selamat datang di Kota Pinenova, nak! Terima kasih sudah menjawab surat panggilanku.".to_string(),
                        "Rumah Kota di sudut barat laut boulevard (-8, -6) sekarang resmi jadi rumah pertamamu!".to_string(),
                        "Gunakan Cetak Biru [B] kapan saja untuk merancang bangunan baru dan menghidupkan kembali kota ini!".to_string(),
                    ],
                ).with_metadata("Laki-laki", 48, Some("Aman"), Some("Waktu Berkualitas"));
                n.home_name = "Balai Kota (Wali Kota Ardi)".to_string();
                n.relationship_points = 400;
                n.relationship_status = "Sahabat".to_string();
                n
            },
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_maya",
                    "Maya Lestari",
                    "Lestari",
                    "Ceria",
                    "Pemilik Kafe & Bunga",
                    "Meracik bunga & kopi di Kafe Kota",
                    "flower",
                    "Bunga Liar",
                    "npc_maya",
                    8,
                    8,
                    4,
                    4,
                    2,
                    3,
                    vec![
                        "Hai arsitek baru! Kafe & Toko Bungaku ada di tenggara alun-alun kota lho!".to_string(),
                        "Boulevard kota akhirnya terasa ramai lagi sejak kamu datang!".to_string(),
                        "Kalau kamu punya Bunga Liar segar, aku suka banget!".to_string(),
                    ],
                ).with_metadata("Perempuan", 23, Some("Aman"), Some("Kata-Kata Afirmasi"));
                n.home_name = "Kafe & Toko Bunga Maya".to_string();
                n
            },
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_bram",
                    "Bram Wijaya",
                    "Wijaya",
                    "Pekerja Keras",
                    "Kontraktor & Pandai Besi",
                    "Menyiapkan bahan bangunan kota",
                    "iron_ore",
                    "Biji Besi",
                    "npc_bram",
                    -8,
                    -11,
                    -3,
                    -2,
                    -2,
                    2,
                    vec![
                        "Yo! Aku Bram, kontraktor di kota ini. Butuh bantuan bangun gedung baru?".to_string(),
                        "Biji Besi dari luar lingkar kota sangat berharga buat proyek-proyek besar!".to_string(),
                        "Senang akhirnya ada rekan kerja yang punya visi besar buat kota ini!".to_string(),
                    ],
                ).with_metadata("Laki-laki", 27, Some("Menghindar"), Some("Tindakan Melayani"));
                n.home_name = "Rumah Bram Wijaya".to_string();
                n
            },
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_ratna_shop",
                    "Ibu Ratna",
                    "Sari",
                    "Ramah",
                    "Penjaga Koperasi",
                    "Melayani warga di Koperasi Pusat Kota (08:00-18:00)",
                    "apple",
                    "Apel Hutan",
                    "npc_ratna",
                    -8,
                    8,
                    -8,
                    8,
                    -8,
                    8,
                    vec![
                        "Selamat datang di Koperasi Pusat Kota Pinenova! Kami buka setiap hari 08:00 - 18:00.".to_string(),
                        "Semua benih, makanan hangat, dan hasil panen bisa diperjualbelikan di sini!".to_string(),
                        "Semoga bisnismu di kota ini makin maju ya nak!".to_string(),
                    ],
                ).with_metadata("Perempuan", 38, Some("Aman"), Some("Tindakan Melayani"));
                n.home_name = "Koperasi Pusat Kota".to_string();
                n
            },
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_city_sinta",
                    "Sinta Dewi",
                    "Pratama",
                    "Kreatif",
                    "Pustakawan Kota",
                    "Menjaga Perpustakaan & taman kota",
                    "berry_jam",
                    "Selai Beri",
                    "npc_sinta",
                    -8,
                    13,
                    8,
                    13,
                    -2,
                    -3,
                    vec![
                        "Halo! Aku Sinta, aku suka membaca di taman boulevard sambil melihat bunga mekar.".to_string(),
                        "Kalau kamu punya Selai Beri, itu camilan baca favoritku!".to_string(),
                    ],
                ).with_metadata("Perempuan", 24, Some("Cemas"), Some("Waktu Berkualitas"));
                n.home_name = "Rumah Sinta & Raka".to_string();
                n
            },
            {
                let mut n = NpcData::new_villager_with_job(
                    "npc_dokter_sari",
                    "Dokter Sari",
                    "Kusuma",
                    "Penyayang",
                    "Dokter Klinik",
                    "Melayani pengobatan, cek kehamilan & persalinan di Klinik",
                    "flower",
                    "Bunga Liar",
                    "npc_dokter",
                    8,
                    13,
                    8,
                    13,
                    8,
                    13,
                    vec![
                        "Selamat datang di Klinik Kota Pinenova! Kalau kamu sakit atau pasanganmu mual/siap melahirkan, temui aku ya!".to_string(),
                        "Menjaga kesehatan & mendampingi istri selama hamil adalah bentuk cinta terbaik!".to_string(),
                    ],
                ).with_metadata("Perempuan", 31, Some("Aman"), Some("Tindakan Melayani"));
                n.home_name = "Klinik Kota Pinenova".to_string();
                n
            },
            {
                let mut kid = NpcData::new_villager_with_job(
                    "npc_kid_bima",
                    "Bima Santoso",
                    "Santoso",
                    "Ceria",
                    "Anak Kota",
                    "Bermain di Alun-Alun Boulevard",
                    "apple",
                    "Apel Hutan",
                    "npc_bima",
                    2,
                    -2,
                    0,
                    -2,
                    -2,
                    2,
                    vec![
                        "Kakak! Boulevard kota ini luas banget buat main kejar-kejaran!".to_string(),
                        "Rumahku di timur laut jalan lingkar, kalau malam aku langsung pulang!".to_string(),
                    ],
                ).with_metadata("Laki-laki", 8, Some("Aman"), Some("Waktu Berkualitas"));
                kid.age_stage = "child".to_string();
                kid.home_x = 8;
                kid.home_y = -11;
                kid.home_name = "Rumah Keluarga Santoso".to_string();
                kid
            },
            {
                let mut kid = NpcData::new_villager_with_job(
                    "npc_kid_nala",
                    "Nala Lestari",
                    "Lestari",
                    "Ramah",
                    "Anak Kota",
                    "Melihat bunga di Taman Alun-Alun",
                    "flower",
                    "Bunga Liar",
                    "npc_nala",
                    -2,
                    2,
                    -4,
                    4,
                    2,
                    2,
                    vec![
                        "Hai kakak arsitek! Aku Nala! Taman bunga di pinggir plaza cantik banget ya!".to_string(),
                        "Nanti kakak bangun taman bermain juga ya di kota ini!".to_string(),
                    ],
                ).with_metadata("Perempuan", 7, Some("Aman"), Some("Kata-Kata Afirmasi"));
                kid.age_stage = "child".to_string();
                kid.home_x = 8;
                kid.home_y = 8;
                kid.home_name = "Kafe & Toko Bunga Maya".to_string();
                kid
            },
        ];

        // Friendly city park animals & pets (cats & dogs ONLY roam in villages/cities!)
        list.push(NpcData::new_animal("animal_rabbit_1", "Kelinci Taman", "animal_rabbit", -5, -5, vec!["*lompat lucu di taman kota* ♥".into()]));
        list.push(NpcData::new_animal("animal_rabbit_2", "Kelinci Taman", "animal_rabbit", 5, 5, vec!["*mengendus bunga taman* ♥".into()]));
        list.push(NpcData::new_animal("animal_horse_city", "Kuda Kota", "animal_horse", -11, -5, vec!["*meringkik gagah di tepi boulevard* 🐴♥".into()]));
        let mut c_cat1 = NpcData::new_animal("animal_cat_city_1", "Kucing Kota", "animal_cat", -3, 3, vec!["Meow~ *berjemur di trotoar hangat* 🐱♥".into()]);
        c_cat1.is_tamed = true;
        list.push(c_cat1);
        let mut c_cat2 = NpcData::new_animal("animal_cat_city_2", "Kucing Kafe", "animal_cat", 6, -4, vec!["Purrr~ *suka susu hangat dari kafe* 🐱".into()]);
        c_cat2.is_tamed = true;
        list.push(c_cat2);
        let mut c_dog = NpcData::new_animal("animal_dog_city", "Anjing Taman", "animal_dog", 2, 4, vec!["Guk guk! *menjaga taman kota* 🐶♥".into()]);
        c_dog.is_tamed = true;
        list.push(c_dog);
        list.push(NpcData::new_animal("animal_bird_city_1", "Burung Taman", "animal_bird", -4, -3, vec!["Cuit cuit~ 🐦✨".into()]));
        list.push(NpcData::new_animal("animal_bird_city_2", "Burung Taman", "animal_bird", 4, 2, vec!["*berkicau riang di pohon taman* 🐦".into()]));
        list.push(NpcData::new_animal("animal_duck_city", "Bebek Kolam", "animal_duck", -6, 5, vec!["Kwek kwek~ 🦆".into()]));
        for (idx, (ox, oy)) in [(-24, -18), (24, 18), (-24, 20)].iter().enumerate() {
            let (sx, sy) = find_walkable_near(seed, terrain_type, *ox, *oy);
            let mut slime = NpcData::new_animal(
                &format!("mob_slime_{}", idx + 1),
                "Slime Hijau",
                "mob_slime",
                sx,
                sy,
                vec!["*boing boing* (Gunakan Pedang untuk melawannya!)".into()],
            );
            slime.definition_id = "character.mob.slime".to_string();
            slime.relationship_status = "Monster".to_string();
            list.push(slime);
        }
        return list;
    }

    // =========================================================================
    // MODE C: "Village" (Desa + Peternakan Kakek Darma) — Zero-Overlap Coordinates!
    // =========================================================================
    let (cx, cy) = (0, 0);
    let (plaza_x, plaza_y) = infinite::region_village_center(seed, 0, 0).unwrap_or((20, 0));
    let garden_x = plaza_x + 5;
    let garden_y = plaza_y + 3;

    let (gx, gy) = find_walkable_near(seed, terrain_type, garden_x, garden_y);
    let (hx, hy) = find_walkable_near(seed, terrain_type, plaza_x + 5, plaza_y + 4);

    let (c1x, c1y) = find_walkable_near(seed, terrain_type, cx - 3, cy - 2);
    let (c2x, c2y) = find_walkable_near(seed, terrain_type, cx + 4, cy + 1);
    let (cow_x, cow_y) = find_walkable_near(seed, terrain_type, cx - 4, cy + 3);
    let (sh_x, sh_y) = find_walkable_near(seed, terrain_type, cx + 3, cy - 3);
    let (rb1_x, rb1_y) = find_walkable_near(seed, terrain_type, cx - 1, cy - 3);
    let (rb2_x, rb2_y) = find_walkable_near(seed, terrain_type, cx + 5, cy - 2);

    let mut rng = rand::thread_rng();

    // Two extra generative villagers (1 explicit Female + 1 explicit Male) with full metadata!
    let gen1_first = FEMALE_NAMES[rng.gen_range(0..FEMALE_NAMES.len())];
    let gen1_fam = FAMILY_NAMES[rng.gen_range(0..FAMILY_NAMES.len())];
    let (g1_fav, g1_fav_name) = FAV_GIFTS[rng.gen_range(0..FAV_GIFTS.len())];
    let (g1_job, g1_act) = JOBS[0]; // Petani

    let gen2_first = MALE_NAMES[rng.gen_range(0..MALE_NAMES.len())];
    let gen2_fam = FAMILY_NAMES[rng.gen_range(0..FAMILY_NAMES.len())];
    let (g2_fav, g2_fav_name) = FAV_GIFTS[rng.gen_range(0..FAV_GIFTS.len())];
    let (g2_job, g2_act) = JOBS[1]; // Penebang Kayu

    let mut list = vec![
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_maya",
                "Maya Lestari",
                "Lestari",
                "Ceria",
                "Penjual Bunga",
                "Merawat bunga liar di taman desa",
                "flower",
                "Bunga Liar",
                "npc_maya",
                plaza_x - 6,
                plaza_y - 3,
                garden_x,
                garden_y,
                plaza_x,
                plaza_y,
                vec![
                    "Selamat pagi! Bunga liar di dekat kebun desa lagi mekar indah banget hari ini.".to_string(),
                    "Aku paling suka diberi Bunga Liar! Sore nanti biasanya aku santai di alun-alun.".to_string(),
                    "Senang melihat tetangga baru di Pinenova!".to_string(),
                ],
            ).with_metadata("Perempuan", 22, Some("Aman"), Some("Kata-Kata Afirmasi"));
            n.home_name = "Rumah Maya Lestari".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_bram",
                "Bram Wijaya",
                "Wijaya",
                "Pekerja Keras",
                "Pandai Besi",
                "Menempa alat di bengkel desa",
                "iron_ore",
                "Biji Besi",
                "npc_bram",
                plaza_x + 6,
                plaza_y - 3,
                plaza_x + 6,
                plaza_y - 3,
                plaza_x,
                plaza_y,
                vec![
                    "Hei! Di atas gunung ada batu Biji Besi yang bagus banget buat ditempa di bengkelku.".to_string(),
                    "Pagi sampai sore aku kerja di bengkel, sore baru kumpul di dekat sumur desa.".to_string(),
                    "Kerja keras di pagi hari bikin sore terasa jauh lebih nikmat!".to_string(),
                ],
            ).with_metadata("Laki-laki", 27, Some("Menghindar"), Some("Tindakan Melayani"));
            n.home_name = "Rumah Bram Wijaya".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_darma",
                "Kakek Darma",
                "Wirawan",
                "Penyayang",
                "Peternak Tua",
                "Mengurus peternakan lama & menemani Surya",
                "bread",
                "Roti Hangat",
                "npc_darma",
                2,
                0,
                -2,
                1,
                0,
                1,
                vec![
                    "Ah, kamu sudah bangun nak? Jangan sungkan, gubuk di sebelah sana sekarang rumahmu.".to_string(),
                    "Surya senang sekali akhirnya ada yang menemaninya lagi. Kakek sudah tak sekuat dulu...".to_string(),
                    "Kalau halaman ini kembali hijau dan ramai, hati tua kakek sudah lebih dari bahagia.".to_string(),
                ],
            ).with_metadata("Laki-laki", 71, Some("Aman"), Some("Waktu Berkualitas"));
            n.home_name = "Rumah Kakek Darma".to_string();
            // Special family bond from the opening story: 4 Hearts ("Keluarga"), grows up to 10/10 Hearts as Family!
            n.relationship_points = 400;
            n.relationship_status = "Keluarga".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_oren",
                "Kakek Oren",
                "Santoso",
                "Bijaksana",
                "Kepala Desa",
                "Mengawasi alun-alun & warga desa",
                "berry_jam",
                "Selai Beri",
                "npc_oren",
                plaza_x - 6,
                plaza_y + 6,
                plaza_x,
                plaza_y,
                plaza_x,
                plaza_y,
                vec![
                    "Haha, selamat datang di desa Pinenova, nak! Sumur di alun-alun ini jantung desa kita.".to_string(),
                    "Kalau butuh benih atau menjual hasil panen, mampir ke Koperasi Desa milik Ibu Ratna (buka 08:00 - 18:00)!".to_string(),
                    "Selai Beri buatan sendiri itu favoritku di sore hari!".to_string(),
                ],
            ).with_metadata("Laki-laki", 62, Some("Aman"), Some("Waktu Berkualitas"));
            n.home_name = "Rumah Kakek Oren".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_dokter_sari",
                "Dokter Sari",
                "Kusuma",
                "Penyayang",
                "Dokter Klinik",
                "Melayani pengobatan, cek kehamilan & persalinan di Klinik Desa",
                "flower",
                "Bunga Liar",
                "npc_dokter",
                11,
                -3,
                11,
                -3,
                11,
                -3,
                vec![
                    "Halo! Aku Dokter Sari di Klinik Desa Lembah Pinus. Kalau kamu sakit atau pasanganmu mual/mau melahirkan, datanglah ke Klinik!".to_string(),
                    "Tips Suami Siaga: saat istri hamil, sabar menghadapi mual, penuhi ngidamnya, dan sering beri pelukan hangat ya!".to_string(),
                ],
            ).with_metadata("Perempuan", 31, Some("Aman"), Some("Tindakan Melayani"));
            n.home_name = "Klinik Desa Lembah Pinus".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_ratna_shop",
                "Ibu Ratna",
                "Sari",
                "Ramah",
                "Penjaga Koperasi",
                "Melayani jual-beli di Koperasi Desa (08:00-18:00)",
                "apple",
                "Apel Hutan",
                "npc_ratna",
                plaza_x + 6,
                plaza_y + 6,
                plaza_x + 6,
                plaza_y + 6,
                plaza_x + 6,
                plaza_y + 6,
                vec![
                    "Selamat datang di Koperasi Desa Lembah Pinus! Kami buka setiap hari pukul 08:00 - 18:00.".to_string(),
                    "Kami menyediakan benih gandum, stroberi, roti hangat, dan membeli hasil panen serta ikanmu!".to_string(),
                    "Kalau malam koperasi tutup ya nak, mampir lagi besok pagi!".to_string(),
                ],
            ).with_metadata("Perempuan", 38, Some("Aman"), Some("Tindakan Melayani"));
            n.home_name = "Koperasi Desa".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_gen_1",
                &format!("{} {}", gen1_first, gen1_fam),
                gen1_fam,
                TRAITS[rng.gen_range(0..TRAITS.len())],
                g1_job,
                g1_act,
                g1_fav,
                g1_fav_name,
                "npc_sinta",
                gx,
                gy,
                garden_x,
                garden_y,
                plaza_x,
                plaza_y,
                vec![
                    format!("Halo! Aku {} {}, seorang {} di desa ini.", gen1_first, gen1_fam, g1_job),
                    format!("Kalau kamu punya {}, itu favoritku lho!", g1_fav_name),
                    "Suasana desa Pinenova benar-benar damai ya!".to_string(),
                ],
            ).with_metadata("Perempuan", rng.gen_range(20..=29), None, None);
            n.home_x = plaza_x - 5;
            n.home_y = plaza_y - 2;
            n.home_name = "Rumah Maya Lestari".to_string();
            n
        },
        {
            let mut n = NpcData::new_villager_with_job(
                "npc_gen_2",
                &format!("{} {}", gen2_first, gen2_fam),
                gen2_fam,
                TRAITS[rng.gen_range(0..TRAITS.len())],
                g2_job,
                g2_act,
                g2_fav,
                g2_fav_name,
                "skin_blacksmith",
                hx,
                hy,
                plaza_x - 8,
                plaza_y + 4,
                plaza_x,
                plaza_y,
                vec![
                    format!("Hai! Aku {} {}, kerjaku sebagai {}.", gen2_first, gen2_fam, g2_job),
                    format!("Aku suka sekali {}.", g2_fav_name),
                    "Semoga kita bisa jadi sahabat baik di desa ini!".to_string(),
                ],
            ).with_metadata("Laki-laki", rng.gen_range(21..=32), None, None);
            n.home_x = plaza_x + 5;
            n.home_y = plaza_y - 2;
            n.home_name = "Rumah Bram Wijaya".to_string();
            n
        },
        // Village Children (Boy & Girl) who play around the village plaza and return to their family homes at dusk!
        {
            let mut kid = NpcData::new_villager_with_job(
                "npc_kid_bima",
                "Bima Santoso",
                "Santoso",
                "Ceria",
                "Anak Desa",
                "Bermain kejar-kejaran di alun-alun desa",
                "apple",
                "Apel Hutan",
                "npc_bima",
                plaza_x - 1,
                plaza_y + 2,
                plaza_x,
                plaza_y + 1,
                plaza_x - 2,
                plaza_y + 2,
                vec![
                    "Kakak! Lihat deh aku bisa lari kenceng banget keliling sumur desa!".to_string(),
                    "Kakek Oren bilang kalau sudah maghrib aku harus cepat pulang ke rumah.".to_string(),
                    "Kalau kakak punya Apel Hutan, bagi satu dong kak! Hehe!".to_string(),
                ],
            ).with_metadata("Laki-laki", 8, Some("Aman"), Some("Waktu Berkualitas"));
            kid.age_stage = "child".to_string();
            kid.home_x = plaza_x - 5;
            kid.home_y = plaza_y + 6;
            kid.home_name = "Rumah Kakek Oren".to_string();
            kid
        },
        {
            let mut kid = NpcData::new_villager_with_job(
                "npc_kid_nala",
                "Nala Lestari",
                "Lestari",
                "Ramah",
                "Anak Desa",
                "Memetik bunga & bermain di taman desa",
                "flower",
                "Bunga Liar",
                "npc_nala",
                plaza_x + 1,
                plaza_y + 2,
                garden_x - 1,
                garden_y + 1,
                plaza_x + 1,
                plaza_y + 1,
                vec![
                    "Hai kakak perantau! Aku Nala, adik sepupunya Kak Maya!".to_string(),
                    "Aku suka sekali lihat kuda Surya di peternakan Kakek Darma!".to_string(),
                    "Bunga liar di dekat kebun desa wangi banget lho kak!".to_string(),
                ],
            ).with_metadata("Perempuan", 7, Some("Aman"), Some("Kata-Kata Afirmasi"));
            kid.age_stage = "child".to_string();
            kid.home_x = plaza_x - 5;
            kid.home_y = plaza_y - 2;
            kid.home_name = "Rumah Maya Lestari".to_string();
            kid
        },
    ];

    // Spawn any custom NPCs from enabled Mod Add-Ons right in the Starter Village (with explicit JSON metadata!)
    for (idx, m_npc) in crate::game::mods::get_mod_npcs().into_iter().enumerate() {
        let (nx, ny) = find_walkable_near(seed, terrain_type, plaza_x - 2 + (idx as i32 * 2), plaza_y + 2);
        list.push(
            NpcData::new_villager_with_job(
                &m_npc.npc_id,
                &m_npc.name,
                &m_npc.family_name,
                &m_npc.trait_name,
                &m_npc.job,
                &m_npc.work_activity,
                &m_npc.favorite_gift,
                &m_npc.favorite_gift_name,
                &m_npc.sprite_key,
                nx,
                ny,
                garden_x,
                garden_y,
                plaza_x,
                plaza_y,
                m_npc.dialogue,
            )
            .with_metadata(
                &m_npc.gender,
                m_npc.age_years,
                Some(&m_npc.attachment_style),
                Some(&m_npc.love_language),
            ),
        );
    }

    // Loyal Ranch Horse "Surya" right beside your starter cabin inside the fenced compound!
    list.push(NpcData::new_animal(
        "animal_horse_surya",
        "Surya (Kuda)",
        "animal_horse",
        -4,
        1,
        vec![
            "*Surya meringkik hangat dan menyandarkan kepalanya ke bahumu* 🐴♥".into(),
            "*Surya mengibas ekornya dengan semangat melihatmu merawat peternakan!* 🐴✨".into(),
        ],
    ));

    // Farm, meadow & village companion animals (cats & dogs ONLY live in villages/cities!)
    list.push(NpcData::new_animal("animal_chicken_1", "Ayam", "animal_chicken", c1x, c1y, vec!["Petok petok~ ♥".into()]));
    list.push(NpcData::new_animal("animal_chicken_2", "Ayam", "animal_chicken", c2x, c2y, vec!["Kukuru~ ♥".into()]));
    list.push(NpcData::new_animal("animal_cow_1", "Sapi", "animal_cow", cow_x, cow_y, vec!["Moooo~ ♥".into()]));
    list.push(NpcData::new_animal("animal_sheep_1", "Domba", "animal_sheep", sh_x, sh_y, vec!["Mbeee~ ♥".into()]));
    list.push(NpcData::new_animal("animal_goat_1", "Kambing", "animal_goat", sh_x + 2, sh_y, vec!["Mbekk~ 🐐♥".into()]));
    list.push(NpcData::new_animal("animal_duck_1", "Bebek", "animal_duck", c1x - 2, c1y + 1, vec!["Kwek kwek~ 🦆♥".into()]));
    list.push(NpcData::new_animal("animal_bird_1", "Burung Biru", "animal_bird", cx - 2, cy - 3, vec!["Cuit cuit~ 🐦✨".into()]));
    list.push(NpcData::new_animal("animal_rabbit_1", "Kelinci", "animal_rabbit", rb1_x, rb1_y, vec!["*lompat senang* ♥".into()]));
    list.push(NpcData::new_animal("animal_rabbit_2", "Kelinci", "animal_rabbit", rb2_x, rb2_y, vec!["*telinga bergerak lucu* ♥".into()]));
    let (cat_x, cat_y) = find_walkable_near(seed, terrain_type, cx - 1, cy + 2);
    let mut v_cat = NpcData::new_animal("animal_cat_village", "Kucing Desa", "animal_cat", cat_x, cat_y, vec!["Meow~ *menggesek kaki hangat* 🐱♥".into(), "*tidur siang di halaman desa* 🐱".into()]);
    v_cat.is_tamed = true;
    list.push(v_cat);
    let (dog_x, dog_y) = find_walkable_near(seed, terrain_type, cx + 2, cy + 2);
    let mut v_dog = NpcData::new_animal("animal_dog_village", "Anjing Desa", "animal_dog", dog_x, dog_y, vec!["Guk guk! *setia menjaga desa* 🐶♥".into()]);
    v_dog.is_tamed = true;
    list.push(v_dog);

    // Bouncy Slime Mobs roaming the forest outskirts (defeat with Sword for Slime Gel & Gold!)
    for (idx, (ox, oy)) in [(-9, -7), (10, 8), (-8, 9)].iter().enumerate() {
        let (sx, sy) = find_walkable_near(seed, terrain_type, cx + ox, cy + oy);
        let mut slime = NpcData::new_animal(
            &format!("mob_slime_{}", idx + 1),
            "Slime Hijau",
            "mob_slime",
            sx,
            sy,
            vec!["*boing boing* (Gunakan Pedang untuk melawannya!)".into()],
        );
        slime.definition_id = "character.mob.slime".to_string();
        slime.relationship_status = "Monster".to_string();
        list.push(slime);
    }

    list
}

/// O(1) Smart Wildlife Respawn & Despawn Ecosystem (called once every ~8 seconds):
/// - Despawns untamed wild animals beyond 40 tiles from player to keep active entity count strictly bounded.
/// - Maintains up to `WILD_MOB_CAP` (12) wild animals/mobs in the 12..24 tile ring around player.
/// - Tamed livestock (`is_tamed == true`) NEVER despawn!
pub fn tick_wildlife_ecosystem(
    npcs: &mut Vec<NpcData>,
    player_x: i32,
    player_y: i32,
    seed: u32,
    terrain_type: &str,
    structure_type: &str,
    world_w: i32,
    world_h: i32,
    current_hour: f32,
    spawn_seq: &mut u32,
) {
    const WILD_MOB_CAP: usize = 12;
    const DESPAWN_RADIUS: i32 = 40;

    // 1. O(K) despawn of far untamed wild animals (K <= ~50 active entities, independent of world size!)
    npcs.retain(|n| {
        if !n.is_animal || n.is_tamed || n.entity_id == "animal_horse_kakek" {
            return true;
        }
        let dist = (n.x - player_x).abs().max((n.y - player_y).abs());
        dist <= DESPAWN_RADIUS
    });

    // 2. Count current wild animals near player
    let wild_count = npcs
        .iter()
        .filter(|n| n.is_animal && !n.is_tamed)
        .count();

    if wild_count >= WILD_MOB_CAP {
        return;
    }

    // 3. O(1) single-ring probe (at most 5 attempts) to spawn 1 biome-appropriate animal outside immediate view
    let mut rng = rand::thread_rng();
    let is_night = current_hour >= 20.0 || current_hour < 5.0;

    for _ in 0..5 {
        let angle: f32 = rng.gen_range(0.0..std::f32::consts::TAU);
        let dist: f32 = rng.gen_range(12.0..23.0);
        let sx = player_x + (angle.cos() * dist).round() as i32;
        let sy = player_y + (angle.sin() * dist).round() as i32;

        if !infinite::is_within_world_bounds(sx, sy, world_w, world_h) {
            continue;
        }
        let tile = infinite::sample_base_tile_for_mode(seed, terrain_type, structure_type, sx, sy);
        if !tile.is_walkable() {
            continue;
        }

        *spawn_seq = spawn_seq.wrapping_add(1);
        let id_num = *spawn_seq;

        let mob = if is_night && rng.gen_bool(0.50) {
            let n_roll: f32 = rng.gen();
            if n_roll < 0.34 {
                let mut slime = NpcData::new_animal(
                    &format!("wild_slime_{}", id_num),
                    "Slime Malam",
                    "mob_slime",
                    sx,
                    sy,
                    vec!["*boing boing* (Tertarik pada cahaya obor & hujan!)".into()],
                );
                slime.definition_id = "character.mob.slime".to_string();
                slime.relationship_status = "Monster".to_string();
                slime
            } else if n_roll < 0.60 {
                let mut wolf = NpcData::new_animal(
                    &format!("wild_wolf_{}", id_num),
                    "Serigala Rimba",
                    "mob_wolf",
                    sx,
                    sy,
                    vec!["*geraman pelan* 🐺 (Takut pada Api Unggun & Obor!)".into()],
                );
                wolf.definition_id = "character.mob.wolf".to_string();
                wolf.relationship_status = "Monster".to_string();
                wolf
            } else if n_roll < 0.82 {
                let mut owl = NpcData::new_animal(
                    &format!("wild_owl_{}", id_num),
                    "Burung Hantu",
                    "animal_owl",
                    sx,
                    sy,
                    vec!["Huuu~ huuu~ 🦉 (Aktif di malam hari, tidur saat siang!)".into()],
                );
                owl.relationship_status = "Hewan Malam".to_string();
                owl
            } else {
                let mut wisp = NpcData::new_animal(
                    &format!("wild_wisp_{}", id_num),
                    "Roh Hutan (Wisp)",
                    "mob_wisp",
                    sx,
                    sy,
                    vec!["✨ *melayang lembut menuntun ke tambang besi / peti*".into()],
                );
                wisp.definition_id = "character.mob.wisp".to_string();
                wisp.relationship_status = "Roh Alam".to_string();
                wisp
            }
        } else {
            let roll: f32 = rng.gen();
            let (name, sprite, sound) = if roll < 0.16 {
                ("Sapi Liar", "animal_cow", "Moooo~ 🐮 (Beri Gandum untuk menjinakkan & membiakkan!)")
            } else if roll < 0.30 {
                ("Domba Liar", "animal_sheep", "Mbeee~ 🐑 (Beri Gandum atau cukur wolnya!)")
            } else if roll < 0.42 {
                ("Kambing Gunung", "animal_goat", "Mbekk~ 🐐 (Beri Gandum untuk susu segar!)")
            } else if roll < 0.56 {
                ("Ayam Hutan", "animal_chicken", "Petok petok~ 🐔 (Beri Benih Gandum untuk beternak!)")
            } else if roll < 0.67 {
                ("Bebek Liar", "animal_duck", "Kwek kwek~ 🦆 (Suka Benih Gandum!)")
            } else if roll < 0.78 {
                ("Burung Biru", "animal_bird", "Cuit cuit~ 🐦✨")
            } else if roll < 0.87 {
                ("Kelinci Liar", "animal_rabbit", "*lompat lincah* 🐰 (Suka Beri Segar!)")
            } else if roll < 0.92 {
                ("Rubah Rimba", "animal_fox", "Yip~ 🦊 (Lincah & suka Beri Segar!)")
            } else if roll < 0.97 {
                ("Rusa Hutan", "animal_deer", "*rusa anggun mengendus angin* 🦌✨ (Suka Apel Hutan!)")
            } else {
                ("Kuda Liar", "animal_horse", "Hiiii~ 🐴 (Suka Apel Hutan!)")
            };
            NpcData::new_animal(
                &format!("wild_{}_{}", NpcData::species_from_key(sprite), id_num),
                name,
                sprite,
                sx,
                sy,
                vec![sound.to_string()],
            )
        };

        npcs.push(mob);
        break;
    }
}

/// O(1) Ambient Social Chatter (called once every ~12 seconds):
/// Finds at most 1 pair of nearby outdoor villagers within player's view (<= 14 tiles) who are
/// within 3 tiles of each other, turns them to face each other, and triggers a short, lively
/// 2-way bubble chat reacting to weather, Festival Lampion, or the player's life!
pub fn tick_ambient_social_chatter(
    npcs: &mut [NpcData],
    player_x: i32,
    player_y: i32,
    weather: &str,
    current_hour: f32,
    current_day: i32,
    player_sick: bool,
    player_mounted: bool,
) {
    let mut rng = rand::thread_rng();
    let is_fest = current_day > 0 && current_day % 7 == 0 && current_hour >= 16.0;
    let is_storm = weather == "storm";
    let is_rain = weather == "rain" || is_storm;
    let is_breeze = weather == "breeze";
    let player_holding_hands = npcs.iter().any(|n| !n.is_animal && n.following_player);
    let player_married_name: Option<String> = npcs
        .iter()
        .find(|n| n.spouse_id.as_deref() == Some("player"))
        .map(|n| n.name.clone());

    let mut pair: Option<(usize, usize)> = None;
    for i in 0..npcs.len() {
        let a = &npcs[i];
        if a.is_animal || a.is_indoors || a.following_player || a.greet_cooldown > 2.0 {
            continue;
        }
        if (a.x - player_x).abs() > 14 || (a.y - player_y).abs() > 14 {
            continue;
        }
        for j in (i + 1)..npcs.len() {
            let b = &npcs[j];
            if b.is_animal || b.is_indoors || b.following_player || b.greet_cooldown > 2.0 {
                continue;
            }
            if (a.x - b.x).abs() <= 3 && (a.y - b.y).abs() <= 3 {
                pair = Some((i, j));
                break;
            }
        }
        if pair.is_some() {
            break;
        }
    }

    if let Some((i, j)) = pair {
        let (ax, ay) = (npcs[i].x, npcs[i].y);
        let (bx, by) = (npcs[j].x, npcs[j].y);
        npcs[i].face_towards(bx, by);
        npcs[j].face_towards(ax, ay);
        npcs[i].pause_timer = 3.5;
        npcs[j].pause_timer = 3.5;
        npcs[i].greet_cooldown = 26.0;
        npcs[j].greet_cooldown = 26.0;

        let (line_a, line_b) = if is_fest {
            (
                "Indah banget lampion malam ini! Ayo lihat ke alun-alun! 🏮".to_string(),
                "Iya! Suasana Festival Lampion selalu bikin hangat hati ✨".to_string(),
            )
        } else if is_storm {
            (
                "Petirnya kencang sekali! Ayo cepat masuk rumah sebelum makin deras! ⛈️".to_string(),
                "Iya, serem banget anginnya! Semoga tanaman warga aman semua.".to_string(),
            )
        } else if is_rain {
            let rain_pairs = [
                ("Untung aku bawa payung! Hujannya bikin udara jadi adem ya ☂️", "Iya, tapi jalanan agak licin, hati-hati ya!"),
                ("Duh, jemuranku di rumah belum diangkat nih! 🌧️", "Wah cepat pulang gih, nanti basah kuyup semua!"),
                ("Hujan begini paling nikmat minum teh hangat di rumah ☕", "Setuju banget! Kebun juga jadi nggak perlu disiram hari ini."),
            ];
            let (la, lb) = rain_pairs[rng.gen_range(0..rain_pairs.len())];
            (la.to_string(), lb.to_string())
        } else if is_breeze {
            (
                "Angin sakuranya lembut banget hari ini, bikin hati tenang 🌸".to_string(),
                "Benar, rasanya pengen duduk santai lama-lama di taman!".to_string(),
            )
        } else if (5.5..8.5).contains(&current_hour) {
            (
                "Selamat pagi! Udara subuh masih segar banget ya ☀️".to_string(),
                "Pagi! Aku baru habis ngopi biar semangat kerja hari ini 😊".to_string(),
            )
        } else if (11.5..14.5).contains(&current_hour) {
            (
                "Matahari siang ini lumayan terik ya, mulai lapar nih...".to_string(),
                "Sama! Habis ini istirahat makan siang sebentar yuk.".to_string(),
            )
        } else if (16.2..18.5).contains(&current_hour) {
            (
                "Langit senjanya cantik banget sore ini, hangat warnanya 🌅".to_string(),
                "Iya, capek kerja seharian rasanya langsung hilang lihat senja.".to_string(),
            )
        } else if current_hour >= 18.5 {
            (
                "Sudah mulai malam, waktunya pulang ketemu keluarga di rumah 🌙".to_string(),
                "Hati-hati di jalan ya, jangan sampai kemalaman di luar!".to_string(),
            )
        } else if let Some(sp_name) = player_married_name.filter(|_| rng.gen_bool(0.3)) {
            (
                format!("Senang lihat {} makin bahagia setelah menikah ya ♥", sp_name),
                "Iya! Semoga rumah tangga mereka langgeng terus di sini!".to_string(),
            )
        } else {
            let exchanges = [
                ("Panen sayur dan buah warga hari ini kelihatannya subur banget!", "Setuju, Koperasi Desa juga lagi ramai pembeli hari ini."),
                ("Cuaca cerah begini paling enak jalan santai di taman.", "Haha iya, anginnya sejuk banget hari ini!"),
                ("Kabar keluargamu gimana hari ini?", "Alhamdulillah sehat semua, makasih sudah tanya 😊"),
            ];
            let (la, lb) = exchanges[rng.gen_range(0..exchanges.len())];
            (la.to_string(), lb.to_string())
        };

        npcs[i].trigger_reaction("wave", line_a, 4.2);
        npcs[j].trigger_reaction("happy", line_b, 4.6);
        return;
    }

    // Solo Human Psychological Awareness: nearby villager reacts spontaneously to live events, weather, or time!
    if let Some(idx) = npcs.iter().position(|n| {
        !n.is_animal
            && !n.is_indoors
            && !n.following_player
            && n.greet_cooldown <= 1.0
            && (n.x - player_x).abs() <= 7
            && (n.y - player_y).abs() <= 7
    }) {
        let mut reaction: Option<(&str, String)> = None;
        if player_sick && rng.gen_bool(0.75) {
            reaction = Some(("!", "Wajahmu pucat banget! Cepat periksa ke Klinik Dokter Sari ya! 🏥".to_string()));
        } else if player_holding_hands && rng.gen_bool(0.55) {
            reaction = Some(("heart", "Aww, manis banget kalian jalan berdua bergandengan tangan! 💕".to_string()));
        } else if player_mounted && rng.gen_bool(0.50) {
            reaction = Some(("sparkle", "Wah, keren tunggangannya! Hati-hati pelan-pelan di jalan desa ya!".to_string()));
        } else if is_storm {
            reaction = Some(("!", "Brrr, petirnya kencang! Aku harus cepat-cepat berteduh ke rumah! ⛈️".to_string()));
        } else if is_rain && npcs[idx].eco_state == "umbrella" && rng.gen_bool(0.55) {
            reaction = Some(("happy", "Untung sedia payung sebelum hujan... suara rintiknya bikin tenang ☂️".to_string()));
        } else if is_rain && npcs[idx].eco_state == "shelter_home" && rng.gen_bool(0.65) {
            reaction = Some(("!", "Aduh hujan! Cepat pulang dulu sebelum basah kuyup & masuk angin 🌧️".to_string()));
        } else if (16.5..18.5).contains(&current_hour) && rng.gen_bool(0.4) {
            reaction = Some(("sparkle", "Senja sore ini bikin rindu rumah... saatnya santai sebentar 🌅".to_string()));
        } else if (current_hour >= 21.0 || current_hour < 5.0) && rng.gen_bool(0.5) {
            reaction = Some(("!", "Lho, kamu masih keliling larut malam? Jangan lupa istirahat ya! 🌙".to_string()));
        }

        if let Some((emote, msg)) = reaction {
            npcs[idx].face_towards(player_x, player_y);
            npcs[idx].greet_cooldown = 28.0;
            npcs[idx].trigger_reaction(emote, msg, 4.4);
        }
    }
}

#[cfg(test)]
mod wildlife_tests {
    use super::*;

    #[test]
    fn test_wildlife_ecosystem_respects_cap_and_preserves_tamed() {
        let mut npcs = Vec::new();
        let mut tamed_cow = NpcData::new_animal("tamed_1", "Sapi Ternak", "animal_cow", 200, 200, vec![]);
        tamed_cow.is_tamed = true;
        npcs.push(tamed_cow);

        let far_wild = NpcData::new_animal("far_1", "Ayam Liar", "animal_chicken", 200, 200, vec![]);
        npcs.push(far_wild);

        let mut seq = 0u32;
        for _ in 0..25 {
            tick_wildlife_ecosystem(&mut npcs, 0, 0, 42, "forest", "Village", 0, 0, 12.0, &mut seq);
        }

        // Far untamed animal must despawn, tamed cow must survive, wild count <= 12
        assert!(npcs.iter().any(|n| n.entity_id == "tamed_1"));
        assert!(!npcs.iter().any(|n| n.entity_id == "far_1"));
        let wild_count = npcs.iter().filter(|n| n.is_animal && !n.is_tamed).count();
        assert!(wild_count <= 12);
    }
}
