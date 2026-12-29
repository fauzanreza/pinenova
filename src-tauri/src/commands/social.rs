use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::inventory;
use crate::game::npc::{self, NpcData};
use crate::game::state::GameState;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct SocialActionResult {
    pub success: bool,
    pub message: String,
    pub npc_id: String,
    #[serde(default)]
    pub npc_name: String,
    #[serde(default)]
    pub npc_sprite: String,
    #[serde(default)]
    pub event_kind: String, // "" | "dating" | "marriage" | "child" | "hug" | "kiss" | "follow"
}

fn res_fail(npc_id: String, message: impl Into<String>) -> SocialActionResult {
    SocialActionResult {
        success: false,
        message: message.into(),
        npc_id,
        npc_name: String::new(),
        npc_sprite: String::new(),
        event_kind: String::new(),
    }
}

/// O(1) Event-Driven Real-World Jealousy & Betrayal Engine (Bowlby Attachment × Sternberg Pillars × Gottman Trust).
/// Triggered whenever the player flirts, hugs romantically, kisses, or dates another NPC while having existing partner(s).
/// - Partners with `polygamy_consent == true` do NOT feel betrayed!
/// - Partners without consent react proportionally to witness distance, attachment style, and severity (1..3).
fn apply_jealousy_consequences(
    npcs: &mut [NpcData],
    target_id: &str,
    target_name: &str,
    severity: u8,
    px: i32,
    py: i32,
) -> Option<String> {
    let mut alerts: Vec<String> = Vec::new();
    for other in npcs.iter_mut() {
        if other.is_animal || other.entity_id == target_id || !other.is_romantic_partner() {
            continue;
        }
        if other.polygamy_consent {
            // Consensual open/polygamous partner feels safe — no betrayal!
            continue;
        }

        let witnessed = (other.x - px).abs() <= 10 && (other.y - py).abs() <= 10;
        let witness_mult = if witnessed { 1.55 } else { 1.0 };
        let attach_mult = match other.attachment_style.as_str() {
            "Cemas" => 1.45,
            "Menghindar" => 0.85,
            _ => 1.0,
        };
        let mult = witness_mult * attach_mult;

        let (pts_drop, int_drop, com_drop, pas_drop, jeal_add) = match severity {
            1 => (35.0, 10.0, 9.0, 4.0, 20.0),   // Flirty hug with another adult
            2 => (95.0, 22.0, 26.0, 14.0, 44.0), // Kiss / secret dating with another adult
            _ => (160.0, 35.0, 40.0, 22.0, 65.0),
        };

        other.relationship_points = (other.relationship_points - (pts_drop * mult) as i32).max(0);
        other.intimacy = (other.intimacy - int_drop * mult).clamp(0.0, 100.0);
        other.commitment = (other.commitment - com_drop * mult).clamp(0.0, 100.0);
        other.passion = (other.passion - pas_drop * mult).clamp(0.0, 100.0);
        other.jealousy_level = (other.jealousy_level + jeal_add * mult).clamp(0.0, 100.0);
        other.following_player = false;
        if severity >= 2 {
            other.crisis_days += 1;
        }
        other.recompute_mood();

        // Autonomous Breakup / Divorce if betrayal crosses the breaking point!
        if other.jealousy_level >= 92.0 && other.commitment < 22.0 {
            let was_married = other.relationship_status == "Pasangan";
            other.relationship_status = "Kenalan".to_string();
            other.spouse_id = None;
            other.spouse_name = None;
            other.crisis_days = 0;
            let speech = if was_married {
                format!("Cukup! Aku tidak tahan lagi melihatmu bersama {}. Kita cerai!", target_name)
            } else {
                format!("Hatiku hancur... kalau kamu lebih memilih {}, kita putus saja.", target_name)
            };
            other.trigger_reaction("!", speech, 6.0);
            alerts.push(format!(
                "💔 {} tidak sanggup menahan cemburu & memilih {} denganmu!",
                other.name,
                if was_married { "BERCERAI" } else { "PUTUS" }
            ));
        } else {
            let speech = if witnessed {
                match other.attachment_style.as_str() {
                    "Cemas" => format!("Hei!! Kamu ngapain sama {} di depan mataku?! Hatiku sakit banget...", target_name),
                    "Menghindar" => format!("Oh... jadi begitu caramu di belakangku bersama {}. Aku butuh waktu sendiri.", target_name),
                    _ => format!("Tunggu dulu... aku melihatmu bersama {}. Kita perlu bicara jujur nanti.", target_name),
                }
            } else {
                format!("Aku dengar kabar kamu terlalu dekat dengan {}... jujur aku cemburu.", target_name)
            };
            other.trigger_reaction("!", speech, 5.0);
            alerts.push(format!(
                "💢 {} {} cemburu! (Hati & 3 Pilar turun • Cemburu {}%)",
                other.name,
                if witnessed { "KEPERGOK melihatmu & sangat" } else { "merasa" },
                other.jealousy_level.round() as i32
            ));
        }
    }

    if alerts.is_empty() {
        None
    } else {
        Some(alerts.join(" | "))
    }
}

