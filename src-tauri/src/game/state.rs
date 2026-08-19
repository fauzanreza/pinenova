use std::sync::Mutex;
use crate::models::player::PlayerData;
use crate::models::tilemap::WorldData;
use crate::models::entity::EntityInstance;
use crate::game::time::GameClock;

/// Central authoritative game state.
/// This is the single source of truth for ALL gameplay data.
/// Phaser is a dumb renderer — it reads from this state and
/// never writes to it directly. All mutations go through
/// Tauri commands which validate before applying.
pub struct GameState {
    /// Authoritative player data (position, direction, state)
    pub player: Mutex<PlayerData>,

    /// The world terrain data (tiles, chunks)
    pub world: Mutex<WorldData>,

    /// All entity instances currently in the world
    pub entities: Mutex<Vec<EntityInstance>>,

    /// In-game clock (hour, day, season)
    pub clock: Mutex<GameClock>,

    /// Player inventory (slot-based)
    pub inventory: Mutex<Vec<Option<String>>>,

    /// World seed used for generation (needed for save/load)
    pub world_seed: Mutex<u32>,

    pub active_world_id: Mutex<Option<String>>,
    pub active_world_name: Mutex<Option<String>>,
    pub is_running: Mutex<bool>,
}

impl GameState {
    pub fn new(seed: u32) -> Self {
        // Generate world from seed with default params for the dummy initial state
        let world_data = crate::game::world::generate_world(seed, 50, 50, "Forest", "None");

        // Place initial entities in the world
        let entities = crate::game::world::place_entities(&world_data);

        // Initialize player at spawn point (center of map)
        let player = PlayerData::default();

        Self {
            player: Mutex::new(player),
            world: Mutex::new(world_data),
            entities: Mutex::new(entities),
            clock: Mutex::new(GameClock::new()),
            inventory: Mutex::new(vec![None; 20]), // 20 inventory slots
            world_seed: Mutex::new(seed),
            active_world_id: Mutex::new(None),
            active_world_name: Mutex::new(None),
            is_running: Mutex::new(false),
        }
    }
}
