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
pub fn interact(state: State<'_, GameState>) -> InteractionResult {
    let player = state.player.lock().unwrap().clone();
    let (dx, dy) = player.direction.to_delta();
    let target_x = player.x + dx;
    let target_y = player.y + dy;

    let slot_idx = *state.selected_slot.lock().unwrap();
    let held_item = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx).and_then(|s| s.clone())
    };

    // Check if an NPC or animal is on the facing tile, adjacent, or within Chebyshev distance <= 2
    {
        let mut npcs = state.npcs.lock().unwrap();
        let npc_idx = npcs
            .iter()
            .position(|n| n.x == target_x && n.y == target_y)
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

                // 1. Feeding favorite food -> Tame + Heal + Enter Breeding Love Mode (O(1) Pair Check!)
                if let Some(ref item) = held_item {
                    if item.item_id == fav_feed {
                        let mut inv = state.inventory.lock().unwrap();
                        if inventory::consume_from_slot(&mut inv, slot_idx) {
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
                                let msg = format!("🌾 {} makan {} lahap! Tumbuh lebih cepat ♥", aname, fav_feed_name);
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
                                let msg = format!("💕 Selamat! Seekor {} baru lahir di peternakanmu! (Dewasa dalam 2 hari)", baby_name);
                                npcs[idx].trigger_reaction("heart", "💕 Lahir anak baru!", 4.5);
                                return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                            }

                            let msg = format!(
                                "💕 {} makan {} & jatuh cinta! Beri makan 1 {} lagi di dekatnya untuk berkembang biak!",
                                aname, fav_feed_name, aname
                            );
                            npcs[idx].trigger_reaction("heart", "💕 Ingin punya anak!", 4.2);
                            return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                        }
                    }
                }

                // 2. Non-violent Livestock Harvest (Milk Cow / Gather Egg / Shear Sheep Wool!)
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
                        npcs[idx].produce_ready = false;
                        npcs[idx].produce_timer = 90.0;
                        npcs[idx].is_tamed = true;
                        let eid = npcs[idx].entity_id.clone();
                        let msg = format!("✨ Berhasil memanen +1 {} dari {}!", prod_label, npcs[idx].name);
                        npcs[idx].trigger_reaction("sparkle", prod_label, 3.5);
                        return InteractionResult { success: true, entity_id: eid, action: "gift".into(), message: msg };
                    }
                }

                // 3. Petting + Helpful Feed Tip
                let npc = &mut npcs[idx];
                npc.mood_emote = "heart".to_string();
                npc.emote_timer = 3.0;
                let msg = format!("♥ {} senang dielus! (Pakan favorit: {} untuk menjinakkan & breeding)", npc.name, fav_feed_name);
                return InteractionResult {
                    success: true,
                    entity_id: npc.entity_id.clone(),
                    action: "talk".to_string(),
                    message: msg,
                };
            }

            let message = npc.next_dialogue();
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
