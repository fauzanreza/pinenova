# Pinenova — Coding Standards

## 1. Rust

- Edition: 2021
- Format: `cargo fmt` (default settings)
- Linting: `cargo clippy` (all warnings addressed)
- Naming: `snake_case` for functions/variables, `PascalCase` for types
- Every public function has a doc comment
- Game logic must NEVER be placed in `commands/` — commands are thin wrappers that call into `game/`

## 2. TypeScript

- Strict mode enabled
- No `any` types except for Phaser event payloads (typed via interfaces in TauriBridge)
- Classes for entities, static methods for utilities
- All Tauri IPC calls go through `TauriBridge` — never raw `invoke()` in scenes

## 3. Python

- Python 3.10+
- Type hints on all function signatures
- Scripts must be runnable from project root (`python scripts/assets_pipeline/...`)

## 4. File Naming

| Context | Convention | Example |
|---------|-----------|---------|
| Rust files | `snake_case.rs` | `movement.rs` |
| TypeScript files | `PascalCase.ts` | `WorldScene.ts` |
| Python files | `snake_case.py` | `slice_sprites.py` |
| Asset files | `snake_case` | `tree_pine_large.png` |
| JSON definitions | `snake_case.json` | `chair_wood_basic.json` |
| Content IDs | `dot.separated` | `furniture.chair.wood.basic` |

## 5. Architecture Boundaries

```text
NEVER:
- Put game logic in Phaser scenes
- Put rendering logic in Rust
- Call invoke() outside TauriBridge
- Parse filenames for gameplay behavior
- Save Phaser objects
- Create one class per entity variant
```
