# Pinenova — Interaction System

## 1. Design Principle

Interaction is **capability-based**, not type-based. The system never checks `if (entity_type === "chair")`. Instead, it checks `if (entity.capabilities.includes("sit"))`.

## 2. Interaction Pipeline

```text
Player
  ↓
Interaction Query (facing direction + range)
  ↓
Candidate Entities (entities at target cell)
  ↓
Capability Check (what can this entity do?)
  ↓
Permission / Condition Check (is this action allowed now?)
  ↓
Interaction Resolver (select the appropriate action)
  ↓
Gameplay Command (execute the mutation)
  ↓
State Mutation (update entity/player state)
  ↓
Event (notify frontend of changes)
```

## 3. Capabilities

| Capability | Description | Example |
|-----------|-------------|---------|
| `solid` | Blocks movement | Walls, trees, furniture |
| `interactable` | Can be interacted with (generic) | Signs, levers |
| `sit` | Player can sit on it | Chairs, benches |
| `sleep` | Player can sleep on it | Beds |
| `storage` | Can store items | Chests, cabinets |
| `door` | Can be opened/closed | Doors |
| `harvestable` | Can be harvested | Trees, crops |
| `mineable` | Can be mined | Rocks, ore |
| `enterable` | Player can enter it | Buildings, vehicles |
| `drivable` | Player can drive it | Cars, motorcycles |
| `container` | Contains other objects | Crates, barrels |
| `workstation` | Used for crafting | Anvils, stoves |
| `destructible` | Can be destroyed | Breakable objects |
| `inspectable` | Can be examined | All objects (default) |

## 4. Interaction Range

Defined per entity definition. Default is 1 tile (adjacent). The player must be within range AND facing the entity.

## 5. Interaction Points

Some entities define specific cells where the player must stand to interact. Example: a desk might only be interactable from the front.

## 6. State Transitions

Interactions can trigger state changes:

```text
door: closed → open → closed
tree: normal → harvested → regrowing → normal
chest: closed → open
chair: available → occupied → available
```

The new state is persisted in the entity instance and saved with the game.