/// Ask an adult villager to start dating (requires >= 5 hearts in Survival, OR INSTANT in Creative!).
#[tauri::command]
pub fn propose_dating(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let mut npcs = state.npcs.lock().unwrap();
    let idx = match npcs.iter().position(|n| n.entity_id == npc_id) {
        Some(i) => i,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if npcs[idx].is_animal || npcs[idx].age_stage != "adult" {
        return res_fail(npc_id, "Hanya warga dewasa yang bisa diajak pacaran.");
    }
    if npcs[idx].relationship_status == "Keluarga" || npcs[idx].relationship_status == "Anak" {
        return res_fail(npc_id, format!("{} adalah keluargamu sendiri! Ikatan kalian adalah kasih sayang keluarga ♥", npcs[idx].name));
    }
    if npcs[idx].spouse_id.is_some() {
        return res_fail(npc_id, format!("{} sudah menikah!", npcs[idx].name));
    }
    if npcs[idx].relationship_status == "Pacar" {
        return res_fail(npc_id, format!("Kamu sudah berpacaran dengan {}!", npcs[idx].name));
    }
    if !is_creative && npcs[idx].hearts() < 5 {
        return res_fail(
            npc_id,
            format!(
                "Butuh minimal 5 Hati untuk mengajak {} pacaran (sekarang {}/5 ♥). Beri hadiah {}!",
                npcs[idx].name, npcs[idx].hearts(), npcs[idx].favorite_gift_name
            ),
        );
    }

    npcs[idx].relationship_status = "Pacar".to_string();
    npcs[idx].relationship_points = npcs[idx].relationship_points.max(550);
    npcs[idx].add_affinity(50);
    npcs[idx].intimacy = 65.0;
    npcs[idx].passion = 72.0;
    npcs[idx].commitment = 62.0;
    npcs[idx].days_since_talked = 0;
    npcs[idx].recompute_mood();
    npcs[idx].roll_partner_desire();
    npcs[idx].trigger_reaction(
        "blush",
        "Eh?! Serius kamu mau pacaran denganku?! Aku mau banget! 💕😳",
        5.5,
    );
    let t_name = npcs[idx].name.clone();
    let t_sprite = npcs[idx].sprite_key.clone();

    let jeal_note = if !is_creative {
        apply_jealousy_consequences(&mut npcs, &npc_id, &t_name, 2, px, py)
    } else {
        None
    };
    let suffix = jeal_note.map(|j| format!(" | {}", j)).unwrap_or_default();

    SocialActionResult {
        success: true,
        message: format!("💕 {} menerima ajakanmu! Kalian sekarang resmi berpacaran!{}", t_name, suffix),
        npc_id,
        npc_name: t_name,
        npc_sprite: t_sprite,
        event_kind: "dating".to_string(),
    }
}

/// Propose marriage (requires >= 8 hearts + 1 Flower/Jam in Survival, OR INSTANT in Creative!).
/// Always triggers the full Wedding Ceremony Scene!
#[tauri::command]
pub fn propose_marriage(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut npcs = state.npcs.lock().unwrap();

    let existing_spouses: Vec<(String, bool)> = npcs
        .iter()
        .filter(|n| n.spouse_id.as_deref() == Some("player"))
        .map(|n| (n.name.clone(), n.polygamy_consent))
        .collect();

    if existing_spouses.len() >= 3 {
        return res_fail(npc_id, "Kamu sudah memiliki 3 pasangan nikah (batas maksimal keluarga besar!).");
    }
    if !is_creative && !existing_spouses.is_empty() {
        if let Some((unconsented_name, _)) = existing_spouses.iter().find(|(_, ok)| !*ok) {
            return res_fail(
                npc_id,
                format!(
                    "💬 Kamu sudah menikah dengan {}! Untuk poligami yang sehat & sah, diskusikan dan dapatkan persetujuan jujur dari {} terlebih dahulu di Menu Sosial / Interaksi.",
                    unconsented_name, unconsented_name
                ),
            );
        }
    }

    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if npc.is_animal || npc.age_stage != "adult" {
        return res_fail(npc_id, "Hanya warga dewasa yang bisa dinikahi.");
    }
    if npc.relationship_status == "Keluarga" || npc.relationship_status == "Anak" {
        return res_fail(npc_id, format!("{} adalah keluargamu sendiri! Ikatan kalian adalah kasih sayang keluarga ♥", npc.name));
    }

    if !is_creative {
        if npc.relationship_status != "Pacar" {
            return res_fail(npc_id, format!("Ajak {} berpacaran dulu (minimal 5 ♥) sebelum melamar!", npc.name));
        }
        if npc.hearts() < 8 {
            return res_fail(npc_id, format!("Butuh minimal 8 Hati untuk melamar {} (sekarang {}/8 ♥).", npc.name, npc.hearts()));
        }

        let mut inv = state.inventory.lock().unwrap();
        let paid = if inventory::count_item(&inv, "flower") >= 1 {
            inventory::consume_item(&mut inv, "flower", 1)
        } else if inventory::count_item(&inv, "berry_jam") >= 1 {
            inventory::consume_item(&mut inv, "berry_jam", 1)
        } else {
            false
        };

        if !paid {
            return res_fail(npc_id, "Butuh 1 Bunga Liar atau 1 Selai Beri di tas sebagai hadiah lamaran!");
        }
    }

    let structure_type = state.world.lock().unwrap().structure_type.clone();
    let custom_home = state
        .buildings
        .lock()
        .unwrap()
        .iter()
        .find(|b| b.phase >= 2)
        .map(|b| (b.x, b.y + 1, b.name.clone()));

    let (home_x, home_y, home_name) = if structure_type.eq_ignore_ascii_case("city") {
        (-8, -5, "Rumah Kota (Rumahmu)".to_string())
    } else if structure_type.eq_ignore_ascii_case("none") {
        custom_home.unwrap_or((0, 0, "Perkemahan Kita".to_string()))
    } else {
        (-4, 0, "Gubuk Perantau (Rumahmu)".to_string())
    };

    npc.relationship_status = "Pasangan".to_string();
    npc.spouse_id = Some("player".to_string());
    npc.spouse_name = Some("Kamu".to_string());
    npc.relationship_points = 1000;
    // Spouse moves into the player's home while KEEPING their realistic daytime career schedule!
    // They stay home evenings & mornings (18:30 - 08:30) and work their job during the day!
    npc.home_x = home_x;
    npc.home_y = home_y;
    npc.home_name = home_name.clone();
    for entry in npc.schedule.iter_mut() {
        if entry.hour < 1.0 || entry.hour >= 18.0 {
            entry.target_x = home_x;
            entry.target_y = home_y;
            entry.action = format!("Pulang & istirahat di {}", home_name);
        }
    }
    npc.intimacy = 88.0;
    npc.passion = 86.0;
    npc.commitment = 95.0;
    npc.days_since_talked = 0;
    npc.recompute_mood();
    npc.roll_partner_desire();
    npc.trigger_reaction(
        "heart",
        "YA!! Aku mau menikah denganmu! Ini hari terbahagia dalam hidupku! 💍♥♥♥",
        6.0,
    );

    SocialActionResult {
        success: true,
        message: format!("💍 Selamat! Kamu & {} resmi menikah!", npc.name),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "marriage".to_string(),
    }
}

/// Topic-based interactive conversation (O(1) event-driven, personality/weather/memory/market aware!).
/// Topics: "kabar" | "bercanda" | "puji" | "gosip" | "deeptalk" | "flirt" | "repair"
#[tauri::command]
pub fn talk_with_topic(
    npc_id: String,
    topic: String,
    state: State<'_, GameState>,
) -> SocialActionResult {
    use rand::Rng;
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let (px, py, player_sick) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y, p.illness.is_some())
    };
    let weather = state.weather.lock().unwrap().clone();
    let (current_hour, current_day) = {
        let c = state.clock.lock().unwrap();
        (c.hour, c.day)
    };
    let market = crate::game::economy::get_daily_market(current_day);

    let mut npcs = state.npcs.lock().unwrap();
    let idx = match npcs.iter().position(|n| n.entity_id == npc_id) {
        Some(i) => i,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };
    if npcs[idx].is_animal {
        return res_fail(npc_id, "Hewan tidak bisa diajak berdiskusi topik ini.");
    }

    // Gather a random villager's favorite gift for the "gosip" topic before mutable borrow
    let gossip_tip = npcs
        .iter()
        .find(|n| !n.is_animal && n.entity_id != npc_id && n.age_stage == "adult")
        .map(|o| format!("Psst, katanya {} suka banget sama {} lho!", o.name, o.favorite_gift_name))
        .unwrap_or_else(|| "Koperasi buka jam 08:00–18:00, jangan sampai kehabisan benih!".to_string());

    let t_name = npcs[idx].name.clone();
    let t_sprite = npcs[idx].sprite_key.clone();
    let is_partner = npcs[idx].is_romantic_partner();
    let trait_name = npcs[idx].trait_name.clone();
    let mood = npcs[idx].mood_state.clone();
    let memory = npcs[idx].last_memory.clone();
    let job = npcs[idx].job.clone();
    let is_fest = current_day > 0 && current_day % 7 == 0 && current_hour >= 17.0;
    let is_rain = weather == "rain" || weather == "storm";
    let mut rng = rand::thread_rng();

    npcs[idx].face_towards(px, py);
    npcs[idx].state = "idle".to_string();
    npcs[idx].pause_timer = 4.0;

    match topic.as_str() {
        "bercanda" => {
            let great_match = matches!(trait_name.as_str(), "Ceria" | "Ramah" | "Petualang");
            let success_roll = great_match || rng.gen_bool(0.75);
            if success_roll {
                npcs[idx].add_affinity(35);
                npcs[idx].apply_psychology(10.0, 6.0, 5.0, "words");
                let lines = [
                    "Hahaha!! Aduh perutku sakit ketawa, ada-ada aja kamu! 😄",
                    "Wkwk bisa aja nih! Hari ini langsung jadi cerah banget 😄✨",
                    "Hehe, aku suka banget selera humormu! Cerita lagi dong!",
                ];
                let speech = lines[rng.gen_range(0..lines.len())];
                npcs[idx].trigger_reaction("happy", speech, 4.5);
                SocialActionResult {
                    success: true,
                    message: speech.to_string(),
                    npc_id,
                    npc_name: t_name,
                    npc_sprite: t_sprite,
                    event_kind: "talk".to_string(),
                }
            } else {
                npcs[idx].add_affinity(10);
                let speech = "Eh... hehe, agak garing sih, tapi makasih udah berusaha bikin aku senyum 😅";
                npcs[idx].trigger_reaction("wave", speech, 4.0);
                SocialActionResult {
                    success: true,
                    message: speech.to_string(),
                    npc_id,
                    npc_name: t_name,
                    npc_sprite: t_sprite,
                    event_kind: "talk".to_string(),
                }
            }
        }
        "puji" => {
            npcs[idx].add_affinity(40);
            let ll_hit = npcs[idx].apply_psychology(14.0, 8.0, 10.0, "words");
            npcs[idx].last_memory = "kamu memujiku dengan tulus".to_string();
            let speech = if is_partner {
                format!("Aww, makasih sayang! Dipuji kamu tuh bikin hatiku langsung mekar 😳♥{}", if ll_hit { " ✨" } else { "" })
            } else {
                format!("Wah makasih banyak! Senang rasanya pekerjaanku sebagai {} dihargai 😊✨", job)
            };
            npcs[idx].trigger_reaction(if is_partner { "blush" } else { "sparkle" }, speech.clone(), 4.5);
            SocialActionResult {
                success: true,
                message: speech,
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
        "gosip" => {
            npcs[idx].add_affinity(20);
            let speech = if is_fest {
                "Malam ini Festival Lampion! Pasar diskon besar & semua hasil jualan lebih mahal! 🏮".to_string()
            } else if rng.gen_bool(0.55) {
                format!("Kabar pasar hari ini: {} — {}", market.title, market.description)
            } else {
                gossip_tip
            };
            npcs[idx].trigger_reaction("sparkle", speech.clone(), 5.0);
            SocialActionResult {
                success: true,
                message: speech,
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
        "deeptalk" => {
            if !is_partner && !is_creative {
                return res_fail(npc_id, "Curhat mendalam terbuka setelah kalian berpacaran atau menikah!");
            }
            npcs[idx].add_affinity(45);
            let ll_hit = npcs[idx].apply_psychology(22.0, 6.0, 12.0, "words");
            let mem_part = if !memory.is_empty() {
                format!(" Aku masih ingat saat {}.", memory)
            } else {
                String::new()
            };
            let speech = format!(
                "Terima kasih sudah mau mendengarkanku dengan tulus, sayang...{} Rasanya aman banget di dekatmu ♥{}",
                mem_part,
                if ll_hit { " ✨" } else { "" }
            );
            npcs[idx].last_memory = "kita curhat mendalam dari hati ke hati".to_string();
            npcs[idx].trigger_reaction("heart", speech.clone(), 5.0);
            SocialActionResult {
                success: true,
                message: speech,
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
        "flirt" => {
            if !is_partner && !is_creative {
                return res_fail(npc_id, "Rayuan romantis butuh status Pacar / Pasangan!");
            }
            if !is_creative && (mood == "Merajuk" || mood == "Cemburu" || npcs[idx].crisis_days > 0) {
                let speech = "Lagi nggak mood dirayu dulu... aku masih kesal, ajak bicara jujur atau minta maaf dulu ya 😤";
                npcs[idx].trigger_reaction("wave", speech, 4.5);
                return res_fail(npc_id, speech);
            }
            npcs[idx].add_affinity(45);
            npcs[idx].apply_psychology(8.0, 22.0, 6.0, "touch");
            let speech = "Ih kamu bikin aku salah tingkah terus deh 😳🌹 Jantungku deg-degan nih...";
            npcs[idx].trigger_reaction("blush", speech, 4.5);
            let jeal = if !is_creative {
                apply_jealousy_consequences(&mut npcs, &npc_id, &t_name, 1, px, py)
            } else {
                None
            };
            let full_msg = jeal.map(|j| format!("{} | {}", speech, j)).unwrap_or_else(|| speech.to_string());
            SocialActionResult {
                success: true,
                message: full_msg,
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
        "repair" => {
            if !is_partner && !is_creative {
                return res_fail(npc_id, "Topik ini khusus untuk Pacar atau Pasanganmu.");
            }
            npcs[idx].add_affinity(45);
            npcs[idx].apply_psychology(16.0, 4.0, 24.0, "words");
            npcs[idx].jealousy_level = (npcs[idx].jealousy_level - 28.0).max(0.0);
            npcs[idx].crisis_days = (npcs[idx].crisis_days - 1).max(0);
            npcs[idx].recompute_mood();
            npcs[idx].last_memory = "kita bicara jujur soal masa depan bersama".to_string();
            let speech = if mood == "Cemburu" || mood == "Merajuk" {
                "Makasih sudah mau bicara jujur & minta maaf... hatiku mulai lega lagi. Jangan ulangi ya ♥"
            } else {
                "Aku juga ingin menua bersama kamu di sini, membangun masa depan yang hangat ♥🏡"
            };
            npcs[idx].trigger_reaction("heart", speech, 5.0);
            SocialActionResult {
                success: true,
                message: speech.to_string(),
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
        _ => {
            // "kabar" — Context-aware greeting (Illness, Festival, Weather, Memory, Time, Job!)
            npcs[idx].add_affinity(25);
            npcs[idx].apply_psychology(12.0, 4.0, 8.0, "words");
            let speech = if player_sick && is_partner {
                "Ya ampun, wajahmu pucat sayang! Ayo segera berobat ke Klinik Dokter Sari atau istirahat di rumah ya! 🥺💊".to_string()
            } else if is_fest {
                "Malam Festival Lampion ini indah banget ya! Senang bisa merayakannya bersamamu 🏮✨".to_string()
            } else if is_rain {
                if is_partner {
                    "Hujannya deras banget, sayang! Jangan lama-lama di luar nanti kamu masuk angin 🌧️♥".to_string()
                } else {
                    "Hujan hari ini lumayan deras ya! Untung tanaman di ladang jadi ikut segar 🌧️".to_string()
                }
            } else if !memory.is_empty() && rng.gen_bool(0.45) {
                format!("Halo! Aku masih ingat waktu {}, rasanya senang banget waktu itu 😊♥", memory)
            } else if current_hour >= 19.0 {
                format!("Malam yang tenang ya! Seharian kerja sebagai {} lumayan capek tapi seru.", job)
            } else {
                npcs[idx].next_dialogue()
            };
            npcs[idx].trigger_reaction(if is_partner { "heart" } else { "wave" }, speech.clone(), 4.5);
            SocialActionResult {
                success: true,
                message: speech,
                npc_id,
                npc_name: t_name,
                npc_sprite: t_sprite,
                event_kind: "talk".to_string(),
            }
        }
    }
}

/// Interactive Date Spot (`[J]`): when walking hand-in-hand with your partner near Water, Campfire, or Town/Cafe!
#[tauri::command]
pub fn trigger_date_spot(spot_kind: String, state: State<'_, GameState>) -> SocialActionResult {
    let mut npcs = state.npcs.lock().unwrap();
    let idx = match npcs
        .iter()
        .position(|n| !n.is_animal && n.following_player && n.is_romantic_partner())
    {
        Some(i) => i,
        None => {
            return res_fail(
                String::new(),
                "Gandeng tangan Pacar/Pasanganmu ([G]) terlebih dahulu untuk menikmati momen kencan di sini! 💕",
            )
        }
    };

    npcs[idx].add_affinity(75);
    let ll_hit = npcs[idx].apply_psychology(22.0, 14.0, 16.0, "time");
    let (title, speech, mem) = match spot_kind.as_str() {
        "water" => (
            "🌊 Piknik Tepi Air",
            "Angin di tepi air ini sejuk banget... senang rasanya bisa duduk tenang berdua denganmu 🌊♥",
            "kita piknik santai di tepi air",
        ),
        "campfire" => (
            "🔥 Menatap Bintang di Api Unggun",
            "Hangatnya api unggun dan langit malam ini bikin aku bersyukur bisa bersamamu 🔥✨♥",
            "kita menatap bintang di dekat api unggun",
        ),
        _ => (
            "☕ Ngopi & Jalan Santai Berdua",
            "Suasana kafe & taman hari ini asyik banget! Kapan-kapan kita nongkrong di sini lagi ya ☕💕",
            "kita ngopi santai berdua",
        ),
    };
    npcs[idx].last_memory = mem.to_string();
    npcs[idx].trigger_reaction("heart", speech, 5.2);
    let t_name = npcs[idx].name.clone();
    let t_sprite = npcs[idx].sprite_key.clone();
    let eid = npcs[idx].entity_id.clone();

    {
        let mut p = state.player.lock().unwrap();
        p.health = (p.health + 20.0).min(p.max_health);
        p.hunger = (p.hunger + 20.0).min(p.max_hunger);
    }

    SocialActionResult {
        success: true,
        message: format!(
            "{} bersama {}! (+22 Keintiman, +16 Komitmen, +75 Hati{})",
            title,
            t_name,
            if ll_hit { " • ✨ Bahasa Cinta 1.7x!" } else { "" }
        ),
        npc_id: eid,
        npc_name: t_name,
        npc_sprite: t_sprite,
        event_kind: "date_spot".to_string(),
    }
}
#[tauri::command]
pub fn have_child_with_spouse(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let (seed, terrain) = {
        let world = state.world.lock().unwrap();
        (world.seed, world.terrain_type.clone())
    };
    let mut npcs = state.npcs.lock().unwrap();

    let sp_idx = match npcs.iter().position(|n| n.entity_id == npc_id) {
        Some(i) => i,
        None => return res_fail(npc_id, "Pasangan tidak ditemukan."),
    };

    if npcs[sp_idx].spouse_id.as_deref() != Some("player") {
        return res_fail(npc_id, "Kamu harus menikah dengannya terlebih dahulu!");
    }
    if npcs[sp_idx].children_count >= 3 {
        return res_fail(npc_id, "Keluarga kalian sudah lengkap dengan 3 anak!");
    }

    let spouse_name = npcs[sp_idx].name.clone();
    let spouse_sprite = npcs[sp_idx].sprite_key.clone();
    let fam = npcs[sp_idx].family_name.clone();
    let (cx, cy) = npc::find_walkable_near(seed, &terrain, npcs[sp_idx].x, npcs[sp_idx].y);
    let child_num = npcs.len() + 1;

    let child = NpcData::spawn_child(child_num, &fam, "Kamu", &spouse_name, true, cx, cy);
    let child_name = child.name.clone();
    npcs[sp_idx].children_count += 1;
    npcs[sp_idx].trigger_reaction(
        "sparkle",
        format!("Selamat datang ke dunia, {}! Buah hati kita lucu banget ♥👶✨", child_name),
        5.5,
    );
    npcs.push(child);

    SocialActionResult {
        success: true,
        message: format!("👶 Selamat! Lahir anak kalian: {}! Dia sudah ikut bermain di sekitar desa.", child_name),
        npc_id,
        npc_name: child_name,
        npc_sprite: spouse_sprite,
        event_kind: "child".to_string(),
    }
}

/// Warm affectionate Hug (`[H]`): available for Sahabat (5+ hearts), Pacar, Pasangan, Anak, or anyone in Creative!
#[tauri::command]
pub fn hug_npc(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let mut npcs = state.npcs.lock().unwrap();
    let idx = match npcs.iter().position(|n| n.entity_id == npc_id) {
        Some(i) => i,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    let allowed = is_creative
        || npcs[idx].relationship_status == "Pasangan"
        || npcs[idx].relationship_status == "Pacar"
        || npcs[idx].relationship_status == "Anak"
        || npcs[idx].relationship_status == "Keluarga"
        || npcs[idx].hearts() >= 5;

    if !allowed {
        return res_fail(
            npc_id,
            format!("Butuh minimal 5 Hati (Sahabat) untuk memeluk {}! (Sekarang {}/5 ♥)", npcs[idx].name, npcs[idx].hearts()),
        );
    }

    npcs[idx].face_towards(px, py);
    npcs[idx].add_affinity(35);
    let ll_hit = npcs[idx].apply_psychology(16.0, 8.0, 10.0, "touch");
    let desire_msg = npcs[idx].check_fulfill_action_desire("hug");
    let is_family_hug = npcs[idx].relationship_status == "Anak" || npcs[idx].relationship_status == "Keluarga";
    let speech = match npcs[idx].relationship_status.as_str() {
        "Pasangan" => "Mmm~ pelukanmu selalu bikin hatiku hangat banget, sayang 🤗♥♥",
        "Pacar" => "Hehe, hangat banget pelukannya... jangan lepasin cepet-cepet ya 😳🤗💕",
        "Anak" => "Yeyy dipeluk! Aku sayang banget sama kamu! 🤗✨",
        "Keluarga" => "Haha, terima kasih nak! Hangat sekali rasanya punya keluarga lagi di rumah ini 🤗♥",
        _ => "Makasih pelukannya sahabat! Aku jadi semangat lagi deh 🤗😊",
    };
    npcs[idx].trigger_reaction("hug", speech, 4.5);
    let t_name = npcs[idx].name.clone();
    let t_sprite = npcs[idx].sprite_key.clone();

    let jeal_note = if !is_creative && !is_family_hug {
        apply_jealousy_consequences(&mut npcs, &npc_id, &t_name, 1, px, py)
    } else {
        None
    };

    {
        let mut player = state.player.lock().unwrap();
        player.health = (player.health + 4.0).min(player.max_health);
    }

    let extra = desire_msg
        .map(|m| format!(" | {}", m))
        .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });
    let j_suffix = jeal_note.map(|j| format!(" | {}", j)).unwrap_or_default();

    SocialActionResult {
        success: true,
        message: format!("🤗 Kamu memeluk {} erat-erat! (+Keintiman & +35 Hati){}{}", t_name, extra, j_suffix),
        npc_id,
        npc_name: t_name,
        npc_sprite: t_sprite,
        event_kind: "hug".to_string(),
    }
}

/// Romantic Kiss (`[K]`): available for Pacar, Pasangan, or Creative Mode!
#[tauri::command]
pub fn kiss_npc(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let mut npcs = state.npcs.lock().unwrap();
    let idx = match npcs.iter().position(|n| n.entity_id == npc_id) {
        Some(i) => i,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if !is_creative && npcs[idx].relationship_status != "Pacar" && npcs[idx].relationship_status != "Pasangan" {
        return res_fail(npc_id, format!("Kamu harus berpacaran atau menikah dengan {} dulu untuk menciumnya! 💕", npcs[idx].name));
    }

    // Autonomous free-will boundary: if partner is sulking/jealous/in crisis in Survival, they reject a casual kiss until comforted!
    if !is_creative && (npcs[idx].mood_state == "Merajuk" || npcs[idx].mood_state == "Cemburu" || npcs[idx].crisis_days > 0) {
        npcs[idx].trigger_reaction(
            "wave",
            "Jangan asal cium dulu! Hatiku masih kesal... ajak aku ngobrol, peluk [H], atau beri hadiah dulu! 😤",
            4.5,
        );
        return res_fail(
            npc_id,
            format!("😤 {} menolak ciuman karena sedang {}! Tenangkan dulu lewat Ngobrol, Peluk [H], atau Hadiah.", npcs[idx].name, npcs[idx].mood_state),
        );
    }

    npcs[idx].face_towards(px, py);
    npcs[idx].add_affinity(60);
    let ll_hit = npcs[idx].apply_psychology(10.0, 20.0, 6.0, "touch");
    let desire_msg = npcs[idx].check_fulfill_action_desire("kiss");
    let speech = if npcs[idx].relationship_status == "Pasangan" {
        "Muah~ ♥ Aku selalu jatuh cinta lagi padamu setiap hari, sayang 💋♥♥"
    } else {
        "Kyaa~ 😳💋 Jantungku berdebar kencang banget! Aku sayang kamu 💕"
    };
    npcs[idx].trigger_reaction("kiss", speech, 5.0);
    let t_name = npcs[idx].name.clone();
    let t_sprite = npcs[idx].sprite_key.clone();

    let jeal_note = if !is_creative {
        apply_jealousy_consequences(&mut npcs, &npc_id, &t_name, 2, px, py)
    } else {
        None
    };

    {
        let mut player = state.player.lock().unwrap();
        player.health = (player.health + 8.0).min(player.max_health);
        player.hunger = (player.hunger + 5.0).min(player.max_hunger);
    }

    let extra = desire_msg
        .map(|m| format!(" | {}", m))
        .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });
    let j_suffix = jeal_note.map(|j| format!(" | {}", j)).unwrap_or_default();

    SocialActionResult {
        success: true,
        message: format!("💋 Kamu mencium {} penuh kasih! (+Gairah & +60 Hati){}{}", t_name, extra, j_suffix),
        npc_id,
        npc_name: t_name,
        npc_sprite: t_sprite,
        event_kind: "kiss".to_string(),
    }
}

/// Honest, psychology-grounded discussion about Polygamy / Consensual Open Marriage!
/// Requires deep trust (>= 9 hearts, Intimacy >= 78, Commitment >= 78, Jealousy <= 15) in Survival.
/// Acceptance probability depends on Attachment Style, Trait, Pillars & Marriage Stability.
#[tauri::command]
pub fn discuss_polygamy(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    use rand::Rng;
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut npcs = state.npcs.lock().unwrap();
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Pasangan tidak ditemukan."),
    };

    if !npc.is_romantic_partner() {
        return res_fail(npc_id, "Hanya bisa didiskusikan dengan Pacar atau Pasangan Nikahmu.");
    }
    if npc.polygamy_consent {
        return SocialActionResult {
            success: true,
            message: format!("✅ {} sudah menyetujui hubungan poligami secara terbuka & jujur bersamamu.", npc.name),
            npc_id,
            npc_name: npc.name.clone(),
            npc_sprite: npc.sprite_key.clone(),
            event_kind: String::new(),
        };
    }

    if !is_creative {
        if npc.polygamy_cooldown_days > 0 {
            return res_fail(
                npc_id,
                format!(
                    "⏳ {} masih butuh waktu menenangkan diri ({} hari lagi sebelum bisa membicarakan hal ini lagi).",
                    npc.name, npc.polygamy_cooldown_days
                ),
            );
        }
        if npc.hearts() < 9 || npc.intimacy < 78.0 || npc.commitment < 78.0 {
            return res_fail(
                npc_id,
                format!(
                    "💬 Kepercayaan belum cukup matang untuk bicara soal poligami dengan {}! Butuh minimal 9♥ (kini {}♥), Keintiman ≥ 78 (kini {}), & Komitmen ≥ 78 (kini {}).",
                    npc.name,
                    npc.hearts(),
                    npc.intimacy.round() as i32,
                    npc.commitment.round() as i32
                ),
            );
        }
        if npc.jealousy_level > 15.0 {
            return res_fail(
                npc_id,
                format!(
                    "💢 {} sedang merasa cemburu ({}%)! Pulihkan dulu kepercayaannya sebelum membahas topik ini.",
                    npc.name,
                    npc.jealousy_level.round() as i32
                ),
            );
        }
    }

    let chance = if is_creative { 1.0 } else { npc.polygamy_acceptance_chance() };
    let pct = (chance * 100.0).round() as i32;
    let accepted = is_creative || rand::thread_rng().gen_bool(chance as f64);

    if accepted {
        npc.polygamy_consent = true;
        npc.jealousy_level = 0.0;
        npc.trigger_reaction(
            "heart",
            "Karena kamu selalu jujur dan membuatku merasa aman, aku bersedia membuka hati untuk keluarga besar kita ♥",
            6.0,
        );
        SocialActionResult {
            success: true,
            message: format!(
                "💛 {} SETUJU (peluang {}%)! Ia menghargai kejujuranmu & kini mengizinkan hubungan poligami yang sehat.",
                npc.name, pct
            ),
            npc_id,
            npc_name: npc.name.clone(),
            npc_sprite: npc.sprite_key.clone(),
            event_kind: "polygamy_yes".to_string(),
        }
    } else {
        npc.polygamy_cooldown_days = 2;
        npc.jealousy_level = (npc.jealousy_level + 14.0).clamp(0.0, 100.0);
        npc.commitment = (npc.commitment - 6.0).clamp(0.0, 100.0);
        npc.recompute_mood();
        let refusal = match npc.attachment_style.as_str() {
            "Cemas" => "Maaf... aku belum siap berbagi kamu dengan orang lain. Aku takut nanti terlupakan...",
            "Menghindar" => "Aku menghargai kejujuranmu, tapi aku butuh ruang dulu untuk memikirkan ini.",
            _ => "Terima kasih sudah jujur padaku, tapi untuk sekarang aku ingin kita fokus berdua dulu ya.",
        };
        npc.trigger_reaction("wave", refusal, 5.5);
        SocialActionResult {
            success: false,
            message: format!(
                "💭 {} belum bersedia saat ini (peluang {}%). Karena kamu bicara jujur, ia tidak marah besar — rawat terus 3 pilar hubungan lalu coba lagi 2 hari lagi.",
                npc.name, pct
            ),
            npc_id,
            npc_name: npc.name.clone(),
            npc_sprite: npc.sprite_key.clone(),
            event_kind: String::new(),
        }
    }
}

/// Toggle Hand-Holding / Walking Together (`[G]`):
/// Available for Teman (>= 2♥), Sahabat, Pacar, Pasangan, Anak, or anyone in Creative!
#[tauri::command]
pub fn toggle_follow_player(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let mut npcs = state.npcs.lock().unwrap();
    let following_count = npcs.iter().filter(|n| n.following_player).count();

    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if npc.following_player {
        npc.following_player = false;
        npc.trigger_reaction("wave", "Oke, nanti kita jalan bareng lagi ya! 👋", 3.5);
        return SocialActionResult {
            success: true,
            message: format!("👋 Melepas gandengan tangan dengan {}.", npc.name),
            npc_id,
            npc_name: npc.name.clone(),
            npc_sprite: npc.sprite_key.clone(),
            event_kind: "follow".to_string(),
        };
    }

    let allowed = is_creative
        || npc.hearts() >= 2
        || npc.relationship_status == "Pacar"
        || npc.relationship_status == "Pasangan"
        || npc.relationship_status == "Anak"
        || npc.relationship_status == "Keluarga";

    if !allowed {
        return res_fail(
            npc_id,
            format!("Butuh minimal 2 Hati (Teman) untuk menggandeng tangan {}! (Sekarang {}/2 ♥)", npc.name, npc.hearts()),
        );
    }

    if following_count >= 3 {
        return res_fail(npc_id, "Maksimal 3 teman/keluarga yang bisa digandeng bersamaan!");
    }

    npc.following_player = true;
    npc.face_towards(px, py);
    npc.apply_psychology(12.0, 6.0, 14.0, "time");
    let desire_msg = npc.check_fulfill_action_desire("follow");
    let speech = match npc.relationship_status.as_str() {
        "Pasangan" | "Pacar" => "Ayo gandengan tangan! Mau jalan-jalan ke mana kita hari ini sayang? 🤝💕",
        "Anak" => "Yeyy jalan-jalan! Pegang tanganku ya! 🤝✨",
        _ => "Ayo bareng! Aku ikut ke mana pun kamu pergi! 🤝😊",
    };
    npc.trigger_reaction("heart", speech, 4.0);
    let extra = desire_msg.map(|m| format!(" | {}", m)).unwrap_or_default();

    SocialActionResult {
        success: true,
        message: format!("🤝 Berpegangan tangan dengan {}! (+Waktu Berkualitas){}", npc.name, extra),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "follow".to_string(),
    }
}

/// Creative Mode: freely add/subtract/set relationship points (+100 = +1 heart, -100 = -1 heart).
#[tauri::command]
pub fn creative_set_affinity(npc_id: String, delta_points: i32, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    if !is_creative {
        return res_fail(npc_id, "Hanya tersedia di Mode Creative!");
    }
    let mut npcs = state.npcs.lock().unwrap();
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };
    npc.add_affinity(delta_points);
    if npc.is_romantic_partner() {
        let d = if delta_points < 0 { -25.0 } else if delta_points >= 1000 { 40.0 } else { 15.0 };
        npc.intimacy = (npc.intimacy + d).clamp(0.0, 100.0);
        npc.passion = (npc.passion + d).clamp(0.0, 100.0);
        npc.commitment = (npc.commitment + d).clamp(0.0, 100.0);
        npc.recompute_mood();
    }
    if delta_points > 0 {
        npc.trigger_reaction("heart", "Wah, aku merasa jauh lebih dekat denganmu! ♥", 3.5);
    }
    SocialActionResult {
        success: true,
        message: format!("✨ Creative: Hati {} sekarang {}/10 ♥ ({})", npc.name, npc.hearts(), npc.relationship_status),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: String::new(),
    }
}

/// Tasteful Sims-style Married-Only 18+ Intimate Interactions (`woohoo` | `deep_kiss` | `romantic_dinner`).
/// Strictly restricted to adult villagers married to the player (`spouse_id == "player"`).
#[tauri::command]
pub fn intimate_with_spouse(npc_id: String, kind: String, state: State<'_, GameState>) -> SocialActionResult {
    let (px, py) = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };
    let mut npcs = state.npcs.lock().unwrap();
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Pasangan tidak ditemukan."),
    };

    if npc.is_animal || npc.age_stage != "adult" || npc.spouse_id.as_deref() != Some("player") {
        return res_fail(
            npc_id,
            "🔞 Interaksi 18+ ini khusus untuk pasangan yang sudah resmi menikah denganmu!",
        );
    }

    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    npc.face_towards(px, py);

    // Real Relationship Psychology: if spouse is sulking (Intimacy < 35) in Survival,
    // they gently ask for emotional warmth first before physical 18+ intimacy!
    if !is_creative && (kind == "woohoo" || kind == "deep_kiss") && npc.intimacy < 35.0 {
        npc.trigger_reaction(
            "wave",
            "Sayang, aku masih agak sedih & kesepian... ajak aku ngobrol, peluk, atau Kencan Malam dulu ya? 🥺",
            5.0,
        );
        return res_fail(
            npc_id,
            format!("🥺 {} sedang butuh perhatian emosional dulu (Keintiman {}% < 35%). Coba Ngobrol, Peluk [H], atau Kencan Malam!", npc.name, npc.intimacy as i32),
        );
    }

    match kind.as_str() {
        "woohoo" => {
            npc.add_affinity(100);
            let ll_hit = npc.apply_psychology(24.0, 35.0, 18.0, "touch");
            let desire_msg = npc.check_fulfill_action_desire("woohoo");

            // Realistic biological conception rule:
            // ONLY opposite-sex married couples (Laki-laki <-> Perempuan) can conceive!
            // Same-sex marriages NEVER trigger pregnancy no matter how many times they are intimate.
            let player_gender = state.player.lock().unwrap().gender.clone();
            let opposite_sex = !player_gender.eq_ignore_ascii_case(&npc.gender);
            if opposite_sex && npc.pregnancy_stage.is_empty() && npc.children_count < 3 {
                use rand::Rng;
                let chance = if is_creative { 0.48 } else { 0.28 };
                if rand::thread_rng().gen_bool(chance) {
                    npc.pregnancy_stage = "early_signs".to_string();
                    npc.pregnancy_days = 0;
                }
            }

            npc.trigger_reaction(
                "kiss",
                "Malam yang begitu hangat dan intim bersamamu, sayang... aku mencintaimu selamanya ♥♥♥",
                5.5,
            );
            {
                let mut player = state.player.lock().unwrap();
                player.health = player.max_health;
                player.hunger = player.max_hunger;
                player.gold += 80; // Romantic Afterglow blessing!
            }
            // If relationship is radiant, spouse cooks a warm breakfast gift!
            let gift_note = if npc.mood_state == "Bahagia" || npc.mood_state == "Mesra" {
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, "bread", 1);
                " + 🍞 1x Roti Hangat dari pasangan!"
            } else {
                ""
            };
            let extra = desire_msg
                .map(|m| format!(" | {}", m))
                .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });
            SocialActionResult {
                success: true,
                message: format!("🔞🔥 Bercinta bersama {}! (+Gairah & Keintiman, Nyawa/Lapar 100%, +80 G{}{})", npc.name, gift_note, extra),
                npc_id,
                npc_name: npc.name.clone(),
                npc_sprite: npc.sprite_key.clone(),
                event_kind: "intimate_night".to_string(),
            }
        }
        "romantic_dinner" => {
            npc.add_affinity(75);
            let ll_hit = npc.apply_psychology(28.0, 16.0, 22.0, "time");
            let desire_msg = npc.check_fulfill_action_desire("dinner");
            npc.trigger_reaction(
                "heart",
                "Suasana lilin malam ini romantis banget sayang... hatiku langsung tenang & bahagia 🍷♥",
                5.0,
            );
            {
                let mut player = state.player.lock().unwrap();
                player.health = (player.health + 20.0).min(player.max_health);
                player.hunger = player.max_hunger;
            }
            let extra = desire_msg
                .map(|m| format!(" | {}", m))
                .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });
            SocialActionResult {
                success: true,
                message: format!("🔞🍷 Kencan malam lilin bersama {}! (+28 Keintiman, +22 Komitmen, Lapar 100%){}", npc.name, extra),
                npc_id,
                npc_name: npc.name.clone(),
                npc_sprite: npc.sprite_key.clone(),
                event_kind: "intimate_date".to_string(),
            }
        }
        _ => {
            // deep_kiss
            npc.add_affinity(80);
            let ll_hit = npc.apply_psychology(14.0, 28.0, 10.0, "touch");
            let desire_msg = npc.check_fulfill_action_desire("kiss");
            npc.trigger_reaction(
                "kiss",
                "Mmm~ ciumanmu selalu bikin aku meleleh, sayang 💋♥♥",
                5.0,
            );
            {
                let mut player = state.player.lock().unwrap();
                player.health = (player.health + 12.0).min(player.max_health);
            }
            let extra = desire_msg
                .map(|m| format!(" | {}", m))
                .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });
            SocialActionResult {
                success: true,
                message: format!("🔞💋 Ciuman mesra penuh cinta dengan {}! (+28 Gairah, +14 Keintiman){}", npc.name, extra),
                npc_id,
                npc_name: npc.name.clone(),
                npc_sprite: npc.sprite_key.clone(),
                event_kind: "deep_kiss".to_string(),
            }
        }
    }
}

