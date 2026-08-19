use serde::{Deserialize, Serialize};

/// Capabilities that an entity can expose for interaction.
/// This is the core of the capability-based behavior system.
/// Gameplay code checks capabilities, not entity type strings.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Capability {
    Solid,
    Interactable,
    Sit,
    Sleep,
    Storage,
    Door,
    Harvestable,
    Mineable,
    Enterable,
    Drivable,
    Container,
    Workstation,
    Destructible,
    Inspectable,
}

/// Category of the entity, matching the content taxonomy
/// defined in gameplay_architecture.md.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum EntityCategory {
    Terrain,
    Vegetation,
    Rock,
    Structure,
    Building,
    Furniture,
    Vehicle,
    Character,
    Item,
    Decoration,
    InteractiveObject,
}

/// Collision shape for an entity. Collision is always data-driven,
/// never inferred from sprite dimensions.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct CollisionData {
    pub enabled: bool,
    pub shape: String,
    /// Grid cells occupied relative to entity anchor.
    /// Example: [[0,0],[1,0]] for a 2-wide object.
    pub footprint: Vec<[i32; 2]>,
}

impl Default for CollisionData {
    fn default() -> Self {
        Self {
            enabled: true,
            shape: "cell".to_string(),
            footprint: vec![[0, 0]],
        }
    }
}

/// Interaction configuration for an entity.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InteractionData {
    pub capabilities: Vec<Capability>,
    /// Range in tiles from which the player can interact.
    pub interaction_range: i32,
    /// Grid offsets where the player must stand to interact.
    pub interaction_points: Vec<[i32; 2]>,
}

impl Default for InteractionData {
    fn default() -> Self {
        Self {
            capabilities: vec![Capability::Inspectable],
            interaction_range: 1,
            interaction_points: vec![[0, 1]], // default: stand south of entity
        }
    }
}

/// A reusable content definition. This describes WHAT something is.
/// Multiple entity instances can reference the same definition.
/// Definitions are loaded from data/definitions/ JSON files.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct EntityDefinition {
    /// Dotted content ID, e.g. "vegetation.tree.pine.large"
    pub id: String,
    pub category: EntityCategory,
    pub display_name: String,
    pub tags: Vec<String>,
    /// Reference to the visual package
    pub visual_ref: String,
    pub collision: CollisionData,
    pub interaction: InteractionData,
    pub schema_version: i32,
}

/// An entity instance in the world. This describes WHERE and
/// CURRENTLY HOW something exists. Points to a definition for
/// its behavior and visual rules.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct EntityInstance {
    /// Unique runtime ID, e.g. "entity_000001"
    pub entity_id: String,
    /// Reference to EntityDefinition.id
    pub definition_id: String,
    /// Grid X position
    pub x: i32,
    /// Grid Y position
    pub y: i32,
    /// Current visual/gameplay state, e.g. "normal", "damaged", "open"
    pub state: String,
    /// Whether this entity persists across save/load
    pub persistent: bool,
}
