# Pinenova - Product Requirements Document

## 1. Product

**Name:** Pinenova  
**Genre:** Life Simulation / Management RPG  
**View:** 2D top-down / 3/4 perspective  
**Visual:** Pixel art  
**Platform:** Windows, Linux, macOS  
**Technology:** Tauri + Rust + Phaser.js  
**Offline tooling:** Python

## 2. Product vision

Pinenova is a living, explorable world containing terrain, vegetation, rocks, buildings, furniture, vehicles, NPCs, items, and interactive objects.

The world should feel coherent and authored while remaining expandable and procedurally variable.

## 3. Product pillars

### P1 - Living world

The world contains reusable content definitions and placed instances.

### P2 - Interaction

Objects can expose explicit interaction capabilities.

### P3 - Management

The player can use, arrange, own, modify, or manage supported world objects.

### P4 - Simulation authority

Rust owns authoritative gameplay state.

### P5 - Content scalability

Adding a new visual object should normally be a content task, not an engine rewrite.

## 4. MVP

Required:

- boot/menu;
- deterministic world generation;
- square-grid map;
- terrain;
- collision;
- player movement;
- four-direction player visuals;
- Y-sorting;
- static scenery;
- interactive objects;
- basic NPCs;
- basic interactions;
- save/load;
- content registry;
- asset pipeline;
- debug tools.

The source design already defines Rust-side movement validation and Phaser-side rendering. 

## 5. Object requirements

Every object must be classified before implementation.

Examples:

```text
terrain
vegetation
rock
decoration
furniture
vehicle
building
structure
character
item
resource_node
interactive_object
effect
```

Do not use a universal `objects/` category as the final taxonomy.

## 6. Directional requirement

A content definition may contain one or multiple visual directions.

Default directional convention:

```text
north
south
east
west
```

The runtime must not assume every asset has four directions.

The visual definition declares which directions exist.

## 7. Example visual requirements

### Player

```text
4 directions
+ idle
+ walk animation
```

### NPC

```text
4 directions
+ idle
+ walk
```

### Car

```text
4 directions
+ idle
+ optional driving state
```

### Motorcycle

```text
4 directions
+ idle
+ optional driving state
```

### Tree

```text
1 base orientation
+ optional seasonal/state variants
```

### Rock

```text
1 image
+ optional damaged/harvested states
```

### Chair

```text
1 or 4 directions depending on art
+ optional occupied state
```

### Door

```text
closed
open
```

## 8. Entity-definition separation

A content definition describes WHAT something is.

An entity instance describes WHERE and CURRENTLY HOW it exists.

Example:

```text
definition_id:
furniture.chair.wood.basic

entity:
entity_001
position=(10,14)
rotation=east
state=available
```

## 9. Acceptance criteria

A feature is complete only if:

- ownership of authoritative state is clear;
- content IDs are stable;
- visual assets are discoverable;
- direction/state requirements are explicit;
- collision is data-driven;
- interaction is data-driven;
- save behavior is defined where needed;
- tests exist for authoritative behavior;
- the agent can add a second variant without architectural duplication.
