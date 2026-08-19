# Pinenova - AI Agent Contract

This document is mandatory for AI coding agents.

## 1. Before implementation

Read:

- `README.md`
- `prd.md`
- `architecture.md`

Then read the domain-specific document.

## 2. Absolute rules

### Rule A - Rust authority

Gameplay truth belongs in Rust.

### Rule B - Phaser presentation

Phaser renders and collects input.

### Rule C - Definitions before instances

A new object type starts as a content definition.

### Rule D - Visual package vs entity

Never create an asset folder per world entity instance.

Create a reusable visual package per reusable content definition.

### Rule E - Direction is data

Do not assume every object has four directions.

Do not assume every object has one image.

The visual manifest declares the available directions, animations and states.

### Rule F - No filename-driven gameplay

Do not parse:

```text
car_red_west_damaged.png
```

inside gameplay code to infer behavior.

Use structured definitions.

## 3. Adding a new car

Checklist:

1. Create content ID.
2. Create definition.
3. Decide directional requirements.
4. Create visual package.
5. Add north/south/east/west where needed.
6. Add animations/states.
7. Define anchor.
8. Define footprint/collision.
9. Define interaction points.
10. Register content.
11. Validate assets.
12. Add tests.

## 4. Adding a new chair

Checklist:

1. Determine whether orientation affects art.
2. If yes, add directions.
3. If no, use one visual.
4. Define collision footprint.
5. Add `sit` capability.
6. Define interaction point.
7. Register definition.

## 5. Adding a new tree

Determine:

- static or harvestable;
- seasonal variants;
- damaged state;
- collision;
- anchor;
- interaction;
- persistence.

## 6. Adding a new building

Do not immediately create one giant PNG.

First define:

- footprint;
- entrance;
- interior policy;
- doors;
- collision;
- interaction;
- visual layers.

## 7. Asset workflow

```text
source/generation
      |
      v
assets_raw
      |
      v
processing scripts
      |
      v
assets_processed
      |
      v
validation
      |
      v
src/assets
      |
      v
content manifest
      |
      v
definition
      |
      v
runtime
```

## 8. Testing

At minimum test:

- valid definition loads;
- missing asset fails validation;
- duplicate ID fails;
- missing direction follows declared fallback;
- collision works;
- interaction works;
- same seed produces same world.

## 9. Reporting

Every coding task should report:

```text
Files changed
Architecture impact
Tests run
Asset validation
Known limitations
Follow-up
```

## 10. Never

- put collision truth in Phaser;
- put world generation in Phaser scenes;
- hardcode every asset path;
- create one class per chair/car/tree variant without need;
- save Phaser objects;
- infer collision from PNG dimensions;
- silently alter schemas;
- invent a new folder category without documenting it.
