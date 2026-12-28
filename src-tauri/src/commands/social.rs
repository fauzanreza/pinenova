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

/// Ask an adult villager to start dating (requires >= 5 hearts in Survival, OR INSTANT in Creative!).
#[tauri::command]
pub fn propose_dating(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut npcs = state.npcs.lock().unwrap();
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if npc.is_animal || npc.age_stage != "adult" {
        return res_fail(npc_id, "Hanya warga dewasa yang bisa diajak pacaran.");
    }
    if npc.spouse_id.is_some() {
        return res_fail(npc_id, format!("{} sudah menikah!", npc.name));
    }
    if npc.relationship_status == "Pacar" {
        return res_fail(npc_id, format!("Kamu sudah berpacaran dengan {}!", npc.name));
    }
    if !is_creative && npc.hearts() < 5 {
        return res_fail(
            npc_id,
            format!(
                "Butuh minimal 5 Hati untuk mengajak {} pacaran (sekarang {}/5 ♥). Beri hadiah {}!",
                npc.name, npc.hearts(), npc.favorite_gift_name
            ),
        );
    }

    npc.relationship_status = "Pacar".to_string();
    npc.relationship_points = npc.relationship_points.max(550);
    npc.add_affinity(50);
    npc.intimacy = 65.0;
    npc.passion = 72.0;
    npc.commitment = 62.0;
    npc.days_since_talked = 0;
    npc.recompute_mood();
    npc.roll_partner_desire();
    npc.trigger_reaction(
        "blush",
        "Eh?! Serius kamu mau pacaran denganku?! Aku mau banget! 💕😳",
        5.5,
    );

    SocialActionResult {
        success: true,
        message: format!("💕 {} menerima ajakanmu! Kalian sekarang resmi berpacaran!", npc.name),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "dating".to_string(),
    }
}

/// Propose marriage (requires >= 8 hearts + 1 Flower/Jam in Survival, OR INSTANT in Creative!).
/// Always triggers the full Wedding Ceremony Scene!
#[tauri::command]
pub fn propose_marriage(npc_id: String, state: State<'_, GameState>) -> SocialActionResult {
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut npcs = state.npcs.lock().unwrap();

    if npcs.iter().any(|n| n.spouse_id.as_deref() == Some("player")) {
        return res_fail(npc_id, "Kamu sudah menikah dengan pasanganmu!");
    }

    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if npc.is_animal || npc.age_stage != "adult" {
        return res_fail(npc_id, "Hanya warga dewasa yang bisa dinikahi.");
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

    npc.relationship_status = "Pasangan".to_string();
    npc.spouse_id = Some("player".to_string());
    npc.spouse_name = Some("Kamu".to_string());
    npc.relationship_points = 1000;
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

/// Have a generatively named child with your spouse (max 3 children).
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
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    let allowed = is_creative
        || npc.relationship_status == "Pasangan"
        || npc.relationship_status == "Pacar"
        || npc.relationship_status == "Anak"
        || npc.hearts() >= 5;

    if !allowed {
        return res_fail(
            npc_id,
            format!("Butuh minimal 5 Hati (Sahabat) untuk memeluk {}! (Sekarang {}/5 ♥)", npc.name, npc.hearts()),
        );
    }

    npc.face_towards(px, py);
    npc.add_affinity(35);
    let ll_hit = npc.apply_psychology(16.0, 8.0, 10.0, "touch");
    let desire_msg = npc.check_fulfill_action_desire("hug");
    let speech = match npc.relationship_status.as_str() {
        "Pasangan" => "Mmm~ pelukanmu selalu bikin hatiku hangat banget, sayang 🤗♥♥",
        "Pacar" => "Hehe, hangat banget pelukannya... jangan lepasin cepet-cepet ya 😳🤗💕",
        "Anak" => "Yeyy dipeluk! Aku sayang banget sama kamu! 🤗✨",
        _ => "Makasih pelukannya sahabat! Aku jadi semangat lagi deh 🤗😊",
    };
    npc.trigger_reaction("hug", speech, 4.5);

    {
        let mut player = state.player.lock().unwrap();
        player.health = (player.health + 4.0).min(player.max_health);
    }

    let extra = desire_msg
        .map(|m| format!(" | {}", m))
        .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });

    SocialActionResult {
        success: true,
        message: format!("🤗 Kamu memeluk {} erat-erat! (+Keintiman & +35 Hati){}", npc.name, extra),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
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
    let npc = match npcs.iter_mut().find(|n| n.entity_id == npc_id) {
        Some(n) => n,
        None => return res_fail(npc_id, "Warga tidak ditemukan."),
    };

    if !is_creative && npc.relationship_status != "Pacar" && npc.relationship_status != "Pasangan" {
        return res_fail(npc_id, format!("Kamu harus berpacaran atau menikah dengan {} dulu untuk menciumnya! 💕", npc.name));
    }

    // Autonomous free-will boundary: if partner is sulking/in crisis in Survival, they reject a casual kiss until comforted!
    if !is_creative && (npc.mood_state == "Merajuk" || npc.crisis_days > 0) {
        npc.trigger_reaction(
            "wave",
            "Jangan asal cium dulu! Aku masih kecewa... ajak aku ngobrol, peluk [H], atau beri hadiah dulu! 😤",
            4.5,
        );
        return res_fail(
            npc_id,
            format!("😤 {} menolak ciuman karena sedang merajuk! Tenangkan dulu lewat Ngobrol, Peluk [H], atau Hadiah.", npc.name),
        );
    }

    npc.face_towards(px, py);
    npc.add_affinity(60);
    let ll_hit = npc.apply_psychology(10.0, 20.0, 6.0, "touch");
    let desire_msg = npc.check_fulfill_action_desire("kiss");
    let speech = if npc.relationship_status == "Pasangan" {
        "Muah~ ♥ Aku selalu jatuh cinta lagi padamu setiap hari, sayang 💋♥♥"
    } else {
        "Kyaa~ 😳💋 Jantungku berdebar kencang banget! Aku sayang kamu 💕"
    };
    npc.trigger_reaction("kiss", speech, 5.0);

    {
        let mut player = state.player.lock().unwrap();
        player.health = (player.health + 8.0).min(player.max_health);
        player.hunger = (player.hunger + 5.0).min(player.max_hunger);
    }

    let extra = desire_msg
        .map(|m| format!(" | {}", m))
        .unwrap_or_else(|| if ll_hit { " (✨ Bahasa Cinta 1.7x!)".to_string() } else { String::new() });

    SocialActionResult {
        success: true,
        message: format!("💋 Kamu mencium {} penuh kasih! (+Gairah & +60 Hati){}", npc.name, extra),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "kiss".to_string(),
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
        || npc.relationship_status == "Anak";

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
            npc.trigger_reaction(
                "kiss",
                "Malam yang begitu hangat dan indah bersamamu, sayang... aku mencintaimu selamanya ♥♥♥",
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
                message: format!("🔞🔥 Malam romantis bersama {}! (+Gairah & Keintiman, Nyawa/Lapar 100%, +80 G{}{})", npc.name, gift_note, extra),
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

    SocialActionResult {
        success: true,
        message: format!("💌 Permintaan {} terpenuhi! (+26 Keintiman, +24 Komitmen, +1 Hati, Hadiah: 1x Selai Beri!)", npc.name),
        npc_id,
        npc_name: npc.name.clone(),
        npc_sprite: npc.sprite_key.clone(),
        event_kind: "gift".to_string(),
    }
}
