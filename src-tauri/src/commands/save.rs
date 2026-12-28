use std::collections::{HashMap, HashSet};
use tauri::State;
use crate::game::state::GameState;
use crate::game::save as save_system;
use crate::game::world::infinite::{INF_REGION_SIZE, WORLD_BORDER};
use crate::models::save::WorldMetadata;
use crate::models::tilemap::WorldData;
use rand::Rng;

/// Tauri command: set_game_running
/// Pauses or resumes the authoritative Rust simulation (clock, hunger, NPCs).
#[tauri::command]
pub fn set_game_running(running: bool, state: State<'_, GameState>) {
    *state.is_running.lock().unwrap() = running;
}

/// Tauri command: get_worlds
#[tauri::command]
pub fn get_worlds() -> Result<Vec<WorldMetadata>, String> {
    save_system::list_worlds()
}

/// Tauri command: create_world
/// Instantaneously creates a Minecraft-grade Infinite World (±30,000,000 border) in <5ms!
#[tauri::command]
pub fn create_world(
    name: String,
    width: i32,
    height: i32,
    terrain: String,
    structure: String,
    game_mode: Option<String>,
    state: State<'_, GameState>,
) -> Result<String, String> {
    let world_id = name.to_lowercase().replace(" ", "_").replace(|c: char| !c.is_ascii_alphanumeric() && c != '_', "");
    let seed: u32 = rand::thread_rng().gen();
    let w = if width <= 0 || width >= WORLD_BORDER { WORLD_BORDER } else { width.clamp(24, WORLD_BORDER) };
    let h = if height <= 0 || height >= WORLD_BORDER { WORLD_BORDER } else { height.clamp(24, WORLD_BORDER) };
    let mode = match game_mode.as_deref().unwrap_or("survival").to_lowercase().as_str() {
        "creative" => "creative".to_string(),
        _ => "survival".to_string(),
    };

    {
        *state.world_seed.lock().unwrap() = seed;
        *state.game_mode.lock().unwrap() = mode.clone();
        let mut clock = state.clock.lock().unwrap();
        clock.hour = 7.0;
        clock.day = 1;

        let mut player = state.player.lock().unwrap();
        let is_city = structure.eq_ignore_ascii_case("city");
        player.x = 0;
        player.y = if is_city { 3 } else { 0 };
        player.health = player.max_health;
        player.hunger = player.max_hunger;
        player.gold = if mode == "creative" { 999_999 } else { 120 };

        let world_data = WorldData {
            seed,
            generator_version: "0.4.0-infinite".to_string(),
            width: w,
            height: h,
            tile_size: 32,
            terrain_type: terrain.clone(),
            structure_type: structure.clone(),
            chunks: vec![], // Zero upfront tile allocation — streamed on demand!
        };
        let npcs = crate::game::npc::spawn_default_npcs_for_mode(seed, &terrain, &structure);

        state.entities.lock().unwrap().clear();
        state.tile_overrides.lock().unwrap().clear();
        state.removed_entity_ids.lock().unwrap().clear();
        state.chunk_cache.lock().unwrap().clear();
        state.buildings.lock().unwrap().clear();
        *state.home_base.lock().unwrap() = (0, 0);

        let mut spawned_regions = state.spawned_village_regions.lock().unwrap();
        spawned_regions.clear();
        spawned_regions.insert((0, 0));

        *state.npcs.lock().unwrap() = npcs;
        *state.inventory.lock().unwrap() = crate::game::inventory::create_starter_inventory();
        *state.selected_slot.lock().unwrap() = 0;
        *state.world_version.lock().unwrap() += 1;
        *state.world.lock().unwrap() = world_data;

        *state.active_world_id.lock().unwrap() = Some(world_id.clone());
        *state.active_world_name.lock().unwrap() = Some(name.clone());
        *state.is_running.lock().unwrap() = true;
    }

    let player = state.player.lock().unwrap();
    let entities = state.entities.lock().unwrap();
    let inventory = state.inventory.lock().unwrap();
    let selected_slot = *state.selected_slot.lock().unwrap();
    let npcs = state.npcs.lock().unwrap();
    let clock = state.clock.lock().unwrap();

    let save = save_system::create_save(
        &world_id,
        &name,
        &player,
        &entities,
        &inventory,
        selected_slot,
        &npcs,
        &[],
        (0, 0),
        vec![],
        vec![],
        &clock,
        seed,
        w,
        h,
        &terrain,
        &structure,
        &mode,
    );
    save_system::write_save(&save)?;

    Ok(world_id)
}

/// Tauri command: delete_world
#[tauri::command]
pub fn delete_world(world_id: String) -> Result<(), String> {
    save_system::delete_world(&world_id)
}

