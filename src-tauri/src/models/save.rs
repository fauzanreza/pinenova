use serde::{Deserialize, Serialize};
use crate::models::player::PlayerData;
use crate::models::entity::EntityInstance;
use crate::game::inventory::InventorySlot;
use crate::game::npc::NpcData;
use crate::game::building::PlacedBuilding;

fn default_game_mode() -> String {
    "survival".to_string()
}

/// Metadata for listing worlds in the main menu.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct WorldMetadata {
    pub world_id: String,
    pub name: String,
    pub seed: u32,
    pub width: i32,
    pub height: i32,
    pub terrain_type: String,
    pub structure_type: String,
    #[serde(default = "default_game_mode")]
    pub game_mode: String,
    pub created_at: String,
    pub last_played_at: String,
    pub play_time_seconds: u64,
}

/// Save file metadata.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct SaveMetadata {
    pub save_version: i32,
    pub game_version: String,
    pub timestamp: String,
    pub play_time_seconds: u64,
    pub save_name: String,
}

/// Complete save data structure serialized to `world.json`.
/// Uses `#[serde(default)]` on newer fields for 100% backwards compatibility with older saves.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct SaveData {
    pub world_id: String,
    pub metadata: SaveMetadata,
    pub world_seed: u32,
    pub width: i32,
    pub height: i32,
    pub terrain_type: String,
    pub structure_type: String,
    pub generator_version: String,
    pub player: PlayerData,
    pub entities: Vec<EntityInstance>,
    pub game_hour: f32,
    pub game_day: i32,
    /// Tiles modified by player (e.g. tilled Dirt soil): (x, y, tile_id)
    #[serde(default)]
    pub world_modifications: Vec<(i32, i32, i32)>,
    /// Persistent 27-slot inventory
    #[serde(default)]
    pub inventory: Vec<Option<InventorySlot>>,
    /// Active hotbar slot
    #[serde(default)]
    pub selected_slot: usize,
    /// Persistent villagers, relationships, marriages, children, and animals
    #[serde(default)]
    pub npcs: Vec<NpcData>,
    /// Deterministic entity IDs removed by the player in the infinite world
    #[serde(default)]
    pub removed_entity_ids: Vec<String>,
    /// "survival" | "creative"
    #[serde(default = "default_game_mode")]
    pub game_mode: String,
    /// Player-built custom Blueprint structures & TARDIS interiors
    #[serde(default)]
    pub buildings: Vec<PlacedBuilding>,
    /// Player's emotional Home Base anchor coordinates
    #[serde(default)]
    pub home_base: (i32, i32),
}

impl SaveData {
    pub fn current_save_version() -> i32 {
        4
    }
}
