# Pinenova — Asset Pipeline Documentation

## 1. Pipeline Overview

```text
Artist / AI Generator
  ↓
assets_raw/       (unprocessed: green bg, wrong size)
  ↓
scripts/assets_pipeline/
  ├── slice_sprites.py   (transparency + slicing)
  ├── validate_assets.py (integrity checks)
  └── build_manifests.py (manifest generation)
  ↓
src/assets/       (production-ready)
  ↓
manifest.json     (auto-generated package list)
```

## 2. Available Scripts

| Script | Purpose | Input | Output |
|--------|---------|-------|--------|
| `slice_sprites.py` | Remove chroma key bg, slice spritesheet into frames | `assets_raw/sprites/*.png` | `src/assets/sprites/*/` |
| `validate_assets.py` | Check definitions and visual packages | `src/assets/`, `data/definitions/` | Error report |
| `build_manifests.py` | Generate runtime manifest | `src/assets/` | `src/assets/manifest.json` |

## 3. Validation Checks

```text
❌ Duplicate content ID
❌ Missing directional sprite (declared but file missing)
❌ Invalid JSON in visual.json or definition.json
❌ Missing required fields in definition
❌ Orphaned asset (file exists but no definition references it)
```

## 4. Usage

```bash
# From project root:
pip install -r scripts/assets_pipeline/requirements.txt

# Process sprites
python scripts/assets_pipeline/slice_sprites.py

# Validate
python scripts/assets_pipeline/validate_assets.py

# Build manifest
python scripts/assets_pipeline/build_manifests.py
```
