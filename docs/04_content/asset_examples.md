# Pinenova - Asset Package Examples

This document is a concrete reference for artists and AI agents.

## 1. Player

```text
src/assets/characters/player/default/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── animations.json
├── visual.json
└── preview.png
```

## 2. NPC

```text
src/assets/characters/npc/civilian/citizen_basic/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── animations.json
├── visual.json
└── preview.png
```

## 3. Car

```text
src/assets/vehicles/cars/sedan/model_a/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── states/
│   ├── damaged.png
│   └── broken.png
├── animations.json
├── visual.json
└── preview.png
```

One car definition may therefore use four directional images, plus optional state images.

If every direction is animated, each directional image can itself be a spritesheet.

## 4. Motorcycle

```text
src/assets/vehicles/motorcycles/street/model_a/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── animations.json
├── visual.json
└── preview.png
```

## 5. Tree

```text
src/assets/vegetation/trees/pine/large/
├── states/
│   ├── normal.png
│   ├── damaged.png
│   └── stump.png
├── seasons/
│   ├── default.png
│   ├── autumn.png
│   └── snow.png
├── visual.json
└── preview.png
```

The exact package can be simpler if the game does not support those states.

## 6. Rock

```text
src/assets/rocks/boulders/granite_medium/
├── rock.png
├── damaged.png
├── visual.json
└── preview.png
```

## 7. Chair

Directional:

```text
src/assets/furniture/seating/chairs/wood_basic/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── states/
│   └── occupied.png
├── visual.json
└── preview.png
```

Non-directional:

```text
src/assets/furniture/seating/chairs/stool_round/
├── stool.png
├── visual.json
└── preview.png
```

## 8. Table

```text
src/assets/furniture/tables/wood_round/
├── table.png
├── visual.json
└── preview.png
```

## 9. Door

```text
src/assets/structures/doors/wood_basic/
├── closed.png
├── open.png
├── visual.json
└── preview.png
```

## 10. Building

```text
src/assets/buildings/residential/house_small_01/
├── exterior/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── roof/
├── interior/
├── doors/
├── windows/
├── visual.json
└── preview.png
```

A building can be composed from reusable pieces instead of being one giant image.

## 11. Terrain

```text
src/assets/terrain/grass/
├── base/
├── transitions/
├── edges/
├── corners/
└── details/
```

## 12. Background

```text
src/assets/backgrounds/forest/
├── far.png
├── mid.png
├── near.png
└── background.json
```

## 13. Important distinction

This:

```text
vehicles/cars/sedan/model_a/
```

is an **asset/content package**.

This:

```text
entity_000183
```

is a **runtime world instance**.

There can be:

```text
entity_000183 -> vehicle.car.sedan.model_a
entity_000184 -> vehicle.car.sedan.model_a
entity_000185 -> vehicle.car.sedan.model_a
```

All three share the same visual package.

## 14. Why this matters

Without this distinction, a large game eventually becomes:

```text
car_1/
car_2/
car_3/
...
car_500/
```

with duplicated art.

The intended architecture is:

```text
one definition
     |
     +-- one visual package
     |
     +-- many entity instances
```
