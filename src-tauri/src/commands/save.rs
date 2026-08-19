use tauri::State;
use crate::game::state::GameState;
use crate::game::save as save_system;
use crate::models::save::WorldMetadata;
use rand::Rng;

/// Tauri command: get_worlds
#[tauri::command]
pub fn get_worlds() -> Result<Vec<WorldMetadata>, String> {
    save_system::list_worlds()
}

/// Tauri command: create_world
#[tauri::command]
pub fn create_world(name: String, width: i32, height: i32, terrain: String, structure: String, state: State<'_, GameState>) -> Result<String, String> {
    // Sanitize name for ID (simple implementation)
    let world_id = name.to_lowercase().replace(" ", "_").replace(|c: char| !c.is_ascii_alphanumeric() && c != '_', "");
    let seed: u32 = rand::thread_rng().gen();
    
    // Set game state for new world
    {
        *state.world_seed.lock().unwrap() = seed;
        let mut clock = state.clock.lock().unwrap();
        clock.hour = 7.0; // Start at 7 AM
        clock.day = 1;
        
        let mut player = state.player.lock().unwrap();
        player.x = width / 2; // Default spawn
        player.y = height / 2;
        
        *state.entities.lock().unwrap() = vec![];
        *state.world.lock().unwrap() = crate::game::world::generate_world(seed, width, height, &terrain, &structure);
        
        // Mark as active
        *state.active_world_id.lock().unwrap() = Some(world_id.clone());
        *state.active_world_name.lock().unwrap() = Some(name.clone());
        *state.is_running.lock().unwrap() = true;
    }
    
    // Create initial save
    let player = state.player.lock().unwrap();
    let entities = state.entities.lock().unwrap();
    let clock = state.clock.lock().unwrap();
    
    let save = save_system::create_save(&world_id, &name, &player, &entities, &clock, seed, width, height, &terrain, &structure);
    save_system::write_save(&save)?;
    
    Ok(world_id)
}

/// Tauri command: delete_world
#[tauri::command]
pub fn delete_world(world_id: String) -> Result<(), String> {
    save_system::delete_world(&world_id)
}

/// Tauri command: load_world
#[tauri::command]
pub fn load_world(world_id: String, state: State<'_, GameState>) -> Result<String, String> {
    let save = save_system::read_save(&world_id)?;

    // Restore state
    *state.player.lock().unwrap() = save.player;
    *state.entities.lock().unwrap() = save.entities;
    let mut clock = state.clock.lock().unwrap();
    clock.hour = save.game_hour;
    clock.day = save.game_day;
    *state.world_seed.lock().unwrap() = save.world_seed;
    *state.world.lock().unwrap() = crate::game::world::generate_world(save.world_seed, save.width, save.height, &save.terrain_type, &save.structure_type);
    
    // Mark as active
    *state.active_world_id.lock().unwrap() = Some(world_id.clone());
    *state.active_world_name.lock().unwrap() = Some(save.metadata.save_name);
    *state.is_running.lock().unwrap() = true;

    Ok(format!("World loaded: {}", world_id))
}

/// Tauri command: save_game
#[tauri::command]
pub fn save_game(state: State<'_, GameState>) -> Result<String, String> {
    let active_world_id = state.active_world_id.lock().unwrap().clone();
    let active_world_name = state.active_world_name.lock().unwrap().clone();
    
    if let (Some(world_id), Some(world_name)) = (active_world_id, active_world_name) {
        let player = state.player.lock().unwrap();
        let entities = state.entities.lock().unwrap();
        let clock = state.clock.lock().unwrap();
        let seed = *state.world_seed.lock().unwrap();
        let world = state.world.lock().unwrap();
        let width = world.width;
        let height = world.height;
        // In a real implementation, terrain_type might be stored on WorldData or GameState.
        // For simplicity, we can read the existing save file to get it back, or we add it to GameState.
        // Let's add it to WorldData so it's always accessible. But since we didn't, let's just default to Forest 
        // or read the old save file for now.
        let terrain_type = match save_system::read_save(&world_id) {
            Ok(existing_save) => existing_save.terrain_type,
            Err(_) => "Forest".to_string(), // Fallback
        };
        let structure_type = match save_system::read_save(&world_id) {
            Ok(existing_save) => existing_save.structure_type,
            Err(_) => "None".to_string(), // Fallback
        };

        let save = save_system::create_save(&world_id, &world_name, &player, &entities, &clock, seed, width, height, &terrain_type, &structure_type);
        save_system::write_save(&save)?;
        Ok(format!("Game saved to world: {}", world_id))
    } else {
        Err("No active world to save".to_string())
    }
}

/// Tauri command: rename_world
#[tauri::command]
pub fn rename_world(world_id: String, new_name: String) -> Result<(), String> {
    let mut save = save_system::read_save(&world_id)?;
    save.metadata.save_name = new_name;
    save_system::write_save(&save)?;
    Ok(())
}
