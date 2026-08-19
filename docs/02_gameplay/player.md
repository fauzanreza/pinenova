# Pinenova — Player System

## 1. Player Data Model

The player is an authoritative entity in `GameState.player` (Rust).

```text
PlayerData
├── x: i32              (grid position)
├── y: i32              (grid position)
├── direction: Direction (north/south/east/west)
├── animation_state: String (idle/walk)
├── sprite_key: String  (content definition reference)
├── speed: f32          (tiles per second)
└── is_moving: bool     (for animation selection)
```

## 2. Player Movement

Movement is grid-based (tile-to-tile), validated by Rust.

```text
Input (WASD) → Phaser captures key
  → TauriBridge.movePlayer(direction)
  → Tauri command: handle_move
  → Rust: movement::try_move()
    → collision::is_tile_walkable()
    → collision::is_entity_blocking()
    → if valid: update player.x, player.y
    → if blocked: update direction only
  → Return PlayerData
  → game_tick event broadcasts new state
  → Phaser: Player.updateFromState()
```

## 3. Direction

The player always faces the last direction input, even if movement was blocked. This allows the player to face an entity before pressing the interact key.

## 4. Spawn Point

Default spawn is at grid center (width/2, height/2). The world generator ensures a 5×5 grass clearing at spawn.

## 5. Player Interaction

The player interacts with the entity directly in front of them (based on `direction`). Press `E` to interact.

```text
Player position + direction delta = target cell
  → Find entity at target cell
  → Check capabilities
  → Execute interaction
  → Return result to HUD
```

## 6. Future: Player Stats

```text
PlayerStats (Phase 3+)
├── health
├── energy
├── hunger
├── mood
└── relationships
```
