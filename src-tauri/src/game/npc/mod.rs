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
    #[serde(skip)]
    pub greet_cooldown: f32,
    #[serde(skip)]
    pub emote_timer: f32,
    #[serde(skip)]
    pub move_timer: f32,
    #[serde(skip)]
    pub pause_timer: f32,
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
            greet_cooldown: 2.0,
            emote_timer: 0.0,
            move_timer: 0.4,
            pause_timer: 1.0,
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
        a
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
        let sprite = if is_female { "npc_maya" } else { "npc_bram" };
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
        if self.intimacy < 30.0 || self.commitment < 30.0 {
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
        self.days_since_talked = 0;
        if self.intimacy >= 40.0 && self.commitment >= 40.0 {
            self.crisis_days = 0;
        }
        self.recompute_mood();
        matched
    }

    /// Generates a fresh, emotionally meaningful Partner Desire / Mini-Quest!
    pub fn roll_partner_desire(&mut self) {
        if !self.is_romantic_partner() {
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
    pub fn add_affinity(&mut self, delta: i32) {
        self.relationship_points = (self.relationship_points + delta).clamp(0, 1000);
        if self.is_animal
            || self.relationship_status == "Pacar"
            || self.relationship_status == "Pasangan"
            || self.relationship_status == "Anak"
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
        if self.is_animal {
            let line = self.dialogue.get(self.dialogue_idx % self.dialogue.len().max(1))
                .cloned()
                .unwrap_or_else(|| "♥".to_string());
            self.dialogue_idx += 1;
            return line;
        }

        // Contextual lines for Pacar / Pasangan / Anak
        if self.relationship_status == "Pasangan" {
            let lines = [
                "Selamat pagi sayang! Jangan lupa makan kalau lapar ya ♥",
                "Aku bahagia sekali bisa membangun keluarga bersamamu di Pinenova ♥",
                "Hati-hati di hutan ya, aku selalu menunggu di desa ♥",
            ];
            let line = lines[self.dialogue_idx % lines.len()];
            self.dialogue_idx += 1;
            return line.to_string();
        }
        if self.relationship_status == "Pacar" {
            let lines = [
                "Hehe, senang banget bisa jalan bareng kamu hari ini ♥",
                "Menurutmu desa ini makin indah kalau kita bersama nggak? ♥",
                "Kamu selalu bikin hariku cerah! ♥",
            ];
            let line = lines[self.dialogue_idx % lines.len()];
            self.dialogue_idx += 1;
            return line.to_string();
        }

        if self.dialogue.is_empty() {
            return format!("Halo! Aku {}, hari yang indah di Pinenova.", self.name);
        }
        let line = self.dialogue[self.dialogue_idx % self.dialogue.len()].clone();
        self.dialogue_idx = (self.dialogue_idx + 1) % self.dialogue.len();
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
    pub fn tick(
        &mut self,
        dt: f32,
        current_hour: f32,
        seed: u32,
        terrain_type: &str,
        player_pos: (i32, i32),
        held_item_id: Option<&str>,
        other_positions: &[(i32, i32)],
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
                if (nx, ny) == player_pos || other_positions.contains(&(nx, ny)) {
                    continue;
                }
                if infinite::sample_base_tile(seed, terrain_type, nx, ny).is_walkable() {
                    self.x = nx;
                    self.y = ny;
                    self.direction = dir.to_string();
                    self.state = "walking".to_string();
                    return;
                }
            }
            return;
        }

        // Smart Player-Aware Social AI: notice player within 3 tiles, face them, react by relationship tier!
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
                            let lines = [
                                "Hei sahabat! Gimana kabarmu hari ini? 😊",
                                "Wah kebetulan ketemu! Semangat terus ya di Pinenova!",
                                "Kalau butuh teman ngobrol, aku selalu di sini lho! 😊",
                            ];
                            self.trigger_reaction("happy", lines[rng.gen_range(0..lines.len())], 3.8);
                        }
                        "Teman" => {
                            let lines = [
                                "Halo! Cuaca Pinenova enak banget hari ini ya 👋",
                                "Hei! Lagi sibuk berkebun atau bertualang nih?",
                            ];
                            self.trigger_reaction("wave", lines[rng.gen_range(0..lines.len())], 3.5);
                        }
                        _ => {
                            let lines = [
                                "Halo, salam kenal! Selamat datang di desa kami 👋",
                                "Permisi, kamu tetangga baru ya?",
                            ];
                            self.trigger_reaction("wave", lines[rng.gen_range(0..lines.len())], 3.2);
                        }
                    }
                }
            }
        }

        let max_coord = WORLD_BORDER - 2;
        if !self.schedule.is_empty() {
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

        if self.pause_timer > 0.0 {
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
        self.move_timer = if self.age_stage == "child" { 0.36 } else { 0.45 };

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
        } else {
            if dy > 0 { candidates.push((0, 1, "south")); }
            else if dy < 0 { candidates.push((0, -1, "north")); }
            if dx > 0 { candidates.push((1, 0, "east")); }
            else if dx < 0 { candidates.push((-1, 0, "west")); }
        }

        let mut moved = false;
        for (sx, sy, dir) in candidates {
            let nx = self.x + sx;
            let ny = self.y + sy;
            if nx.abs() > max_coord || ny.abs() > max_coord {
                continue;
            }
            if !infinite::sample_base_tile(seed, terrain_type, nx, ny).is_walkable() {
                continue;
            }
            if (nx, ny) == player_pos || other_positions.contains(&(nx, ny)) {
                continue;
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
            self.pause_timer = rng.gen_range(1.0..2.5);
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

    // 1. Age up villagers & children + Daily Relationship Psychology Simulation for Pacar / Pasangan!
    for npc in npcs.iter_mut() {
        if npc.is_animal {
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
        if npc.age_stage == "child" && npc.age_days >= 6 {
            npc.age_stage = "adult".to_string();
            npc.age_years = 18;
            news.push(format!("🎂 {} kini sudah tumbuh dewasa (18 thn)!", npc.name));
        }
    }

    let villager_count = npcs.iter().filter(|n| !n.is_animal).count();

    // 2. Autonomous NPC-NPC marriage (only for NPCs not dating/married to the player)
    let singles: Vec<usize> = npcs
        .iter()
        .enumerate()
        .filter(|(_, n)| {
            !n.is_animal
                && n.age_stage == "adult"
                && n.spouse_id.is_none()
                && n.relationship_status != "Pacar"
                && n.relationship_status != "Pasangan"
        })
        .map(|(i, _)| i)
        .collect();

    if singles.len() >= 2 && rng.gen_bool(0.35) {
        let a_idx = singles[0];
        let b_idx = singles[1];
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

        news.push(format!("💍 Kabar Desa: {} & {} resmi menikah!", a_name, b_name));
    }

    // 3. Autonomous NPC-NPC childbirth (capped so game stays super lightweight!)
    if villager_count < MAX_VILLAGERS {
        let mut newborn: Option<NpcData> = None;
        for i in 0..npcs.len() {
            if npcs[i].is_animal || npcs[i].children_count >= 2 {
                continue;
            }
            if let Some(sp_id) = npcs[i].spouse_id.clone() {
                if sp_id != "player" && npcs[i].days_married >= 2 && rng.gen_bool(0.4) {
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
        let (job, act) = JOBS[((sh >> 24) as usize) % JOBS.len()];
        let trait_name = TRAITS[((sh >> 32) as usize) % TRAITS.len()];
        let age_years = 19 + (((sh >> 40) % 24) as i32);
        let sprite = if is_female {
            "npc_maya"
        } else if age_years >= 40 {
            "npc_oren"
        } else {
            "npc_bram"
        };
        let (nx, ny) = find_walkable_near(seed, terrain_type, vx + (slot as i32 - 1) * 2, vy + 2);

        npcs.push(
            NpcData::new_villager_with_job(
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
            .with_metadata(gender, age_years, None, None),
        );
    }

    // 2 farm animals per discovered village
    let (ax1, ay1) = find_walkable_near(seed, terrain_type, vx - 3, vy + 3);
    let (ax2, ay2) = find_walkable_near(seed, terrain_type, vx + 3, vy + 3);
    let a1_id = format!("animal_{}_1", vtag);
    if !npcs.iter().any(|n| n.entity_id == a1_id) {
        npcs.push(NpcData::new_animal(&a1_id, "Ayam", "animal_chicken", ax1, ay1, vec!["Petok petok~ ♥".into()]));
    }
    let a2_id = format!("animal_{}_2", vtag);
    if !npcs.iter().any(|n| n.entity_id == a2_id) {
        npcs.push(NpcData::new_animal(&a2_id, "Domba", "animal_sheep", ax2, ay2, vec!["Mbeee~ ♥".into()]));
    }
}

/// Spawns starter villagers (plus 2 extra generatively named villagers!), Mod NPCs,
/// farm/meadow animals, and 3 forest slimes right around the Starter Village `(7, -6)` & spawn `(0, 0)`.
pub fn spawn_default_npcs(seed: u32, terrain_type: &str) -> Vec<NpcData> {
    let (cx, cy) = (0, 0);
    let (plaza_x, plaza_y) = infinite::region_village_center(seed, 0, 0).unwrap_or((7, -6));
    let garden_x = plaza_x + 5;
    let garden_y = plaza_y;

    let (mx, my) = find_walkable_near(seed, terrain_type, plaza_x - 1, plaza_y + 1);
    let (bx, by) = find_walkable_near(seed, terrain_type, plaza_x - 5, plaza_y - 4);
    let (ox, oy) = find_walkable_near(seed, terrain_type, plaza_x + 1, plaza_y + 1);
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
        NpcData::new_villager_with_job(
            "npc_maya",
            "Maya Lestari",
            "Lestari",
            "Ceria",
            "Penjual Bunga",
            "Merawat bunga liar di taman desa",
            "flower",
            "Bunga Liar",
            "npc_maya",
            mx,
            my,
            garden_x,
            garden_y,
            plaza_x,
            plaza_y,
            vec![
                "Selamat pagi! Bunga liar di dekat kebun desa lagi mekar indah banget hari ini.".to_string(),
                "Aku paling suka diberi Bunga Liar! Sore nanti biasanya aku santai di alun-alun.".to_string(),
                "Senang melihat tetangga baru di Pinenova!".to_string(),
            ],
        ).with_metadata("Perempuan", 22, Some("Aman"), Some("Kata-Kata Afirmasi")),
        NpcData::new_villager_with_job(
            "npc_bram",
            "Bram Wijaya",
            "Wijaya",
            "Pekerja Keras",
            "Pandai Besi",
            "Menempa alat di bengkel desa",
            "iron_ore",
            "Biji Besi",
            "npc_bram",
            bx,
            by,
            plaza_x - 5,
            plaza_y - 4,
            plaza_x,
            plaza_y,
            vec![
                "Hei! Di atas gunung ada batu Biji Besi yang bagus banget buat ditempa di bengkelku.".to_string(),
                "Pagi sampai sore aku kerja di bengkel, sore baru kumpul di dekat sumur desa.".to_string(),
                "Kerja keras di pagi hari bikin sore terasa jauh lebih nikmat!".to_string(),
            ],
        ).with_metadata("Laki-laki", 27, Some("Menghindar"), Some("Tindakan Melayani")),
        NpcData::new_villager_with_job(
            "npc_oren",
            "Kakek Oren",
            "Santoso",
            "Bijaksana",
            "Kepala Desa",
            "Mengawasi alun-alun & warga desa",
            "berry_jam",
            "Selai Beri",
            "npc_oren",
            ox,
            oy,
            plaza_x,
            plaza_y,
            plaza_x,
            plaza_y,
            vec![
                "Haha, selamat datang di desa Pinenova, nak! Sumur di alun-alun ini jantung desa kita.".to_string(),
                "Dunia ini tak terbatas ke segala arah! Jelajahi desa-desa baru di utara, selatan, barat, dan timur.".to_string(),
                "Selai Beri buatan sendiri itu favoritku di sore hari!".to_string(),
            ],
        ).with_metadata("Laki-laki", 62, Some("Aman"), Some("Waktu Berkualitas")),
        NpcData::new_villager_with_job(
            "npc_gen_1",
            &format!("{} {}", gen1_first, gen1_fam),
            gen1_fam,
            TRAITS[rng.gen_range(0..TRAITS.len())],
            g1_job,
            g1_act,
            g1_fav,
            g1_fav_name,
            "npc_maya",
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
        ).with_metadata("Perempuan", rng.gen_range(20..=29), None, None),
        NpcData::new_villager_with_job(
            "npc_gen_2",
            &format!("{} {}", gen2_first, gen2_fam),
            gen2_fam,
            TRAITS[rng.gen_range(0..TRAITS.len())],
            g2_job,
            g2_act,
            g2_fav,
            g2_fav_name,
            "npc_bram",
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
        ).with_metadata("Laki-laki", rng.gen_range(21..=32), None, None),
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

    // Farm & meadow animals
    list.push(NpcData::new_animal("animal_chicken_1", "Ayam", "animal_chicken", c1x, c1y, vec!["Petok petok~ ♥".into()]));
    list.push(NpcData::new_animal("animal_chicken_2", "Ayam", "animal_chicken", c2x, c2y, vec!["Kukuru~ ♥".into()]));
    list.push(NpcData::new_animal("animal_cow_1", "Sapi", "animal_cow", cow_x, cow_y, vec!["Moooo~ ♥".into()]));
    list.push(NpcData::new_animal("animal_sheep_1", "Domba", "animal_sheep", sh_x, sh_y, vec!["Mbeee~ ♥".into()]));
    list.push(NpcData::new_animal("animal_rabbit_1", "Kelinci", "animal_rabbit", rb1_x, rb1_y, vec!["*lompat senang* ♥".into()]));
    list.push(NpcData::new_animal("animal_rabbit_2", "Kelinci", "animal_rabbit", rb2_x, rb2_y, vec!["*telinga bergerak lucu* ♥".into()]));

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
