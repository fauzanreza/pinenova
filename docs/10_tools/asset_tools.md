# Pinenova — Asset Tools

## 1. slice_sprites.py

Removes chroma key green background and slices sprite sheets into individual frames.

**Input:** `assets_raw/sprites/suisei_sprite_sheet.png`
**Output:** `src/assets/sprites/suisei/suisei_front_0.png`, etc.

**Parameters:**
- `tile_width`: Width of each sprite frame (default: 32)
- `tile_height`: Height of each sprite frame (default: 32)

**Direction mapping:**
Row 0 = front (south), Row 1 = left (west), Row 2 = right (east), Row 3 = back (north)

## 2. validate_assets.py

Scans `src/assets/` and `data/definitions/` for integrity issues.

**Checks performed:**
- Duplicate content IDs across all definitions
- Missing directional sprites declared in visual.json
- Invalid JSON files
- Missing required fields in definitions
- Reports errors with file paths for easy fixing

**Usage:** `python scripts/assets_pipeline/validate_assets.py [--path src/assets]`

## 3. build_manifests.py

Generates `src/assets/manifest.json` by scanning all visual packages.

**Output format:**
```json
{
  "version": 1,
  "packages": [
    {
      "id": "vegetation.tree.pine.large",
      "path": "vegetation/trees/pine/large",
      "directions": ["south"],
      "animations": ["idle"],
      "states": ["normal", "damaged"]
    }
  ]
}
```

## 4. Future Tools

- `build_atlases.py`: Combines individual sprites into texture atlases
- World editor (visual tool for placing authored content)
- Content validator (checks definitions against schema)
- Debug overlay (in-game developer tools)
