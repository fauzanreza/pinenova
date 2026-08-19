# Pinenova - Asset Architecture

## 1. Fundamental rule

A **visual content package gets its own folder**.

An **entity instance does not get its own asset folder**.

This distinction is mandatory.

Correct:

```text
vehicle.car.sedan.model_a
        |
        +--> one visual package
        |
        +--> many world instances
```

Incorrect:

```text
entity_001/
entity_002/
entity_003/
```

The latter would duplicate shared assets.

## 2. When one object needs many images

A single content definition may require many image files.

Typical reasons:

- direction;
- animation;
- state;
- variant;
- season;
- damage;
- occupancy;
- visual customization.

Therefore:

```text
car/
├── north/
├── south/
├── east/
├── west/
├── animations.json
└── definition.json
```

is valid and often desirable.

## 3. Direction naming

Use canonical directions:

```text
north
south
east
west
```

Do not mix:

```text
up
down
left
right
front
back
```

inside the same runtime convention.

If an artist-facing source uses `front/back`, the processing pipeline may map it to the canonical runtime direction.

## 4. Asset stages

```text
assets_raw/
    |
    v
assets_processed/
    |
    v
src/assets/
```

Raw assets are never edited destructively.

The original project already defines raw, processing and production stages. 

## 5. Runtime package anatomy

A complex entity can use:

```text
src/assets/vehicles/cars/sedan/model_a/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── animations.json
├── visual.json
└── preview.png
```

For animated spritesheets:

```text
textures/
└── atlas.png

atlas.json
animations.json
visual.json
```

Do not require one PNG per frame if an atlas is more efficient.

## 6. Simple object

A rock may only need:

```text
rocks/boulders/granite_medium/
├── rock.png
├── visual.json
└── definition.json
```

## 7. Stateful object

Door:

```text
structures/doors/wood_basic/
├── closed.png
├── open.png
├── visual.json
└── definition.json
```

## 8. Directional character

```text
characters/npc/civilian/citizen_basic/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── animations.json
├── visual.json
└── definition.json
```

Each directional texture may itself be a spritesheet:

```text
south.png
  frame0 idle
  frame1 walk
  frame2 walk
  frame3 walk
```

## 9. Vehicle example

```text
vehicles/cars/sedan/model_a/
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
└── definition.json
```

If the car only has idle visuals, `animations.json` can be minimal.

## 10. Furniture example

Chair:

```text
furniture/seating/chairs/wood_basic/
├── textures/
│   ├── north.png
│   ├── south.png
│   ├── east.png
│   └── west.png
├── states/
│   └── occupied.png
├── visual.json
└── definition.json
```

But if the chair is intentionally orientation-independent:

```text
furniture/seating/chairs/stool_round/
├── stool.png
├── visual.json
└── definition.json
```

Do not create unnecessary directional assets.

## 11. Vegetation example

Tree:

```text
vegetation/trees/pine/large/
├── seasons/
│   ├── default.png
│   ├── snow.png
│   └── autumn.png
├── visual.json
└── definition.json
```

If the tree can be chopped:

```text
states/
├── mature.png
├── damaged.png
└── stump.png
```

## 12. Terrain package

Terrain is not organized like an entity.

```text
terrain/grass/
├── base/
├── transitions/
├── edges/
├── corners/
└── details/
```

A tileset can be:

```text
terrain/grass/tileset.png
terrain/grass/tileset.json
```

## 13. Background package

Background is separate:

```text
backgrounds/
├── sky/
├── distant_landscape/
├── mountains/
├── forest/
└── weather/
```

Backgrounds normally have no collision.

## 14. Asset metadata

Each visual package should declare:

```text
id
texture/atlas
directions
animations
states
anchor
native_size
pixel_scale
```

Gameplay data separately declares:

```text
collision
interaction
footprint
capabilities
persistence
```

Do not mix large gameplay logic into visual JSON.

## 15. Variants

Variants can be:

### Data-only

Same art, different metadata/color/tint.

```text
car.red
car.blue
car.white
```

### Visual variants

Different texture package.

```text
car.model_a
car.model_b
```

### State

Runtime condition.

```text
car.parked
car.damaged
car.broken
```

Do not create hundreds of duplicated files if a data-only variant can solve the requirement.

## 16. Asset naming

Filesystem:

```text
lowercase_snake_case
```

Examples:

```text
car_sedan_model_a_red.png
tree_pine_large_snow.png
chair_wood_basic.png
```

Content IDs:

```text
vehicle.car.sedan.model_a.red
vegetation.tree.pine.large.snow
furniture.chair.wood.basic
```

## 17. One package, many files

The rule is:

> **One reusable visual content definition = one asset package/folder, containing however many visual files that definition legitimately needs.**

Not:

> one entity instance = one folder.

