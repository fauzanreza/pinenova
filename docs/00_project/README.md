# Pinenova - Canonical AI Agent Documentation

## 1. Purpose

This repository is the canonical project context for AI coding agents working on Pinenova.

Pinenova is a 2D top-down / 3/4-perspective life simulation and management RPG for desktop, using Tauri + Rust and Phaser.js, with Python-based offline asset tooling.

The original project specification establishes:
- Rust/Tauri as authoritative state and game-logic layer.
- Phaser.js as rendering and UI layer.
- square-grid movement.
- Y-sorting/depth handling.
- procedural world generation.
- Python asset processing.
- separation of raw assets and production assets. 

## 2. Critical design clarification

A **gameplay entity is NOT the same thing as an asset file**.

Also, an **entity instance is NOT automatically its own asset folder**.

The correct model is:

```text
CONTENT DEFINITION
    |
    +-- gameplay definition
    |
    +-- visual definition
    |      |
    |      +-- directional sprites
    |      +-- animation frames
    |      +-- states
    |      +-- variants
    |
    +-- collision
    +-- interaction
    +-- metadata
             |
             v
       ENTITY INSTANCE
```

For example:

```text
vehicle.car.sedan.model_a
```

is one reusable content definition.

It may contain:

```text
car_sedan_model_a/
├── north/
├── south/
├── east/
├── west/
├── animations.json
├── visual.json
└── definition.json
```

A red car and a blue car can either:
- share the same directional art and use a data-driven tint/variant, or
- have separate visual files when the artwork materially differs.

A world may contain 100 instances of the same definition. They do NOT require 100 asset folders.

## 3. Directional visual rule

Any entity whose appearance depends on orientation should have an explicit directional visual set.

Typical four-direction set:

```text
north
south
east
west
```

Examples:
- player: almost always directional;
- NPC: directional;
- car: usually directional;
- motorcycle: usually directional;
- character-mounted vehicle: directional;
- large interactive object with directional facing: directional if visually required.

Objects that are visually symmetric or intentionally fixed may use one image:

```text
rock_granite_medium/
└── rock.png
```

Objects with states may use:

```text
door_wood_basic/
├── closed.png
├── open.png
└── visual.json
```

A tree may need one base image, while a more animated tree may have seasonal/state variants.

## 4. Canonical documents

Read only what is relevant, but follow the dependency order.

1. `README.md`
2. `prd.md`
3. `architecture.md`
4. `gameplay_architecture.md`
5. `asset_architecture.md`
6. `folder_structure.md`
7. `data_model.md`
8. `world_generation.md`
9. `rendering_and_animation.md`
10. `agent_contract.md`
11. `development_workflow.md`

## 5. Authority hierarchy

When documents conflict:

1. `prd.md` = product scope and behavior.
2. `architecture.md` = system boundaries.
3. `data_model.md` = canonical runtime/content schema.
4. `asset_architecture.md` = asset taxonomy and visual package rules.
5. `agent_contract.md` = implementation constraints.

Never silently resolve a conflict. Report it.

## 6. Core vocabulary

### Asset

A file such as PNG, JSON, OGG, etc.

### Visual package

All files required to visually represent one reusable content definition.

### Content definition

The reusable logical description of a thing.

Example:

`vehicle.car.sedan.model_a`

### Entity instance

One occurrence of a definition in the world.

Example:

`entity_8f31`

### Variant

A controlled variation of a definition.

Example:

`red`, `blue`, `winter`, `damaged`.

### State

A runtime condition.

Example:

`door=open`, `vehicle=occupied`, `tree=harvested`.

## 7. Agent principle

Prefer adding data and assets over hardcoding new one-off gameplay code.

If adding the second chair requires copying a giant class, the architecture is probably wrong.

