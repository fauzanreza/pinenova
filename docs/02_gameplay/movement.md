# Pinenova — Movement System

## 1. Grid-Based Movement

Pinenova uses discrete grid movement. The player moves one tile at a time. There is no sub-tile positioning in the authoritative state (though the renderer may interpolate for smoothness).

## 2. Movement Validation Pipeline

```text
1. Input received (direction)
2. Calculate target position: (player.x + dx, player.y + dy)
3. Bounds check: is target within world?
4. Terrain check: is target tile walkable?
5. Entity check: is target cell occupied by a blocking entity?
6. If all pass → update player position
7. If any fail → update direction only (no position change)
```

## 3. Tile Walkability

| Tile Type | Walkable | Notes |
|-----------|----------|-------|
| Grass | ✅ | Default terrain |
| Sand | ✅ | Beach areas |
| Dirt | ✅ | Paths |
| Water | ❌ | Requires boat (future) |
| Stone | ❌ | Walls, cliffs |
| DeepWater | ❌ | Map boundary |

## 4. Entity Collision

Entities with `collision.enabled = true` block their footprint cells. MVP uses single-cell collision. Future: multi-cell footprints for vehicles and buildings.

## 5. Movement Cooldown

The frontend enforces a 150ms cooldown between move commands to prevent spamming the backend. This gives the visual appearance of tile-by-tile walking.

## 6. Direction Delta Table

| Direction | dx | dy |
|-----------|----|----|
| North | 0 | -1 |
| South | 0 | +1 |
| East | +1 | 0 |
| West | -1 | 0 |

Y increases downward (screen coordinates).
