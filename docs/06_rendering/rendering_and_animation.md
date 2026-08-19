# Pinenova - Rendering and Animation Specification

## 1. Purpose

This document defines how visual packages become Phaser presentation objects.

## 2. Direction model

Canonical directions:

```text
north
south
east
west
```

The game should not infer direction from filenames at runtime. Direction is declared by the visual manifest.

## 3. Direction selection

For a directional entity:

```text
facing = north
        |
        v
visual.directions.north
```

If a direction is missing, fallback behavior must be explicit in metadata.

Possible fallback:

```text
east -> west mirrored
```

But mirroring is allowed only when the art is visually valid under mirroring.

Never blindly mirror asymmetrical vehicles, characters, logos, or objects.

## 4. Sprite sheet vs separate files

Both are valid.

### Separate directional sheets

```text
north.png
south.png
east.png
west.png
```

### One atlas

```text
atlas.png
atlas.json
```

The runtime should use a manifest abstraction so gameplay code does not care which storage method is used.

## 5. Animation hierarchy

Conceptually:

```text
entity
└── visual state
    └── animation
        └── direction
            └── frames
```

Example:

```text
player
└── normal
    ├── idle
    │   ├── north
    │   ├── south
    │   ├── east
    │   └── west
    └── walk
        ├── north
        ├── south
        ├── east
        └── west
```

## 6. Vehicle example

```text
car
├── parked
│   ├── north
│   ├── south
│   ├── east
│   └── west
└── damaged
    └── optional directional set
```

Driving can reuse directional frames if the game does not require a separate visual.

## 7. Static object

```text
rock
└── normal
    └── default.png
```

No animation is required.

## 8. Tree example

```text
tree
├── normal
│   └── default.png
├── damaged
│   └── default.png
└── stump
    └── default.png
```

## 9. Anchor

Every world sprite must define an anchor.

Examples:

Character:

```text
anchor = feet/base
```

Tree:

```text
anchor = trunk/base
```

Car:

```text
anchor = footprint center/base
```

Chair:

```text
anchor = occupied footprint/base
```

The anchor is the bridge between logical coordinates and visual pixels.

## 10. Y-sorting

Sort based on the logical/visual anchor, not image top-left coordinates.

This allows a tall tree to extend above the player while still sorting correctly.

## 11. Camera

Camera follows logical player position.

Rendering interpolation is presentation-only and must not modify authoritative position.

## 12. Visual update

When Rust reports:

```text
entity_id
position
facing
state
animation
```

Phaser updates the existing presentation object.

Do not recreate sprites unnecessarily.

## 13. Asset validation

Validate:

- required direction exists;
- referenced animation exists;
- frames exist;
- texture exists;
- anchor exists;
- dimensions are consistent;
- no duplicate IDs.