/// Fulfills an active Item Desire / Partner Mini-Quest (e.g. bringing 1x Flower or 2x Berry).
#[tauri::command]
pub fn fulfill_partner_desire(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let mut npcs = state.npcs.lock().unwrap();
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Pasangan tidak ditemukan."),
    };
    if !npc.is_romantic_partner() {
        return res_fail(npc_id, "Hanya untuk Pacar atau Pasangan Nikah!");
    }
    if npc.partner_desire_kind.as_deref() != Some("item") {
        return res_fail(npc_id, "Permintaan ini dipenuhi langsung dengan aksi (Peluk/Cium/Gandeng/Kencan)!");
    }

    let target_item = npc.partner_desire_target.clone().unwrap_or_else(|| "flower".to_string());
    let needed_qty = if target_item == "berry" { 2 } else { 1 };

    {
        let mut inv = state.inventory.lock().unwrap();
        if inventory::count_item(&inv, &target_item) < needed_qty {
            return res_fail(npc_id, format!("Butuh {}x item permintaan pasangan di tasmu dulu!", needed_qty));
        }
        inventory::consume_item(&mut inv, &target_item, needed_qty);
        // Partner's heartfelt thank-you gift!
        inventory::add_item(&mut inv, "berry_jam", 1);
    }

    let is_pregnant = !npc.pregnancy_stage.is_empty();
    npc.partner_desire_kind = None;
    npc.partner_desire_target = None;
    npc.partner_desire_text = None;
    npc.apply_psychology(26.0, 14.0, 24.0, "service");
    npc.add_affinity(100);
    npc.trigger_reaction(
        "heart",
        "Wah kamu beneran bawain buat aku!! Makasih banyak sayang, ini Selai Beri buatanku buat kamu ♥♥♥",
        5.5,
    );

    let mut preg_bonus = String::new();
    if is_pregnant {
        let mut player = state.player.lock().unwrap();
        player.gold += 120;
        player.health = player.max_health;
        player.hunger = player.max_hunger;
        preg_bonus = " | 🎁 Semangat Calon Orang Tua: +120 G kado warga & Stamina 100%!".to_string();
    }

    SocialActionResult {
        success: true,
        message: format!("💌 Permintaan {} terpenuhi! (+26 Keintiman, +24 Komitmen, +1 Hati, Hadiah: 1x Selai Beri!){}", npc.name, preg_bonus),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "gift".to_string(),
    }
}

