#![allow(dead_code)]

pub mod models;
pub mod game;
pub mod commands;

use std::path::PathBuf;
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{Emitter, Manager, State};
use game::state::GameState;
use rand::Rng;
use serde::Serialize;

static APP_BASE_DIR: OnceLock<PathBuf> = OnceLock::new();

/// Writable base data directory for saves, mods, and blueprints.
/// - On Android/iOS: initialized from `app.path().app_data_dir()` inside `setup()`.
/// - On Desktop: uses current working directory to preserve existing local saves.
pub fn app_base_dir() -> PathBuf {
    if let Some(dir) = APP_BASE_DIR.get() {
        return dir.clone();
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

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

/// Clean cross-platform app exit (works on Android, Windows, macOS & Linux).
#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Generate world seed
    let seed: u32 = rand::thread_rng().gen();
    println!("Pinenova starting with world seed: {}", seed);

    tauri::Builder::default()
        .setup(|app| {
            #[cfg(mobile)]
            {
                if let Ok(data_dir) = app.path().app_data_dir() {
                    let _ = std::fs::create_dir_all(&data_dir);
                    let _ = APP_BASE_DIR.set(data_dir);
                }
            }
            #[cfg(desktop)]
            {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.set_icon(tauri::include_image!("icons/icon.png"));
                }
            }
            let handle = app.handle().clone();

            // Authoritative game loop thread (~30 ticks/sec)
            std::thread::spawn(move || {
                let tick_duration = Duration::from_millis(33);
                let mut last_simulated_day: i32 = 1;
                let mut wildlife_timer: f32 = 6.0;
                let mut wildlife_seq: u32 = 100;
                let mut ambient_chat_timer: f32 = 5.0;
                let mut ecology_timer: f32 = 1.5;
                let mut crop_tick_timer: f32 = 0.0;
                let mut cached_blocked: std::collections::HashSet<(i32, i32)> = std::collections::HashSet::new();
                let mut last_block_key: (i32, i32, u64) = (i32::MIN, i32::MIN, u64::MAX);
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
                                // Gradual hunger drain (~0.25/sec, faster if player is ill!)
                                let sick = p.illness.is_some();
                                p.hunger = (p.hunger - (if sick { 0.38 } else { 0.25 }) * 0.033).max(0.0);
                                if p.hunger <= 0.0 {
                                    p.health = (p.health - 1.5 * 0.033).max(0.0);
                                } else if !sick && p.hunger >= 75.0 && p.health < p.max_health {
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
                            let (seed, terrain, structure, world_w, world_h) = {
                                let world = state.world.lock().unwrap();
                                (world.seed, world.terrain_type.clone(), world.structure_type.clone(), world.width, world.height)
                            };
                            let mut npcs = state.npcs.lock().unwrap();

                            let mut news = Vec::new();
                            if current_day > last_simulated_day {
                                last_simulated_day = current_day;
                                let prev_w = state.weather.lock().unwrap().clone();
                                let prev_wet = prev_w == "rain" || prev_w == "storm";
                                let new_w = commands::inventory::roll_daily_weather();
                                let wet = new_w == "rain" || new_w == "storm";
                                *state.weather.lock().unwrap() = new_w;
                                {
                                    let mut ents = state.entities.lock().unwrap();
                                    commands::inventory::advance_crops(&mut ents, wet);
                                    // Natural Regrowth after Rain: mushrooms & wildflowers sprout organically near the forest!
                                    if prev_wet {
                                        use rand::Rng;
                                        let mut rng = rand::thread_rng();
                                        let mut sprouted = 0;
                                        for k in 0..8 {
                                            if sprouted >= 3 { break; }
                                            let sx = player.x + rng.gen_range(-14..=14);
                                            let sy = player.y + rng.gen_range(-14..=14);
                                            if game::world::infinite::is_within_world_bounds(sx, sy, world_w, world_h)
                                                && game::world::infinite::sample_base_tile_for_mode(seed, &terrain, &structure, sx, sy)
                                                    == models::tilemap::TileType::Grass
                                                && !ents.iter().any(|e| e.x == sx && e.y == sy)
                                            {
                                                let def = if k % 2 == 0 { "resource.mushroom" } else { "resource.flower" };
                                                ents.push(models::entity::EntityInstance {
                                                    entity_id: format!("regrow_{}_{}_{}", current_day, sx, sy),
                                                    definition_id: def.to_string(),
                                                    x: sx,
                                                    y: sy,
                                                    state: String::new(),
                                                    persistent: true,
                                                });
                                                sprouted += 1;
                                            }
                                        }
                                    }
                                    *state.world_version.lock().unwrap() += 1;
                                }
                                state.chunk_cache.lock().unwrap().clear();
                                news = game::npc::simulate_village_day(&mut npcs, seed, &terrain);
                                // Small realistic daily chance (~7% in Survival) of catching a mild illness!
                                if game_mode_now != "creative" {
                                    let mut p = state.player.lock().unwrap();
                                    if p.illness.is_none() {
                                        use rand::Rng;
                                        let mut rng = rand::thread_rng();
                                        let chance = if p.hunger < 35.0 || wet { 0.11 } else { 0.06 };
                                        if rng.gen_bool(chance) {
                                            let kind = if rng.gen_bool(0.5) { "Demam Ringan" } else { "Flu Hutan" };
                                            p.illness = Some(kind.to_string());
                                            p.health = (p.health - 15.0).max(35.0);
                                            news.push(format!(
                                                "🤒 Kamu terkena {}! Pergilah ke Klinik (Dokter Sari) untuk berobat (35 G).",
                                                kind
                                            ));
                                        }
                                    }
                                }
                                {
                                    let mut buildings = state.buildings.lock().unwrap();
                                    let b_news = game::building::advance_contractor_sites(&mut buildings);
                                    news.extend(b_news);

                                    // Daily Business & Rental House Passive Income Payout!
                                    let habitable_houses = buildings.iter().filter(|b| b.is_habitable && b.phase >= 2).count();
                                    let mut p = state.player.lock().unwrap();
                                    let (biz_inc, rent_inc) = game::economy::compute_daily_passive_income(&p.owned_businesses, habitable_houses);
                                    let total_inc = biz_inc + rent_inc;
                                    if total_inc > 0 {
                                        p.gold += total_inc;
                                        news.push(format!(
                                            "💰 Laporan Bisnis Pagi: +{} G cair! (Bisnis: +{} G • Sewa {} Rumah: +{} G)",
                                            total_inc, biz_inc, habitable_houses, rent_inc
                                        ));
                                    }
                                }
                                // Announce Daily Market Trend or Weekly Festival Lampion!
                                let market = game::economy::get_daily_market(current_day);
                                news.push(format!("{} — {}", market.title, market.description));

                                // Cute Child Milestone: player's child occasionally brings a small gift in the morning!
                                if let Some(kid) = npcs.iter().find(|n| n.age_stage == "child" && n.relationship_status == "Anak") {
                                    use rand::Rng;
                                    if rand::thread_rng().gen_bool(0.35) {
                                        let mut inv = state.inventory.lock().unwrap();
                                        game::inventory::add_item(&mut inv, "apple", 1);
                                        news.push(format!("🍎 {} berlari memelukmu & memberi 1x Apel Hutan! (\"Buat Ayah/Ibu biar semangat!\")", kid.name));
                                    }
                                }
                            } else if current_day < last_simulated_day {
                                last_simulated_day = current_day;
                            }

                            let held_item_id: Option<String> = {
                                let slot = *state.selected_slot.lock().unwrap();
                                let inv = state.inventory.lock().unwrap();
                                inv.get(slot).and_then(|s| s.as_ref().map(|i| i.item_id.clone()))
                            };
                            // O(1) amortized solid-obstacle cache (fences, houses, trees, rocks & custom buildings!)
                            // Only rebuilds when player enters a new 16x16 chunk or world_version changes!
                            let cur_cx = player.x.div_euclid(game::world::infinite::INF_CHUNK_SIZE);
                            let cur_cy = player.y.div_euclid(game::world::infinite::INF_CHUNK_SIZE);
                            let cur_ver = *state.world_version.lock().unwrap();
                            if (cur_cx, cur_cy, cur_ver) != last_block_key {
                                last_block_key = (cur_cx, cur_cy, cur_ver);
                                let mut chunk_ents = Vec::new();
                                for dy in -1..=1 {
                                    for dx in -1..=1 {
                                        chunk_ents.extend(state.get_or_generate_chunk(cur_cx + dx, cur_cy + dy).entities);
                                    }
                                }
                                let buildings = state.buildings.lock().unwrap();
                                cached_blocked = game::collision::collect_blocking_tiles(&chunk_ents, &buildings);
                            }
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
                                    &structure,
                                    world_w,
                                    world_h,
                                    (player.x, player.y),
                                    held_item_id.as_deref(),
                                    &others,
                                    &cached_blocked,
                                );
                            }
                            wildlife_timer += 0.033;
                            if wildlife_timer >= 8.0 {
                                wildlife_timer = 0.0;
                                game::npc::tick_wildlife_ecosystem(
                                    &mut npcs,
                                    player.x,
                                    player.y,
                                    seed,
                                    &terrain,
                                    &structure,
                                    world_w,
                                    world_h,
                                    current_hour,
                                    &mut wildlife_seq,
                                );
                            }
                            ecology_timer += 0.033;
                            if ecology_timer >= 2.5 {
                                ecology_timer = 0.0;
                                let weather_now = state.weather.lock().unwrap().clone();
                                let ents = state.entities.lock().unwrap();
                                game::npc::ecology::update_ecology_behaviors(
                                    &mut npcs,
                                    &ents,
                                    (player.x, player.y),
                                    &weather_now,
                                    current_hour,
                                    seed,
                                    &terrain,
                                    &structure,
                                );
                            }
                            crop_tick_timer += 0.033;
                            if crop_tick_timer >= 210.0 {
                                crop_tick_timer = 0.0;
                                if (6.0..=19.5).contains(&current_hour) {
                                    let weather_now = state.weather.lock().unwrap().clone();
                                    let is_raining = weather_now == "rain" || weather_now == "storm";
                                    let grew = {
                                        let mut ents = state.entities.lock().unwrap();
                                        commands::inventory::tick_watered_crops(&mut ents, is_raining)
                                    };
                                    if grew {
                                        state.chunk_cache.lock().unwrap().clear();
                                        *state.world_version.lock().unwrap() += 1;
                                    }
                                }
                            }
                            ambient_chat_timer += 0.033;
                            if ambient_chat_timer >= 12.0 {
                                ambient_chat_timer = 0.0;
                                let weather_now = state.weather.lock().unwrap().clone();
                                game::npc::tick_ambient_social_chatter(
                                    &mut npcs,
                                    player.x,
                                    player.y,
                                    &weather_now,
                                    current_hour,
                                    current_day,
                                    player.illness.is_some(),
                                    player.mounted_vehicle.is_some(),
                                );
                                // Proactive Partner Morning Breakfast Initiative (06:30..10:30, once/day when nearby!)
                                if (6.5..=10.5).contains(&current_hour) {
                                    if let Some(sp) = npcs.iter_mut().find(|n| {
                                        !n.is_animal
                                            && n.spouse_id.as_deref() == Some("player")
                                            && n.proactive_done_day < current_day
                                            && n.mood_state != "Merajuk"
                                            && n.mood_state != "Cemburu"
                                            && (n.x - player.x).abs() <= 5
                                            && (n.y - player.y).abs() <= 5
                                    }) {
                                        sp.proactive_done_day = current_day;
                                        sp.face_towards(player.x, player.y);
                                        sp.trigger_reaction(
                                            "heart",
                                            "Selamat pagi sayang! Aku buatin sarapan Telur Dadar biar kamu semangat hari ini 🍳♥",
                                            5.5,
                                        );
                                        let mut inv = state.inventory.lock().unwrap();
                                        game::inventory::add_item(&mut inv, "omelette", 1);
                                        news.push(format!("🍳 {} menghampirimu & memberi 1x Telur Dadar Hangat untuk sarapan! ♥", sp.name));
                                    }
                                }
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
            commands::interaction::engage_npc,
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
            commands::inventory::dig_mine_shaft,
            commands::inventory::get_shop_offers,
            commands::inventory::buy_shop_item,
            commands::inventory::sell_inventory_item,
            commands::inventory::get_business_portfolio,
            commands::inventory::invest_business,
            commands::inventory::sleep_until_morning,
            commands::social::propose_dating,
            commands::social::propose_marriage,
            commands::social::have_child_with_spouse,
            commands::social::hug_npc,
            commands::social::kiss_npc,
            commands::social::discuss_polygamy,
            commands::social::talk_with_topic,
            commands::social::trigger_date_spot,
            commands::social::toggle_follow_player,
            commands::social::creative_set_affinity,
            commands::social::intimate_with_spouse,
            commands::social::fulfill_partner_desire,
            commands::social::clinic_service,
            commands::social::toggle_baby_crib,
            commands::social::spouse_care_at_home,
            commands::social::set_player_gender,
            commands::mods::list_mods,
            commands::mods::reload_mods,
            commands::mods::toggle_mod,
            commands::mods::export_mod_template,
            commands::mods::export_skin_template,
            commands::mods::open_folder_path,
            commands::mods::get_quests,
            commands::mods::claim_quest,
            commands::building::list_blueprints,
            commands::building::save_blueprint,
            commands::building::calculate_blueprint_rab,
            commands::building::get_placed_buildings,
            commands::building::start_building_diy,
            commands::building::hire_contractor_building,
            commands::building::place_interior_furniture,
            commands::building::get_civic_status,
            commands::building::set_home_base,
            commands::mine::get_mine_floor,
            commands::mine::mine_break_tile,
            commands::mine::mine_use_item,
            commands::mine::mine_combat_action,
            commands::vehicle::toggle_mount_vehicle,
            commands::vehicle::refuel_mounted_vehicle,
            commands::building::fast_travel_home,
            exit_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running pinenova");
}
