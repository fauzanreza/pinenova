# Pinenova — Content Registry

## 1. Purpose

The content registry is the runtime index of all available content definitions. It maps content IDs to their definition data and visual package references.

## 2. Definition Files

Definitions live in `data/definitions/` organized by category:

```text
data/definitions/
├── characters/
│   └── player_default.json
├── vegetation/
│   └── tree_pine_large.json
├── furniture/
│   └── chair_wood_basic.json
└── ...
```

## 3. Content ID Format

```text
domain.type.name[.variant]
```

Examples:
```text
vegetation.tree.pine.large
furniture.chair.wood.basic
vehicle.car.sedan.model_a.red
characters.player.default
```

## 4. Definition Schema

Every definition must include (enforced by `entity_definition.schema.json`):

```text
Required:
  id, category, visual_ref, collision

Optional:
  display_name, tags, interaction, schema_version
```

## 5. Registration

MVP loads definitions from JSON files at startup. Future: hot-reloading for development, mod support.

## 6. ID Uniqueness

The validator (`validate_assets.py`) checks for duplicate IDs across all definition files. Duplicate IDs are a hard error.
