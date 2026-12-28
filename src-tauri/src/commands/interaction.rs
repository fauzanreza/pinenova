use tauri::State;
use crate::game::inventory;
use crate::game::state::GameState;
use crate::game::interaction::{self, InteractionResult};

fn is_giftable(category: &str, item_id: &str) -> bool {
    category == "food"
        || item_id == "flower"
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
            npc.pause_timer = 3.5;

            // Gift-giving to villagers!
            if !npc.is_animal {
                if let Some(ref item) = held_item {
                    if is_giftable(&item.category, &item.item_id) {
                        let mut inv = state.inventory.lock().unwrap();
                        if inventory::consume_from_slot(&mut inv, slot_idx) {
                            let is_fav = item.item_id == npc.favorite_gift;
                            let pts = if is_fav { 100 } else { 40 };
                            npc.add_affinity(pts);
                            let ll_hit = npc.apply_psychology(
                                if is_fav { 20.0 } else { 10.0 },
                                if is_fav { 10.0 } else { 4.0 },
                                if is_fav { 22.0 } else { 12.0 },
                                "gift",
                            );
                            let ll_bonus = if ll_hit { " (✨ Bahasa Cinta 1.7x!)" } else { "" };
                            let msg = if is_fav {
                                format!("Wah, {} favoritku! Terima kasih banyak! ♥♥♥ (+1 Hati){}", item.name, ll_bonus)
                            } else {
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
                npc.mood_emote = "heart".to_string();
                npc.emote_timer = 3.0;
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