/// Medical Clinic services (`treat_illness` | `check_pregnancy` | `deliver_baby`):
/// - `treat_illness`: Cures random player illness ("Demam Ringan" / "Flu Hutan") for 35 G (free in Creative).
/// - `check_pregnancy`: Confirms pregnancy when spouse has morning sickness (`early_signs` -> `trimester_1`).
/// - `deliver_baby`: Delivers the newborn baby at Month 9 (`labor`) -> baby rests in home crib!
#[tauri::command]
pub fn clinic_service(action: String, baby_name: Option<String>, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";

    match action.as_str() {
        "treat_illness" => {
            let mut player = state.player.lock().unwrap();
            let Some(ill) = player.illness.clone() else {
                return res_fail("clinic".into(), "🩺 Dokter Sari: \"Tubuhmu sehat bugar kok! Tidak perlu obat hari ini.\"");
            };
            let fee = if is_creative { 0 } else { 35 };
            if player.gold < fee {
                return res_fail("clinic".into(), format!("Biaya pengobatan {} G (Koinmu: {} G).", fee, player.gold));
            }
            player.gold -= fee;
            player.illness = None;
            player.health = player.max_health;
            player.hunger = (player.hunger + 20.0).min(player.max_hunger);
            SocialActionResult {
                success: true,
                message: format!("💊 Dokter Sari mengobati {} milikmu (-{} G). Tubuhmu kembali segar & HP 100%!", ill, fee),
                npc_id: "npc_dokter_sari".into(),
                npc_name: "Dokter Sari".into(),
                npc_sprite: "npc_maya".into(),
                event_kind: "heal".into(),
            }
        }
        "check_pregnancy" => {
            let mut npcs = state.npcs.lock().unwrap();
            let Some(spouse) = npcs.iter_mut().find(|n| n.spouse_id.as_deref() == Some("player")) else {
                return res_fail("clinic".into(), "Kamu belum memiliki pasangan nikah.");
            };
            if spouse.pregnancy_stage != "early_signs" {
                if !spouse.pregnancy_stage.is_empty() {
                    return res_fail(
                        spouse.entity_id.clone(),
                        format!("🩺 Dokter Sari: \"{} sedang hamil Bulan ke-{}! Terus dampingi & penuhi kebutuhannya ya.\"", spouse.name, spouse.pregnancy_days.max(1)),
                    );
                }
                return res_fail(
                    spouse.entity_id.clone(),
                    format!("🩺 Dokter Sari: \"Hasil pemeriksaan {} negatif hamil saat ini. Tetap jaga kesehatan ya!\"", spouse.name),
                );
            }

            spouse.pregnancy_stage = "trimester_1".to_string();
            spouse.pregnancy_days = 1;
            spouse.apply_psychology(20.0, 10.0, 25.0, "service");
            spouse.roll_partner_desire();
            spouse.trigger_reaction(
                "heart",
                "Sayang!! Dokter Sari bilang aku POSITIF HAMIL!! Kita bakal punya buah hati!! 🤰♥♥♥",
                6.5,
            );

            SocialActionResult {
                success: true,
                message: format!(
                    "🎉🩺 Dokter Sari: \"Selamat! {} POSITIF HAMIL (Bulan 1 / Trimester 1)! Selama 9 hari (9 bulan) ke depan, bantu redakan mualnya, penuhi ngidamnya, dan bawa ke Klinik saat Bulan ke-9!\"",
                    spouse.name
                ),
                npc_id: spouse.entity_id.clone(),
                npc_name: spouse.name.clone(),
                npc_sprite: spouse.sprite_key.clone(),
                event_kind: "pregnancy".into(),
            }
        }
        "deliver_baby" => {
            let mut npcs = state.npcs.lock().unwrap();
            let Some(sp_idx) = npcs.iter().position(|n| n.spouse_id.as_deref() == Some("player")) else {
                return res_fail("clinic".into(), "Kamu belum memiliki pasangan nikah.");
            };
            let stage = npcs[sp_idx].pregnancy_stage.clone();
            if stage != "labor" && !(is_creative && !stage.is_empty()) {
                if stage.is_empty() {
                    return res_fail("clinic".into(), "Pasanganmu tidak sedang hamil.");
                }
                return res_fail(
                    "clinic".into(),
                    format!("🩺 Dokter Sari: \"Belum waktunya melahirkan (baru Bulan ke-{}/9). Rawat dulu dengan penuh kasih sayang ya!\"", npcs[sp_idx].pregnancy_days.max(1)),
                );
            }

            let spouse_name = npcs[sp_idx].name.clone();
            let spouse_sprite = npcs[sp_idx].sprite_key.clone();
            let fam = npcs[sp_idx].family_name.clone();
            let hx = npcs[sp_idx].home_x;
            let hy = npcs[sp_idx].home_y;
            let hname = npcs[sp_idx].home_name.clone();
            let child_num = npcs.len() + 1;

            let mut baby = NpcData::spawn_newborn_baby(child_num, &fam, "Kamu", &spouse_name, hx, hy, &hname);
            if let Some(custom) = baby_name.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()) {
                baby.name = custom;
            }
            let baby_name = baby.name.clone();

            npcs[sp_idx].pregnancy_stage.clear();
            npcs[sp_idx].pregnancy_days = 0;
            npcs[sp_idx].children_count += 1;
            npcs[sp_idx].partner_desire_kind = None;
            npcs[sp_idx].partner_desire_target = None;
            npcs[sp_idx].partner_desire_text = None;
            npcs[sp_idx].apply_psychology(30.0, 12.0, 35.0, "service");
            npcs[sp_idx].trigger_reaction(
                "sparkle",
                format!("Alhamdulillah... selamat datang ke dunia, {}! Terima kasih sudah menemaniku sayang ♥👶✨", baby_name),
                6.5,
            );
            npcs.push(baby);

            SocialActionResult {
                success: true,
                message: format!(
                    "👶🎉 PERSALINAN BERHASIL! Lahir buah hati kalian: {}! Tempat tidur bayi (Boks Bayi) otomatis sudah siap di dalam rumahmu — pulanglah untuk menggendongnya!",
                    baby_name
                ),
                npc_id: "npc_dokter_sari".into(),
                npc_name: baby_name,
                npc_sprite: spouse_sprite,
                event_kind: "child".into(),
            }
        }
        _ => res_fail("clinic".into(), "Layanan klinik tidak dikenal."),
    }
}

