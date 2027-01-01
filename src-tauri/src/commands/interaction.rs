use tauri::State;
use crate::game::inventory;
use crate::game::state::GameState;
use crate::game::interaction::{self, InteractionResult};

fn is_giftable(category: &str, item_id: &str) -> bool {
    category == "food"
        || item_id == "flower"
        || item_id == "diamond"
        || item_id == "aether_crystal"
        || item_id == "gold_ore"
        || item_id == "iron_ore"
        || item_id == "wood"
        || item_id == "stone"
}

/// Tauri command: interact
/// Right-click / F near an NPC or animal:
/// - If holding a giftable item near a villager -> gives the gift (+100 pts if favorite, +40 pts normal)!
/// - Otherwise -> chats with villager (+25 pts) or pets animal!
#[tauri::command]
pub fn interact(aim_x: Option<i32>, aim_y: Option<i32>, state: State<'_, GameState>) -> InteractionResult {
    let player = {
        let mut p = state.player.lock().unwrap();
        if let (Some(ax), Some(ay)) = (aim_x, aim_y) {
            let adx = ax - p.x;
            let ady = ay - p.y;
            if adx != 0 || ady != 0 {
                p.direction = if adx.abs() >= ady.abs() {
                    if adx > 0 { crate::models::player::Direction::East } else { crate::models::player::Direction::West }
                } else if ady > 0 {
                    crate::models::player::Direction::South
                } else {
                    crate::models::player::Direction::North
                };
            }
        }
        p.clone()
    };
    let (dx, dy) = player.direction.to_delta();
    let (target_x, target_y) = match (aim_x, aim_y) {
        (Some(ax), Some(ay)) if (ax - player.x).abs() <= 3 && (ay - player.y).abs() <= 3 => (ax, ay),
        _ => (player.x + dx, player.y + dy),
    };

    let slot_idx = *state.selected_slot.lock().unwrap();
    let held_item = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx).and_then(|s| s.clone())
    };

    // Check if an NPC or animal is on the clicked/facing tile, adjacent, or within Chebyshev distance <= 2 (<= 3 when clicked!)
    {
        let mut npcs = state.npcs.lock().unwrap();
        let npc_idx = npcs
            .iter()
            .position(|n| n.x == target_x && n.y == target_y)
            .or_else(|| {
                if aim_x.is_some() {
                    npcs.iter().position(|n| {
                        (n.x - target_x).abs() <= 1
                            && (n.y - target_y).abs() <= 1
                            && (n.x - player.x).abs() <= 3
                            && (n.y - player.y).abs() <= 3
                    })
                } else {
                    None
                }
            })
            .or_else(|| {
                npcs.iter().position(|n| (n.x - player.x).abs() + (n.y - player.y).abs() == 1)
            })
            .or_else(|| {
                npcs.iter().position(|n| (n.x - player.x).abs() <= 2 && (n.y - player.y).abs() <= 2)
            });

        if let Some(idx) = npc_idx {
            let npc = &mut npcs[idx];
            npc.face_towards(player.x, player.y);
            npc.state = "idle".to_string();
            npc.pause_timer = npc.pause_timer.max(6.5);
            npc.attentive_timer = npc.attentive_timer.max(8.0);
            npc.attentive_cooldown = 0.0;

            // Gift-giving to villagers!
            if !npc.is_animal {
                if let Some(ref item) = held_item {
                    if is_giftable(&item.category, &item.item_id) {
                        let mut inv = state.inventory.lock().unwrap();
                        if inventory::consume_from_slot(&mut inv, slot_idx) {
                            let is_luxury = item.item_id == "diamond" || item.item_id == "aether_crystal";
                            let is_fav = is_luxury || item.item_id == npc.favorite_gift;
                            let pts = if is_luxury { 150 } else if is_fav { 100 } else { 40 };
                            npc.add_affinity(pts);
                            if is_luxury {
                                npc.jealousy_level = (npc.jealousy_level - 35.0).max(0.0);
                            }
                            let ll_hit = npc.apply_psychology(
                                if is_fav { 20.0 } else { 10.0 },
                                if is_fav { 10.0 } else { 4.0 },
                                if is_fav { 22.0 } else { 12.0 },
                                "gift",
                            );
                            let ll_bonus = if ll_hit { " (✨ Bahasa Cinta 1.7x!)" } else { "" };
                            let msg = if is_fav {
                                npc.last_memory = format!("kamu memberiku {} favoritku", item.name);
                                format!("Wah, {} favoritku! Terima kasih banyak! ♥♥♥ (+1 Hati){}", item.name, ll_bonus)
                            } else {
                                npc.last_memory = format!("kamu memberiku {}", item.name);
                                format!("Makasih banyak untuk {} ini! Aku suka sekali ♥{}", item.name, ll_bonus)
                            };
                            npc.trigger_reaction(if is_fav { "heart" } else { "happy" }, msg.clone(), 4.5);
                            return InteractionResult {
                                success: true,
                                entity_id: npc.entity_id.clone(),
                                action: "gift".to_string(),
                                message: msg,
                            };
                        }
                    }
                }
                // Normal chat builds friendship + psychological Intimacy & Words of Affirmation!
                npc.add_affinity(25);
                npc.apply_psychology(12.0, 4.0, 8.0, "words");
                let emote = match npc.relationship_status.as_str() {
                    "Pasangan" => "heart",
                    "Pacar" => "blush",
                    "Sahabat" | "Anak" => "happy",
                    _ => "wave",
                };
                npc.mood_emote = emote.to_string();
                npc.emote_timer = 3.5;
            } else {
                // Smart Animal Livestock & Breeding Interaction!
                let species = npcs[idx].animal_species();
                let (fav_feed, fav_feed_name) = crate::game::npc::NpcData::species_favorite_feed(&npcs[idx].sprite_key);
                let is_farm_animal = matches!(species, "cow" | "goat" | "sheep" | "chicken" | "duck" | "horse" | "rabbit");

                // 1. Feeding favorite food (or farm-grown Carrot/Corn!) -> Tame + Heal + Breeding Love Mode + Organic Compost Fertilizer!
                if let Some(ref item) = held_item {
                    let accepts_feed = item.item_id == fav_feed
                        || (item.item_id == "carrot" && matches!(species, "horse" | "deer" | "rabbit" | "fox" | "cow" | "goat" | "sheep"))
                        || (item.item_id == "corn" && matches!(species, "cow" | "goat" | "sheep" | "chicken" | "duck"));
                    if accepts_feed {
                        let feed_used_name = item.name.clone();
                        let mut inv = state.inventory.lock().unwrap();
                        if inventory::consume_from_slot(&mut inv, slot_idx) {
                            let got_compost = if is_farm_animal {
                                inventory::add_item(&mut inv, "fertilizer", 1)
                            } else {
                                false
                            };
                            let compost_tag = if got_compost { " (+1 🌱 Pupuk Kompos!)" } else { "" };
                            npcs[idx].ensure_animal_hp();
                            npcs[idx].animal_hp = npcs[idx].animal_max_hp;
                            npcs[idx].is_tamed = true;
                            npcs[idx].in_love_timer = 30.0;
                            let ax = npcs[idx].x;
                            let ay = npcs[idx].y;
                            let aname = npcs[idx].name.clone();
                            let is_baby = npcs[idx].is_baby_animal;
                            let eid = npcs[idx].entity_id.clone();

                            if is_baby {
                                npcs[idx].age_days += 1;
                                let msg = format!("🌾 {} makan {} lahap! Tumbuh lebih cepat ♥{}", aname, feed_used_name, compost_tag);
                                npcs[idx].trigger_reaction("heart", msg.clone(), 4.0);
                                return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                            }

                            // O(1) Event-Driven Breeding Check: find a nearby same-species mate also in love!
                            let mate_idx = npcs.iter().position(|other| {
                                other.is_animal
                                    && other.entity_id != eid
                                    && !other.is_baby_animal
                                    && other.animal_species() == species
                                    && other.in_love_timer > 0.0
                                    && other.breed_cooldown <= 0.0
                                    && (other.x - ax).abs() <= 6
                                    && (other.y - ay).abs() <= 6
                            });

                            if let Some(m_idx) = mate_idx {
                                npcs[idx].in_love_timer = 0.0;
                                npcs[idx].breed_cooldown = 45.0;
                                npcs[m_idx].in_love_timer = 0.0;
                                npcs[m_idx].breed_cooldown = 45.0;
                                let bx = (ax + npcs[m_idx].x) / 2;
                                let by = (ay + npcs[m_idx].y) / 2;
                                let baby = crate::game::npc::NpcData::spawn_baby_animal(species, bx, by, npcs.len() + 1);
                                let baby_name = baby.name.clone();
                                npcs.push(baby);
                                let msg = format!("💕 Selamat! Seekor {} baru lahir di peternakanmu! (Dewasa dalam 2 hari){}", baby_name, compost_tag);
                                npcs[idx].trigger_reaction("heart", "💕 Lahir anak baru!", 4.5);
                                return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                            }

                            let msg = format!(
                                "💕 {} makan {} & jatuh cinta!{} Beri makan 1 {} lagi di dekatnya untuk berkembang biak!",
                                aname, feed_used_name, compost_tag, aname
                            );
                            npcs[idx].trigger_reaction("heart", "💕 Ingin punya anak!", 4.2);
                            return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                        }
                    }
                }

                // 2. Non-violent Livestock Harvest (Milk Cow/Goat / Gather Egg / Shear Sheep Wool + Bonus Organic Compost!)
                if npcs[idx].produce_ready && !npcs[idx].is_baby_animal {
                    let mut inv = state.inventory.lock().unwrap();
                    let harvest = match species {
                        "cow" => Some(("milk", "🥛 Susu Sapi Segar")),
                        "goat" => Some(("milk", "🥛 Susu Kambing Segar")),
                        "chicken" => Some(("egg", "🥚 Telur Segar")),
                        "duck" => Some(("egg", "🥚 Telur Bebek Segar")),
                        "sheep" => Some(("wool", "🧶 Wol Domba")),
                        _ => None,
                    };
                    if let Some((prod_id, prod_label)) = harvest {
                        inventory::add_item(&mut inv, prod_id, 1);
                        let got_compost = inventory::add_item(&mut inv, "fertilizer", 1);
                        let compost_note = if got_compost { " +1 🌱 Pupuk Kompos" } else { "" };
                        npcs[idx].produce_ready = false;
                        npcs[idx].produce_timer = 90.0;
                        npcs[idx].is_tamed = true;
                        let eid = npcs[idx].entity_id.clone();
                        let msg = format!("✨ Panen +1 {}{} dari {}! (Jual di Koperasi Desa atau olah jadi Keju/Omelet)", prod_label, compost_note, npcs[idx].name);
                        npcs[idx].trigger_reaction("sparkle", prod_label, 3.5);
                        return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                    }
                }

                // 3. Petting + Helpful Feed Tip
                let npc = &mut npcs[idx];
                npc.mood_emote = "heart".to_string();
                npc.emote_timer = 3.0;
                let extra_feed_tip = if matches!(species, "horse" | "rabbit") {
                    format!("{} / Wortel Manis", fav_feed_name)
                } else if matches!(species, "cow" | "goat" | "sheep") {
                    format!("{} / Jagung / Wortel", fav_feed_name)
                } else {
                    fav_feed_name.to_string()
                };
                let msg = format!("♥ {} senang dielus! (Pakan: {} untuk jinakkan, breeding & +Pupuk Kompos)", npc.name, extra_feed_tip);
                return InteractionResult {
                    success: true,
                    entity_id: npc.entity_id.clone(),
                    action: "talk".to_string(),
                    message: msg,
                };
            }

            let (day, hour) = {
                let clk = state.clock.lock().unwrap();
                (clk.day.max(1) as u32, clk.hour)
            };
            let weather = state.weather.lock().unwrap().clone();
            let message = npc.next_dialogue_contextual(day, hour, &weather);
            return InteractionResult {
                success: true,
                entity_id: npc.entity_id.clone(),
                action: "talk".to_string(),
                message,
            };
        }
    }

    let mut entities = state.entities.lock().unwrap();
    interaction::try_interact(&player, &mut entities)
}

/// Tauri command: engage_npc
/// Tells a nearby NPC to politely pause, face the player, and pay attention while the player
/// browses conversation topics (never walking away mid-menu!).
#[tauri::command]
pub fn engage_npc(state: State<'_, GameState>, entity_id: String, duration_secs: f32) -> bool {
    let player = state.player.lock().unwrap().clone();
    let mut npcs = state.npcs.lock().unwrap();
    if let Some(npc) = npcs.iter_mut().find(|n| n.entity_id == entity_id) {
        let clamped = duration_secs.clamp(0.0, 20.0);
        if clamped > 0.0 {
            npc.face_towards(player.x, player.y);
            npc.state = "idle".to_string();
            npc.attentive_timer = clamped;
            npc.attentive_cooldown = 0.0;
            npc.pause_timer = npc.pause_timer.max(clamped.min(4.0));
        } else {
            npc.attentive_timer = 0.0;
        }
        return true;
    }
    false
}
