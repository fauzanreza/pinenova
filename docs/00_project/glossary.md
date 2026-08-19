# Pinenova — Glossary

## Core Concepts

| Term | Definition |
|------|-----------|
| **Content Definition** | A reusable logical description of a thing (e.g., `vehicle.car.sedan.model_a`). Contains behavior rules and references visuals. |
| **Entity Instance** | One occurrence of a definition in the world (e.g., `entity_8f31`). Has position, state, and runtime data. |
| **Visual Package** | All files required to visually represent one content definition (sprites, atlas, animations, visual.json). |
| **Capability** | A behavior tag on a definition (e.g., `sit`, `door`, `harvestable`). Used for interaction resolution. |
| **Variant** | A controlled variation of a definition (e.g., `red`, `blue`, `winter`). |
| **State** | A runtime condition (e.g., `door=open`, `tree=harvested`). |
| **Anchor** | The pixel point that maps a sprite to its logical grid position. Used for Y-sorting. |
| **Footprint** | The grid cells occupied by an entity for collision purposes. |
| **Chunk** | A spatial partition of the world grid for streaming/loading. |

## Architecture Terms

| Term | Definition |
|------|-----------|
| **Authoritative State** | The Rust backend's version of the truth. Frontend never contradicts it. |
| **Command** | A request from frontend to backend to mutate state (e.g., `handle_move`). |
| **Event** | A notification from backend to frontend about state changes (e.g., `game_tick`). |
| **Bridge** | The TauriBridge class that wraps all IPC between Phaser and Rust. |
| **Presentation Object** | A Phaser GameObject that represents an entity visually. Not the entity itself. |

## Asset Terms

| Term | Definition |
|------|-----------|
| **Raw Asset** | Unprocessed file in `assets_raw/` (may have green background, wrong dimensions). |
| **Processed Asset** | Output of the Python pipeline in `assets_processed/`. |
| **Production Asset** | Final asset in `src/assets/`, ready for Phaser to load. |
| **Manifest** | Auto-generated JSON listing all available visual packages. |
| **Atlas** | A single image containing multiple sprite frames, with a JSON descriptor. |

## Tile Types

| Type | Value | Walkable | Description |
|------|-------|----------|-------------|
| Grass | 0 | ✅ | Standard walkable terrain |
| Water | 1 | ❌ | Shallow water, blocks movement |
| Sand | 2 | ✅ | Beach/desert terrain |
| Stone | 3 | ❌ | Rock formations, walls |
| Dirt | 4 | ✅ | Paths, farmland |
| DeepWater | 5 | ❌ | Ocean, out of bounds |
