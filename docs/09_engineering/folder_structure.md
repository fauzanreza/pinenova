# Pinenova - Repository Structure

```text
pinenova/
│
├── README.md
├── prd.md
├── architecture.md
├── gameplay_architecture.md
├── asset_architecture.md
├── folder_structure.md
├── data_model.md
├── world_generation.md
├── rendering_and_animation.md
├── agent_contract.md
├── development_workflow.md
│
├── assets_raw/
│   ├── characters/
│   ├── terrain/
│   ├── vegetation/
│   ├── rocks/
│   ├── buildings/
│   ├── structures/
│   ├── furniture/
│   ├── vehicles/
│   ├── items/
│   ├── backgrounds/
│   ├── decorations/
│   └── audio/
│
├── assets_processed/
│   ├── characters/
│   ├── terrain/
│   ├── vegetation/
│   ├── rocks/
│   ├── buildings/
│   ├── structures/
│   ├── furniture/
│   ├── vehicles/
│   └── manifests/
│
├── data/
│   ├── definitions/
│   │   ├── characters/
│   │   ├── terrain/
│   │   ├── vegetation/
│   │   ├── rocks/
│   │   ├── buildings/
│   │   ├── structures/
│   │   ├── furniture/
│   │   ├── vehicles/
│   │   └── items/
│   ├── worlds/
│   └── schemas/
│
├── scripts/
│   ├── assets_pipeline/
│   │   ├── requirements.txt
│   │   ├── slice_sprites.py
│   │   ├── validate_assets.py
│   │   ├── build_atlases.py
│   │   └── build_manifests.py
│   ├── world_tools/
│   └── build_hooks/
│
├── src/
│   ├── index.html
│   ├── main.js
│   ├── style.css
│   ├── assets/
│   │   ├── characters/
│   │   ├── terrain/
│   │   ├── vegetation/
│   │   ├── rocks/
│   │   ├── buildings/
│   │   ├── structures/
│   │   ├── furniture/
│   │   ├── vehicles/
│   │   ├── items/
│   │   ├── backgrounds/
│   │   ├── decorations/
│   │   ├── effects/
│   │   ├── tilemaps/
│   │   ├── ui/
│   │   ├── audio/
│   │   └── fonts/
│   │
│   └── game/
│       ├── scenes/
│       ├── rendering/
│       ├── entities/
│       ├── systems/
│       ├── input/
│       ├── ui/
│       ├── audio/
│       ├── bridge/
│       └── utils/
│
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
│       ├── main.rs
│       ├── commands/
│       ├── events/
│       ├── content/
│       ├── models/
│       └── game/
│           ├── state/
│           ├── world/
│           ├── movement/
│           ├── collision/
│           ├── interaction/
│           ├── npc/
│           ├── inventory/
│           ├── save/
│           └── time/
│
├── tests/
│   ├── rust/
│   ├── frontend/
│   ├── content/
│   └── integration/
│
└── docs/
    ├── decisions/
    └── technical/
```

## Asset folder rule

`src/assets/` mirrors content categories.

Inside a category, each reusable visual package may have its own folder.

Example:

```text
src/assets/vehicles/cars/sedan/model_a/
src/assets/vehicles/cars/sedan/model_b/
src/assets/vehicles/motorcycles/street/model_a/
```

The folder represents a reusable visual package, not a world entity instance.

## Data folder rule

Definitions live independently from image files.

```text
data/definitions/vehicles/cars/sedan/model_a.json
```

The definition references the visual package ID/key.

This prevents gameplay logic from becoming dependent on filesystem layout.
