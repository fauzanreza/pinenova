# Pinenova — Save Architecture

## 1. Save Data Structure

```text
SaveData
├── metadata
│   ├── save_version: i32     (for migration)
│   ├── game_version: String  (e.g., "0.1.0")
│   ├── timestamp: String     (ISO 8601)
│   ├── play_time_seconds: u64
│   └── save_name: String
│
├── world_seed: u32
├── generator_version: String
│
├── player: PlayerData
│   ├── x, y, direction
│   ├── animation_state
│   └── sprite_key
│
├── entities: Vec<EntityInstance>
│   (only persistent entities)
│
├── game_hour: f32
├── game_day: i32
│
└── world_modifications: Vec<(x, y, tile_type)>
    (terrain changes by player)
```

## 2. What We Save

- **Player state** (position, direction)
- **Persistent entities** (state changes, e.g., opened doors)
- **Game clock** (current time and day)
- **World modifications** (tiles changed by player)
- **World seed** (to regenerate base terrain)

## 3. What We Don't Save

- Phaser game objects (sprites, textures)
- Non-persistent entities (decorative grass)
- Transient animation state
- Camera position
- Frontend UI state

## 4. Save Format

JSON files are stored in the game directory under `saves/<world_id>/`.

```text
saves/
├── my_first_world/
│   └── world.json
├── sandbox_mode/
│   └── world.json
```

Each `world.json` contains the `SaveData` along with metadata.

## 5. Version Migration

Every save includes `save_version`. When the game updates:

```text
Save v1 → Migration function → Save v2
```

The migration system checks `save_version` on load and applies any necessary transformations. This prevents save corruption across updates.

## 6. Backup & Import Flow (Like Minecraft)

Because all worlds are entirely self-contained within their specific folder under `saves/`, backing up and importing worlds is as simple as managing files on your operating system.

### How to Backup a World
1. Navigate to the `saves/` folder inside the game's root directory (or AppData in a production build).
2. Locate the folder with the name of the world you want to backup (e.g., `saves/my_first_world/`).
3. Copy the entire folder and paste it into a safe location (like a ZIP file or cloud storage).

### How to Import a World
1. Obtain a valid world folder (e.g., extracted from a ZIP file shared by a friend).
2. Navigate to your game's `saves/` directory.
3. Paste the entire world folder into the `saves/` directory.
4. When you open the game and go to the Main Menu, the `get_worlds()` command will automatically scan the `saves/` directory and list your newly imported world so you can play it immediately!

## 7. Commands

| Command | Description |
|---------|-------------|
| `get_worlds()` | Lists all available worlds by scanning `saves/` |
| `create_world(name)` | Creates a new world, sets it as active, and saves it |
| `delete_world(world_id)` | Deletes a world's directory |
| `load_world(world_id)` | Loads a world and sets it as active |
| `save_game()` | Saves the currently active world |
