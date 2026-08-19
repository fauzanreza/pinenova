# Pinenova — UI Architecture

## 1. UI Principle

```text
UI → Command → Rust → State → Event → UI update
```

The UI **never** directly modifies game state. All UI actions dispatch commands to Rust, which validates and updates state, then broadcasts events that the UI listens to.

## 2. UI Layers

| Layer | Scene | Description |
|-------|-------|-------------|
| World | WorldScene | Terrain, entities, player |
| HUD | WorldScene (overlay) | Coordinates, time, messages |
| Menus | Separate scenes (future) | Inventory, settings, pause |

## 3. Current HUD Elements

| Element | Data Source | Update Frequency |
|---------|-----------|-----------------|
| Position | `game_tick.player.x/y` | Every tick |
| Direction | `game_tick.player.direction` | Every tick |
| Time | `game_tick.time` | Every tick |
| Day | `game_tick.day` | Every tick |
| Period | `game_tick.period` | Every tick |
| Message | Interaction results | On interaction |

## 4. HUD Implementation

The HUD uses Phaser text objects with `setScrollFactor(0)` so they stay fixed on screen regardless of camera position. Depth is set to `10000` to render above all game objects.

## 5. Future UI Panels

```text
UI
├── HUD (always visible)
├── Inventory (toggle with Tab)
├── Dialogue (triggered by NPC interaction)
├── Map (toggle with M)
├── Settings (Escape menu)
├── Save/Load (from pause menu)
└── Notifications (toast messages)
```

Each panel will be a separate Phaser scene that runs in parallel with WorldScene.
