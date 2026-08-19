use serde::{Deserialize, Serialize};
use crate::models::player::PlayerData;
use crate::models::entity::EntityInstance;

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
    pub created_at: String,
    pub last_played_at: String,
    pub play_time_seconds: u64,
}

/// Save file metadata. Every save file includes version
/// information to support forward migration.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct SaveMetadata {
    pub save_version: i32,
    pub game_version: String,
    pub timestamp: String,
    pub play_time_seconds: u64,
    pub save_name: String,
}

/// Complete save data structure. This is serialized to JSON
/// and written to disk. Only logical state is saved — never
/// Phaser sprite references or transient rendering data.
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
    /// World modifications (tiles changed by player actions).
    /// Stored as (x, y, new_tile_type) tuples.
    pub world_modifications: Vec<(i32, i32, i32)>,
}

impl SaveData {
    pub fn current_save_version() -> i32 {
        1
    }
}
