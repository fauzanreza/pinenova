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
                loop {
                    std::thread::sleep(tick_duration);

                    let state: State<GameState> = handle.state();
                    let is_running = *state.is_running.lock().unwrap();

                    if is_running {
                        // Advance game clock
                        {
                            let mut clock = state.clock.lock().unwrap();
                            clock.tick(0.033); // ~33ms per tick
                        }

                        // Build tick payload
                        let player = state.player.lock().unwrap().clone();
                        let clock = state.clock.lock().unwrap();

                        let payload = GameTickPayload {
                            player,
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
            commands::world_api::get_entities,
            commands::world_api::get_game_time,
            commands::interaction::interact,
            commands::save::get_worlds,
            commands::save::create_world,
            commands::save::delete_world,
            commands::save::rename_world,
            commands::save::load_world,
            commands::save::save_game,
        ])
        .run(tauri::generate_context!())
        .expect("error while running pinenova");
}
