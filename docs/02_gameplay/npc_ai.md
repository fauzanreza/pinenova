# Pinenova — NPC AI System

## 1. NPC Data Model

```text
NpcData
├── entity_id: String
├── name: String
├── definition_id: String
├── x, y: i32 (grid position)
├── direction: String
├── state: String
├── schedule: Vec<ScheduleEntry>
└── current_schedule_idx: usize
```

## 2. NPC Subsystems

```text
NPC
├── Identity (name, appearance, role)
├── Schedule (time-based behavior plan)
├── Navigation (pathfinding to targets)
├── Behavior (action execution)
├── State (current activity)
└── [Future] Needs, Goals, Relationships, Memory
```

These are **separate subsystems**, not a monolithic class.

## 3. Schedule System

Each NPC has a daily schedule:

```text
ScheduleEntry
├── hour: f32      (game hour to activate)
├── action: String (what to do)
├── target_x: i32  (where to go)
└── target_y: i32
```

Example daily schedule:

```text
07:00 → wake (at home)
08:00 → walk (to shop)
12:00 → walk (to park)
17:00 → walk (home)
20:00 → sleep (at home)
```

## 4. Behavior Pipeline

```text
Schedule (what should I do at this hour?)
  ↓
Goal Selection (pick current goal)
  ↓
Action (execute goal behavior)
  ↓
Navigation (move toward target)
  ↓
Interaction (interact with target object)
  ↓
State Update (update NPC state)
```

## 5. MVP Implementation

For Phase 1, NPCs:
- Follow their schedule (teleport to target position at schedule time)
- Have a visible state ("idle", "walk", "sleep")
- Block their grid cell for collision

Phase 3+ will add:
- A* pathfinding (smooth movement between schedule waypoints)
- Relationship tracking
- Dialogue triggers
- Needs system (hunger, energy, social)
- Memory (remembering player interactions)

## 6. NPC as Entity

NPCs are entity instances with `category = "character"`. They share the same entity system as trees and furniture — they have a definition, a position, and a state. The NPC subsystem adds scheduling and behavior on top.
