use serde::{Deserialize, Serialize};

/// NPC schedule entry. Each entry defines what the NPC
/// does at a specific hour of the day.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ScheduleEntry {
    pub hour: f32,
    pub action: String,
    pub target_x: i32,
    pub target_y: i32,
}

/// NPC data structure. NPCs are stateful entities with
/// identity, schedule, and simple behavior.
///
/// NPC subsystems (from revise.md):
///   identity, needs, schedule, goals, relationships,
///   memory, navigation, behavior, state
///
/// MVP implements: identity + schedule + position + state.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct NpcData {
    pub entity_id: String,
    pub name: String,
    pub definition_id: String,
    pub x: i32,
    pub y: i32,
    pub direction: String,
    pub state: String,
    pub schedule: Vec<ScheduleEntry>,
    pub current_schedule_idx: usize,
}

impl NpcData {
    /// Creates a basic NPC with a simple daily schedule.
    pub fn new_basic(entity_id: &str, name: &str, home_x: i32, home_y: i32) -> Self {
        Self {
            entity_id: entity_id.to_string(),
            name: name.to_string(),
            definition_id: "character.npc.civilian.basic".to_string(),
            x: home_x,
            y: home_y,
            direction: "south".to_string(),
            state: "idle".to_string(),
            schedule: vec![
                ScheduleEntry { hour: 7.0, action: "wake".to_string(), target_x: home_x, target_y: home_y },
                ScheduleEntry { hour: 8.0, action: "walk".to_string(), target_x: home_x + 5, target_y: home_y },
                ScheduleEntry { hour: 12.0, action: "walk".to_string(), target_x: home_x, target_y: home_y },
                ScheduleEntry { hour: 20.0, action: "sleep".to_string(), target_x: home_x, target_y: home_y },
            ],
            current_schedule_idx: 0,
        }
    }

    /// Advance NPC behavior based on current game hour.
    /// MVP: Simple schedule-following. NPCs teleport to target.
    /// Future: pathfinding + smooth movement.
    pub fn update(&mut self, current_hour: f32) {
        if self.schedule.is_empty() {
            return;
        }

        // Find the most recent schedule entry
        let mut best_idx = 0;
        for (i, entry) in self.schedule.iter().enumerate() {
            if current_hour >= entry.hour {
                best_idx = i;
            }
        }

        if best_idx != self.current_schedule_idx {
            self.current_schedule_idx = best_idx;
            let entry = &self.schedule[best_idx];
            self.x = entry.target_x;
            self.y = entry.target_y;
            self.state = entry.action.clone();
        }
    }
}