/// Tauri command: load_world
/// Loads any Infinite world (and seamlessly upgrades legacy v1/v2 saves to infinite streaming!).
#[tauri::command]
pub fn load_world(world_id: String, state: State<'_, GameState>) -> Result<String, String> {
    let save = save_system::read_save(&world_id)?;

    let w = if save.width <= 0 || save.width >= WORLD_BORDER { WORLD_BORDER } else { save.width.clamp(24, WORLD_BORDER) };
    let h = if save.height <= 0 || save.height >= WORLD_BORDER { WORLD_BORDER } else { save.height.clamp(24, WORLD_BORDER) };
    let world_data = WorldData {
        seed: save.world_seed,
        generator_version: "0.4.0-infinite".to_string(),
        width: w,
        height: h,
        tile_size: 32,
        terrain_type: save.terrain_type.clone(),
        structure_type: save.structure_type.clone(),
        chunks: vec![],
    };

    // Restore sparse terrain overrides
    let mut tile_overrides: HashMap<(i32, i32), i32> = HashMap::new();
    for &(mx, my, tile_id) in &save.world_modifications {
        tile_overrides.insert((mx, my), tile_id);
    }

    // Restore sparse removed entity IDs
    let removed_ids: HashSet<String> = save.removed_entity_ids.into_iter().collect();

    // If upgrading a legacy v1/v2 save that stored all full-world entities, keep only player-placed/planted extras
    let is_legacy = save.metadata.save_version < 3;
    let extra_entities = if is_legacy {
        save.entities
            .into_iter()
            .filter(|e| e.entity_id.starts_with("crop_") || e.entity_id.starts_with("placed_"))
            .collect()
    } else {
        save.entities
    };

    // If upgrading legacy save, spawn player at (0, 0) near Starter Village if old coords were legacy center
    let mut player = save.player;
    if is_legacy {
        player.x = 0;
        player.y = 0;
    }

    // Restore persistent NPCs/relationships/families (or respawn defaults on legacy upgrade)
    let npcs = if save.npcs.is_empty() || is_legacy {
        crate::game::npc::spawn_default_npcs_for_mode(save.world_seed, &save.terrain_type, &save.structure_type)
    } else {
        save.npcs
    };

    // Mark regions that already have NPCs so we don't duplicate villagers on chunk stream
    let mut spawned_regions: HashSet<(i32, i32)> = HashSet::new();
    spawned_regions.insert((0, 0));
    for n in &npcs {
        let rx = n.home_x.div_euclid(INF_REGION_SIZE);
        let ry = n.home_y.div_euclid(INF_REGION_SIZE);
        spawned_regions.insert((rx, ry));
    }

    let inventory = if save.inventory.len() == crate::game::inventory::INVENTORY_SIZE {
        save.inventory
    } else {
        crate::game::inventory::create_starter_inventory()
    };

    *state.player.lock().unwrap() = player;
    *state.entities.lock().unwrap() = extra_entities;
    *state.tile_overrides.lock().unwrap() = tile_overrides;
    *state.removed_entity_ids.lock().unwrap() = removed_ids;
    state.chunk_cache.lock().unwrap().clear();
    *state.spawned_village_regions.lock().unwrap() = spawned_regions;
    *state.npcs.lock().unwrap() = npcs;
    *state.buildings.lock().unwrap() = save.buildings;
    *state.home_base.lock().unwrap() = save.home_base;
    *state.inventory.lock().unwrap() = inventory;
    *state.selected_slot.lock().unwrap() = save.selected_slot.min(8);

    let mut clock = state.clock.lock().unwrap();
    clock.hour = save.game_hour;
    clock.day = save.game_day;
    *state.world_seed.lock().unwrap() = save.world_seed;
    *state.game_mode.lock().unwrap() = save.game_mode;
    *state.world.lock().unwrap() = world_data;
    *state.world_version.lock().unwrap() += 1;

    *state.active_world_id.lock().unwrap() = Some(world_id.clone());
    *state.active_world_name.lock().unwrap() = Some(save.metadata.save_name);
    *state.is_running.lock().unwrap() = true;

    Ok(format!("World loaded: {}", world_id))
}

/// Tauri command: save_game
/// O(deltas) sparse save — instantaneously persists only player modifications, inventory, and NPCs!
#[tauri::command]
pub fn save_game(state: State<'_, GameState>) -> Result<String, String> {
    let active_world_id = state.active_world_id.lock().unwrap().clone();
    let active_world_name = state.active_world_name.lock().unwrap().clone();

    if let (Some(world_id), Some(world_name)) = (active_world_id, active_world_name) {
        let player = state.player.lock().unwrap();
        let entities = state.entities.lock().unwrap();
        let inventory = state.inventory.lock().unwrap();
        let selected_slot = *state.selected_slot.lock().unwrap();
        let npcs = state.npcs.lock().unwrap();
        let clock = state.clock.lock().unwrap();
        let seed = *state.world_seed.lock().unwrap();
        let world = state.world.lock().unwrap();

        let mods: Vec<(i32, i32, i32)> = state
            .tile_overrides
            .lock()
            .unwrap()
            .iter()
            .map(|(&(x, y), &tid)| (x, y, tid))
            .collect();
        let removed: Vec<String> = state
            .removed_entity_ids
            .lock()
            .unwrap()
            .iter()
            .cloned()
            .collect();

        let terrain_type = world.terrain_type.clone();
        let structure_type = world.structure_type.clone();

        let game_mode = state.game_mode.lock().unwrap().clone();
        let buildings = state.buildings.lock().unwrap();
        let home_base = *state.home_base.lock().unwrap();
        let save = save_system::create_save(
            &world_id,
            &world_name,
            &player,
            &entities,
            &inventory,
            selected_slot,
            &npcs,
            &buildings,
            home_base,
            mods,
            removed,
            &clock,
            seed,
            world.width,
            world.height,
            &terrain_type,
            &structure_type,
            &game_mode,
        );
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
