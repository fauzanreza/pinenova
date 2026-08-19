use serde::{Deserialize, Serialize};
use crate::models::entity::EntityInstance;
use crate::models::player::PlayerData;

/// Result of an interaction attempt.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InteractionResult {
    pub success: bool,
    pub entity_id: String,
    pub action: String,
    pub message: String,
}

/// Interaction pipeline (from revise.md):
///   Player → Interaction Query → Candidate Entities →
///   Capability Check → Permission/Condition Check →
///   Interaction Resolver → Gameplay Command →
///   State Mutation → Event
///
/// Finds the entity the player is facing and attempts interaction.
pub fn try_interact(
    player: &PlayerData,
    entities: &mut Vec<EntityInstance>,
) -> InteractionResult {
    let (dx, dy) = player.direction.to_delta();
    let target_x = player.x + dx;
    let target_y = player.y + dy;

    // Step 1: Find candidate entities at target position
    let candidate_idx = entities.iter().position(|e| e.x == target_x && e.y == target_y);

    match candidate_idx {
        Some(idx) => {
            let entity = &mut entities[idx];

            // Step 2: Capability check (simplified for MVP)
            let action = match entity.definition_id.as_str() {
                id if id.contains("tree") => "inspect",
                id if id.contains("rock") => "inspect",
                id if id.contains("door") => "toggle",
                id if id.contains("chair") => "sit",
                _ => "inspect",
            };

            // Step 3: Execute interaction
            let message = match action {
                "toggle" => {
                    entity.state = if entity.state == "closed" {
                        "open".to_string()
                    } else {
                        "closed".to_string()
                    };
                    format!("Door is now {}", entity.state)
                }
                "inspect" => {
                    format!("You inspect the {}", entity.definition_id)
                }
                _ => {
                    format!("You interact with {}", entity.definition_id)
                }
            };

            InteractionResult {
                success: true,
                entity_id: entity.entity_id.clone(),
                action: action.to_string(),
                message,
            }
        }
        None => InteractionResult {
            success: false,
            entity_id: String::new(),
            action: String::new(),
            message: "Nothing to interact with.".to_string(),
        },
    }
}
