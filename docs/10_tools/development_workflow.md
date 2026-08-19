# Pinenova - Development Workflow

## 1. Feature workflow

```text
Requirement
    |
    v
Domain classification
    |
    v
Content definition
    |
    v
Asset requirements
    |
    v
Rust gameplay
    |
    v
Bridge
    |
    v
Phaser rendering
    |
    v
Tests
    |
    v
Validation
```

## 2. Asset workflow

```text
Generate / draw
      |
      v
assets_raw
      |
      v
process
      |
      v
assets_processed
      |
      v
validate
      |
      v
src/assets
      |
      v
manifest
      |
      v
definition
```

## 3. Implementation phases

### Phase 1

- Tauri + Phaser bootstrap
- bridge
- logging
- asset validation

### Phase 2

- grid
- terrain
- world seed
- collision
- camera

### Phase 3

- player
- four directions
- animation
- movement
- Y-sort

### Phase 4

- vegetation
- rocks
- furniture
- doors
- containers
- buildings
- vehicles

### Phase 5

- NPC
- interaction
- basic simulation

### Phase 6

- save/load
- migration
- world modifications

## 4. Adding content at scale

When adding 50 chairs:

Do NOT create 50 classes.

Instead:

```text
50 definitions
50 visual packages
1 furniture interaction system
1 content registry
```

When adding 20 car models:

```text
20 definitions
20 visual packages
1 vehicle system
1 movement system
1 collision system
```

When adding 30 tree variants:

```text
30 definitions/variants
1 vegetation system
1 placement system
```

## 5. Quality gate

A feature is ready when:

- build passes;
- tests pass;
- assets validate;
- definitions validate;
- IDs are unique;
- collision is explicit;
- interactions are explicit;
- documentation is updated;
- no architectural boundary is violated.
