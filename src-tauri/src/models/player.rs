use serde::{Deserialize, Serialize};

fn default_hundred() -> f32 {
    100.0
}

fn default_gold() -> i32 {
    120
}

fn default_player_gender() -> String {
    "Laki-laki".to_string()
}

/// Canonical direction for entity facing.
/// All gameplay and rendering code must use this enum,
/// never raw strings for direction.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Direction {
    North,
    South,
    East,
    West,
}

impl Default for Direction {
    fn default() -> Self {
        Direction::South
    }
}

impl Direction {
    /// Returns the (dx, dy) movement delta for this direction on a grid.
    /// North = -Y, South = +Y (screen coordinates where Y grows downward).
    pub fn to_delta(&self) -> (i32, i32) {
        match self {
            Direction::North => (0, -1),
            Direction::South => (0, 1),
            Direction::East => (1, 0),
            Direction::West => (-1, 0),
        }
    }
}

/// Authoritative player state. This is the single source of truth
/// for the player's position, survival stats (HP & Hunger), and visual state.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PlayerData {
    /// Grid X coordinate (tile position, not pixel)
    pub x: i32,
    /// Grid Y coordinate (tile position, not pixel)
    pub y: i32,
    /// Current facing direction
    pub direction: Direction,
    /// Current animation state key (e.g. "idle", "walk")
    pub animation_state: String,
    /// Content definition ID for this player's visual
    pub sprite_key: String,
    /// Movement speed in tiles per second
    pub speed: f32,
    /// Whether the player is currently moving (for animation)
    pub is_moving: bool,
    /// Survival: Health (0..max_health)
    #[serde(default = "default_hundred")]
    pub health: f32,
    #[serde(default = "default_hundred")]
    pub max_health: f32,
    /// Survival: Hunger (0..max_hunger)
    #[serde(default = "default_hundred")]
    pub hunger: f32,
    #[serde(default = "default_hundred")]
    pub max_hunger: f32,
    /// Economy: Gold coins (Stardew-style)
    #[serde(default = "default_gold")]
    pub gold: i32,
    /// Rare random illness (e.g. "Demam Ringan" | "Flu Hutan") treated at the Clinic!
    #[serde(default)]
    pub illness: Option<String>,
    /// Owned businesses/ventures for daily passive income ("market_stall", "coffee_shop", etc.)
    #[serde(default)]
    pub owned_businesses: Vec<String>,
    /// Player gender ("Laki-laki" | "Perempuan") synced from chosen skin/profile!
    #[serde(default = "default_player_gender")]
    pub gender: String,
    /// Unified mounted steed / vehicle state (Horse, Motorbike, or Car)!
    #[serde(default)]
    pub mounted_vehicle: Option<crate::game::vehicle::VehicleState>,
}

impl Default for PlayerData {
    fn default() -> Self {
        Self {
            x: 25,
            y: 25,
            direction: Direction::South,
            animation_state: "idle".to_string(),
            sprite_key: "characters.player.default".to_string(),
            speed: 5.0,
            is_moving: false,
            health: 100.0,
            max_health: 100.0,
            hunger: 100.0,
            max_hunger: 100.0,
            gold: 120,
            illness: None,
            owned_businesses: Vec::new(),
            gender: default_player_gender(),
            mounted_vehicle: None,
        }
    }
}
