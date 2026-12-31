use std::collections::{HashMap, HashSet};
use std::sync::Mutex;
use crate::models::player::PlayerData;
use crate::models::tilemap::{TileType, WorldData};
use crate::models::entity::EntityInstance;
use crate::game::inventory::{InventorySlot, create_starter_inventory};
use crate::game::npc::{NpcData, spawn_default_npcs};
use crate::game::building::PlacedBuilding;
use crate::game::time::GameClock;
use crate::game::world::infinite::{
    self, INF_CHUNK_SIZE, WORLD_BORDER, StreamedChunk,
};

/// Central authoritative game state for the Infinite On-Demand Chunk-Streamed world.
/// Never allocates a full-world tile grid — stores only lightweight metadata,
/// sparse player deltas (`tile_overrides`, `removed_entity_ids`, extra `entities`),
/// and a bounded in-memory chunk cache (max 128 chunks = ~2MB RAM).
pub struct GameState {
    pub player: Mutex<PlayerData>,
    pub world: Mutex<WorldData>,
    /// Sparse player-placed / player-planted / watered extra entities
    pub entities: Mutex<Vec<EntityInstance>>,
    /// Sparse terrain modifications made by the player (e.g. tilled Dirt)
    pub tile_overrides: Mutex<HashMap<(i32, i32), i32>>,
    /// Deterministic entity IDs removed by the player (chopped trees, mined rocks, picked flowers, opened chests)
    pub removed_entity_ids: Mutex<HashSet<String>>,
    /// Bounded LRU-style cache of recently generated 16x16 chunks
    pub chunk_cache: Mutex<HashMap<(i32, i32), StreamedChunk>>,
    /// Tracks which 32x32 village regions have already spawned their villagers & animals
    pub spawned_village_regions: Mutex<HashSet<(i32, i32)>>,
    pub npcs: Mutex<Vec<NpcData>>,
    pub buildings: Mutex<Vec<PlacedBuilding>>,
    pub home_base: Mutex<(i32, i32)>,
    pub clock: Mutex<GameClock>,
    pub inventory: Mutex<Vec<Option<InventorySlot>>>,
    pub selected_slot: Mutex<usize>,
    pub world_version: Mutex<u64>,
    pub weather: Mutex<String>, // "sunny" | "rain" | "breeze" | "storm"
    pub game_mode: Mutex<String>, // "survival" | "creative"
    pub world_seed: Mutex<u32>,
    pub active_world_id: Mutex<Option<String>>,
    pub active_world_name: Mutex<Option<String>>,
    pub max_mine_depth: Mutex<i32>,
    pub is_running: Mutex<bool>,
}

impl GameState {
    pub fn new(seed: u32) -> Self {
        let terrain_type = "Forest".to_string();
        let world_data = WorldData {
            seed,
            generator_version: "0.4.0-infinite".to_string(),
            width: WORLD_BORDER,
            height: WORLD_BORDER,
            tile_size: 32,
            terrain_type: terrain_type.clone(),
            structure_type: "Village".to_string(),
            chunks: vec![], // Infinite streaming: no monolithic tile array!
        };
        let mut player = PlayerData::default();
        player.x = 0;
        player.y = 0;

        let npcs = spawn_default_npcs(seed, &terrain_type);
        let mut spawned_regions = HashSet::new();
        spawned_regions.insert((0, 0));

        Self {
            player: Mutex::new(player),
            world: Mutex::new(world_data),
            entities: Mutex::new(Vec::new()),
            tile_overrides: Mutex::new(HashMap::new()),
            removed_entity_ids: Mutex::new(HashSet::new()),
            chunk_cache: Mutex::new(HashMap::new()),
            spawned_village_regions: Mutex::new(spawned_regions),
            npcs: Mutex::new(npcs),
            buildings: Mutex::new(Vec::new()),
            home_base: Mutex::new((0, 0)),
            clock: Mutex::new(GameClock::new()),
            inventory: Mutex::new(create_starter_inventory()),
            selected_slot: Mutex::new(0),
            world_version: Mutex::new(1),
            weather: Mutex::new("sunny".to_string()),
            game_mode: Mutex::new("survival".to_string()),
            world_seed: Mutex::new(seed),
            active_world_id: Mutex::new(None),
            active_world_name: Mutex::new(None),
            max_mine_depth: Mutex::new(1),
            is_running: Mutex::new(false),
        }
    }

