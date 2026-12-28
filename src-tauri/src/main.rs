// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
#![allow(dead_code)]

mod models;
mod game;
mod commands;

use std::time::Duration;
use tauri::{Emitter, Manager, State};
use game::state::GameState;
use rand::Rng;
use serde::Serialize;

/// Payload broadcast to Phaser every tick.
#[derive(Serialize, Clone)]
struct GameTickPayload {
    player: models::player::PlayerData,
    npcs: Vec<game::npc::NpcData>,
    inventory: Vec<Option<game::inventory::InventorySlot>>,
    selected_slot: usize,
    world_version: u64,
    weather: String,
    game_mode: String,
    village_news: Vec<String>,
    time: String,
    hour: f32,
    day: i32,
    period: game::time::TimePeriod,
}

fn main() {
    // Generate world seed
    let seed: u32 = rand::thread_rng().gen();
    println!("Pinenova starting with world seed: {}", seed);

    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();

            // Authoritative game loop thread (~30 ticks/sec)
            std::thread::spawn(move || {
                let tick_duration = Duration::from_millis(33);
                let mut last_simulated_day: i32 = 1;
                loop {
                    std::thread::sleep(tick_duration);

                    let state: State<GameState> = handle.state();
                    let is_running = *state.is_running.lock().unwrap();

                    if is_running {
                        // Advance game clock
                        let (current_hour, current_day) = {
                            let mut clock = state.clock.lock().unwrap();
                            clock.tick(0.033); // ~33ms per tick
                            (clock.hour, clock.day)
                        };

                        // Update player survival stats (Hunger & Health — disabled in Creative Mode!)
                        let game_mode_now = state.game_mode.lock().unwrap().clone();
                        let player = {
                            let mut p = state.player.lock().unwrap();
                            if game_mode_now == "creative" {
                                p.health = p.max_health;
                                p.hunger = p.max_hunger;
                            } else {
                                // Gradual hunger drain (~0.25/sec)
                                p.hunger = (p.hunger - 0.25 * 0.033).max(0.0);
                                if p.hunger <= 0.0 {
                                    p.health = (p.health - 1.5 * 0.033).max(0.0);
                                } else if p.hunger >= 75.0 && p.health < p.max_health {
                                    p.health = (p.health + 1.0 * 0.033).min(p.max_health);
                                }
                                if p.health <= 0.0 {
                                    p.x = 0;
                                    p.y = 0;
                                    p.health = p.max_health * 0.6;
                                    p.hunger = p.max_hunger * 0.6;
                                }
                            }
                            p.clone()
                        };

                        // Tick AI NPCs + lightweight daily village family simulation
                        let (npcs_snapshot, village_news) = {
                            let (seed, terrain) = {
                                let world = state.world.lock().unwrap();
                                (world.seed, world.terrain_type.clone())
                            };
                            let mut npcs = state.npcs.lock().unwrap();

                            let mut news = Vec::new();
                            if current_day > last_simulated_day {
                                last_simulated_day = current_day;
                                let new_w = commands::inventory::roll_daily_weather();
                                let wet = new_w == "rain" || new_w == "storm";
                                *state.weather.lock().unwrap() = new_w;
                                {
                                    let mut ents = state.entities.lock().unwrap();
                                    commands::inventory::advance_crops(&mut ents, if wet { 2 } else { 1 });
                                    *state.world_version.lock().unwrap() += 1;
                                }
                                state.chunk_cache.lock().unwrap().clear();
                                news = game::npc::simulate_village_day(&mut npcs, seed, &terrain);
                            } else if current_day < last_simulated_day {
                                last_simulated_day = current_day;
                            }

                            let held_item_id: Option<String> = {
                                let slot = *state.selected_slot.lock().unwrap();
                                let inv = state.inventory.lock().unwrap();
                                inv.get(slot).and_then(|s| s.as_ref().map(|i| i.item_id.clone()))
                            };
                            let positions: Vec<(i32, i32)> = npcs.iter().map(|n| (n.x, n.y)).collect();
                            for i in 0..npcs.len() {
                                let others: Vec<(i32, i32)> = positions
                                    .iter()
                                    .enumerate()
                                    .filter(|(idx, _)| *idx != i)
                                    .map(|(_, pos)| *pos)
                                    .collect();
                                npcs[i].tick(
                                    0.033,
                                    current_hour,
                                    seed,
                                    &terrain,
                                    (player.x, player.y),
                                    held_item_id.as_deref(),
                                    &others,
                                );
                            }
                            (npcs.clone(), news)
                        };

                        // Build tick payload
                        let clock = state.clock.lock().unwrap();
                        let inventory = state.inventory.lock().unwrap().clone();
                        let selected_slot = *state.selected_slot.lock().unwrap();
                        let world_version = *state.world_version.lock().unwrap();
                        let weather = state.weather.lock().unwrap().clone();

                        let payload = GameTickPayload {
                            player,
                            npcs: npcs_snapshot,
                            inventory,
                            selected_slot,
                            world_version,
                            weather,
                            game_mode: game_mode_now,
                            village_news,
                            time: clock.to_string_formatted(),
                            hour: clock.hour,
                            day: clock.day,
                            period: clock.get_period(),
                        };

                        // Broadcast to frontend
                        let _ = handle.emit("game_tick", payload);
                    }
                }
            });

            println!("Pinenova game loop started.");
            Ok(())
        })
        .manage(GameState::new(0))
        .invoke_handler(tauri::generate_handler![
            commands::movement::handle_move,
            commands::movement::get_player_state,
            commands::world_api::get_world_data,
            commands::world_api::get_chunks_batch,
            commands::world_api::get_entities,
            commands::world_api::get_game_time,
            commands::interaction::interact,
            commands::save::get_worlds,
            commands::save::create_world,
            commands::save::delete_world,
            commands::save::rename_world,
            commands::save::load_world,
            commands::save::save_game,
            commands::save::set_game_running,
            commands::inventory::select_hotbar_slot,
            commands::inventory::swap_inventory_slots,
            commands::inventory::get_crafting_recipes,
            commands::inventory::get_all_items,
            commands::inventory::creative_give_item,
            commands::inventory::craft_item,
            commands::inventory::use_equipped_item,
            commands::inventory::get_shop_offers,
            commands::inventory::buy_shop_item,
            commands::inventory::sell_inventory_item,
            commands::inventory::sleep_until_morning,
            commands::social::propose_dating,
            commands::social::propose_marriage,
            commands::social::have_child_with_spouse,
            commands::social::hug_npc,
            commands::social::kiss_npc,
            commands::social::toggle_follow_player,
            commands::social::creative_set_affinity,
            commands::social::intimate_with_spouse,
            commands::social::fulfill_partner_desire,
            commands::mods::list_mods,
            commands::mods::reload_mods,
            commands::mods::toggle_mod,
            commands::mods::export_mod_template,
            commands::mods::export_skin_template,
            commands::mods::open_folder_path,
            commands::mods::get_quests,
            commands::mods::claim_quest,
        ])
        .run(tauri::generate_context!())
        .expect("error while running pinenova");
}