/// Pick up a newborn baby from the home crib (`in_crib = false`) or lay them gently back down (`in_crib = true`)!
#[tauri::command]
pub fn toggle_baby_crib(baby_id: String, in_crib: bool, state: State<'_, GameState>) -> SocialActionResult {
    let mut npcs = state.npcs.lock().unwrap();
    let Some(baby) = npcs.iter_mut().find(|n| n.entity_id == baby_id && n.age_stage == "baby") else {
        return res_fail(baby_id, "Bayi tidak ditemukan di rumah.");
    };
    baby.in_crib = in_crib;
    baby.add_affinity(40);
    let baby_name = baby.name.clone();
    let msg = if in_crib {
        format!("🛏️ Kamu menidurkan {} dengan lembut kembali ke dalam boks bayi. Tidur nyenyak, nak ♥", baby_name)
    } else {
        format!("🤱 Kamu menggendong {} di pelukanmu! Bayi tersenyum hangat & merasa aman ♥ (+40 Hati)", baby_name)
    };
    SocialActionResult {
        success: true,
        message: msg,
        npc_id: baby_id,
        npc_name: baby_name,
        npc_sprite: "baby_sprite".into(),
        event_kind: "baby".into(),
    }
}

/// Free loving care from your married spouse at home when you are ill or exhausted!
#[tauri::command]
pub fn spouse_care_at_home(state: State<'_, GameState>) -> SocialActionResult {
    let sp_info = {
        let mut npcs = state.npcs.lock().unwrap();
        npcs.iter_mut()
            .find(|n| n.spouse_id.as_deref() == Some("player"))
            .map(|n| {
                n.add_affinity(30);
                n.apply_psychology(14.0, 4.0, 14.0, "service");
                (n.entity_id.clone(), n.name.clone(), n.sprite_key.clone())
            })
    };
    let Some((sp_id, sp_name, sp_sprite)) = sp_info else {
        return res_fail("spouse".into(), "Kamu belum memiliki pasangan nikah.");
    };

    let mut player = state.player.lock().unwrap();
    let had_ill = player.illness.take();
    player.health = player.max_health;
    player.hunger = player.max_hunger;

    let msg = if let Some(ill) = had_ill {
        format!("🍵 {} membuatkan sup & teh herbal hangat untukmu! {} sembuh total & HP/Lapar 100% ♥", sp_name, ill)
    } else {
        format!("🍵 {} membuatkan masakan hangat di rumah! Nyawa & Lapar pulih 100% ♥", sp_name)
    };
    SocialActionResult {
        success: true,
        message: msg,
        npc_id: sp_id,
        npc_name: sp_name,
        npc_sprite: sp_sprite,
        event_kind: "heal".into(),
    }
}

/// Syncs the player's chosen gender ("Laki-laki" | "Perempuan") from Skin / Character profile.
#[tauri::command]
pub fn set_player_gender(gender: String, state: State<'_, GameState>) {
    let normalized = if gender.eq_ignore_ascii_case("perempuan") {
        "Perempuan".to_string()
    } else {
        "Laki-laki".to_string()
    };
    state.player.lock().unwrap().gender = normalized;
}
