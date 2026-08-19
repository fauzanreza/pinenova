# Pinenova — Terrain System

## 1. Tile Types

The world is a 2D grid where each cell has a terrain type:

| Type | ID | Color | Walkable | Description |
|------|-----|-------|----------|-------------|
| Grass | 0 | `#4a7c3f` | ✅ | Default fertile land |
| Water | 1 | `#3a8fbf` | ❌ | Rivers, lakes |
| Sand | 2 | `#c2b280` | ✅ | Beaches, desert edges |
| Stone | 3 | `#6b6b6b` | ❌ | Cliffs, walls, mountains |
| Dirt | 4 | `#8b6b4a` | ✅ | Paths, tilled farmland |
| DeepWater | 5 | `#1a4f7f` | ❌ | Ocean, map boundary |

## 2. Terrain Generation

Terrain is generated using Perlin noise:

```text
elevation = perlin(x * scale, y * scale)

if elevation < -0.45 → DeepWater
if elevation < -0.25 → Water
if elevation < -0.10 → Sand
if elevation > 0.55  → Stone
else                  → Grass (with dirt patches via secondary noise)
```

The scale parameter (0.08) controls feature size. Smaller = more granular terrain.

## 3. Terrain Transitions (Future)

Adjacent tiles of different types should blend visually using transition tiles:

```text
terrain/grass/
├── base/
├── transitions/
│   ├── grass_to_water/
│   ├── grass_to_sand/
│   └── grass_to_dirt/
├── edges/
└── corners/
```

## 4. Terrain Modification

Player actions (farming, building) can modify terrain:
- Tilling grass → dirt
- Placing path → dirt
- Flooding → water

Modifications are stored as `(x, y, new_tile_type)` tuples in the save file.