    /// Pure O(1) tile query at any coordinate `(-30M..+30M, -30M..+30M)`.
    pub fn get_tile_at(&self, wx: i32, wy: i32) -> TileType {
        {
            let overrides = self.tile_overrides.lock().unwrap();
            if let Some(&tid) = overrides.get(&(wx, wy)) {
                return TileType::from_i32(tid);
            }
        }
        let (seed, terrain, structure) = {
            let w = self.world.lock().unwrap();
            (w.seed, w.terrain_type.clone(), w.structure_type.clone())
        };
        infinite::sample_base_tile_for_mode(seed, &terrain, &structure, wx, wy)
    }

    /// Returns a cached 16x16 chunk or generates it on-the-fly in <0.5ms.
    pub fn get_or_generate_chunk(&self, cx: i32, cy: i32) -> StreamedChunk {
        {
            let cache = self.chunk_cache.lock().unwrap();
            if let Some(chunk) = cache.get(&(cx, cy)) {
                return chunk.clone();
            }
        }

        let (seed, terrain, structure) = {
            let w = self.world.lock().unwrap();
            (w.seed, w.terrain_type.clone(), w.structure_type.clone())
        };
        let overrides = self.tile_overrides.lock().unwrap().clone();
        let removed = self.removed_entity_ids.lock().unwrap().clone();
        let extra = self.entities.lock().unwrap().clone();

        let chunk = infinite::generate_infinite_chunk_for_mode(
            seed,
            &terrain,
            &structure,
            cx,
            cy,
            &overrides,
            &removed,
            &extra,
        );

        let mut cache = self.chunk_cache.lock().unwrap();
        if cache.len() >= 128 {
            cache.clear();
        }
        cache.insert((cx, cy), chunk.clone());
        chunk
    }

    /// Invalidates the cached chunk containing world tile `(wx, wy)` after an edit.
    pub fn invalidate_chunk_at(&self, wx: i32, wy: i32) {
        let cx = wx.div_euclid(INF_CHUNK_SIZE);
        let cy = wy.div_euclid(INF_CHUNK_SIZE);
        self.chunk_cache.lock().unwrap().remove(&(cx, cy));
    }

    /// Returns entities from the chunk containing `(wx, wy)` plus adjacent chunks
    /// when near a chunk boundary (so 2-tile giant trees and 4x3 cottages straddling edges always collide accurately).
    pub fn get_entities_near(&self, wx: i32, wy: i32) -> Vec<EntityInstance> {
        let cx = wx.div_euclid(INF_CHUNK_SIZE);
        let cy = wy.div_euclid(INF_CHUNK_SIZE);
        let lx = wx.rem_euclid(INF_CHUNK_SIZE);
        let ly = wy.rem_euclid(INF_CHUNK_SIZE);

        let mut result = self.get_or_generate_chunk(cx, cy).entities;

        // Check neighbor chunks if near an edge (cottages span [-2..+1, -2..0], giant trees span [0..+1])
        let dx_list: &[i32] = if lx <= 2 { &[-1, 0] } else if lx >= INF_CHUNK_SIZE - 3 { &[0, 1] } else { &[0] };
        let dy_list: &[i32] = if ly <= 2 { &[-1, 0] } else if ly >= INF_CHUNK_SIZE - 3 { &[0, 1] } else { &[0] };

        for &dy in dy_list {
            for &dx in dx_list {
                if dx == 0 && dy == 0 {
                    continue;
                }
                result.extend(self.get_or_generate_chunk(cx + dx, cy + dy).entities);
            }
        }

        result
    }
}
