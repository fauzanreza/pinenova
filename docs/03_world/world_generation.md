# Pinenova - World Generation

## 1. Principle

Procedural generation creates placement and variation.

Content definitions provide the actual assets and gameplay rules.

The original design proposes procedural noise-based generation for terrain and natural objects. 

## 2. Generation pipeline

```text
Seed
 |
 v
Macro terrain
 |
 v
Terrain transitions
 |
 v
Walkability/collision
 |
 v
Vegetation
 |
 v
Rocks/resources
 |
 v
Roads
 |
 v
Structures
 |
 v
Buildings
 |
 v
Interactive objects
 |
 v
NPCs
```

## 3. Determinism

Inputs:

```text
world_seed
generator_version
configuration
```

must determine the logical result.

Use independent conceptual RNG streams:

```text
terrain_seed
vegetation_seed
rock_seed
structure_seed
npc_seed
```

Changing tree density should not unexpectedly rearrange the entire terrain.

## 4. Placement

### Tree

Allowed:
- grass;
- forest;
- compatible biome.

Forbidden:
- roads;
- building entrances;
- occupied footprint.

### Rock

Allowed:
- stone;
- mountain;
- compatible biome.

### Building

Requirements:
- valid footprint;
- walkable entrance;
- required road/access conditions;
- no protected overlap.

## 5. Authored content

Important locations should be authored:

- unique buildings;
- landmarks;
- special NPC homes;
- quest locations.

Procedural generation should place variation around authored anchors.

## 6. Chunking

Use:

```text
chunk_x
chunk_y
```

as the conceptual spatial partition.

MVP may load a limited number of chunks.

## 7. Output

Generator produces logical data:

```text
WorldData
├── seed
├── generator_version
├── dimensions
├── tiles
├── entities
├── spawn_points
└── navigation
```

It does not create Phaser sprites.
