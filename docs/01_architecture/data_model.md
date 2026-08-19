# Pinenova - Canonical Data Model

## 1. IDs

Definition IDs use:

```text
domain.type.name[.variant]
```

Examples:

```text
furniture.chair.wood.basic
vehicle.car.sedan.model_a
vehicle.car.sedan.model_a.red
vegetation.tree.pine.large
```

Entity IDs are unique instance IDs:

```text
entity_000001
entity_000002
```

## 2. Entity instance

Conceptual:

```text
Entity
├── entity_id
├── definition_id
├── position
├── rotation
├── state
└── persistence
```

## 3. Content definition

```text
Definition
├── id
├── category
├── display_name
├── tags
├── visual_ref
├── collision
├── interaction
├── properties
└── schema_version
```

## 4. Visual definition

```text
VisualDefinition
├── id
├── package_path
├── directions
├── animations
├── states
├── anchor
├── native_size
├── pixel_scale
└── depth_policy
```

## 5. Direction declaration

Example:

```json
{
  "directions": [
    "north",
    "south",
    "east",
    "west"
  ]
}
```

Single-direction object:

```json
{
  "directions": ["south"]
}
```

The renderer must gracefully handle content with fewer than four directions.

## 6. Animation declaration

```json
{
  "animations": {
    "idle": {
      "directions": ["north", "south", "east", "west"],
      "loop": true
    },
    "walk": {
      "directions": ["north", "south", "east", "west"],
      "loop": true
    }
  }
}
```

## 7. State declaration

```json
{
  "states": [
    "normal",
    "damaged",
    "broken"
  ]
}
```

## 8. Collision

```json
{
  "enabled": true,
  "shape": "multi_cell",
  "footprint": [[0,0],[1,0]]
}
```

The footprint is logical world occupancy, not sprite pixel size.

## 9. Interaction

```json
{
  "capabilities": [
    "enter",
    "drive"
  ],
  "interaction_range": 1,
  "interaction_points": [
    {"x": -1, "y": 0}
  ]
}
```

## 10. Example car definition

```json
{
  "id": "vehicle.car.sedan.model_a",
  "category": "vehicle",
  "visual_ref": "vehicle.car.sedan.model_a",
  "collision": {
    "enabled": true,
    "shape": "multi_cell",
    "footprint": [[0,0],[1,0]]
  },
  "interaction": {
    "capabilities": ["enter", "drive"]
  }
}
```

A red variant can reuse the same model package if tinting is sufficient.

## 11. Example tree

```json
{
  "id": "vegetation.tree.pine.large",
  "category": "vegetation",
  "visual_ref": "vegetation.tree.pine.large",
  "collision": {
    "enabled": true,
    "shape": "cell",
    "footprint": [[0,0]]
  },
  "interaction": {
    "capabilities": ["inspect"]
  }
}
```

## 12. Save data

Save the instance:

```text
entity_id
definition_id
position
rotation
mutable_state
```

Do not copy the entire definition into each save entity.

## 13. Versioning

Every schema has a version.

```text
schema_version = 1
```

Incompatible changes require migration.
