# Pinenova — Build Pipeline

## 1. Development

```bash
# Install dependencies
npm install

# Run in development mode (hot reload)
npm run tauri dev
```

This starts:
- Vite dev server on port 1420 (frontend)
- Tauri dev process with Rust backend

## 2. Production Build

```bash
# Build for current platform
npm run tauri build
```

Output: platform-specific installer in `src-tauri/target/release/bundle/`

## 3. Requirements

| Component | Minimum Version |
|-----------|----------------|
| Node.js | 18+ |
| Rust | 1.70+ |
| Python | 3.10+ (for asset pipeline) |
| Tauri CLI | 2.0.0-rc |

## 4. Platform Support

| Platform | Status | Notes |
|----------|--------|-------|
| Linux | ✅ Primary | Development platform |
| Windows | 🔄 Planned | Requires MSVC build tools |
| macOS | 🔄 Planned | Requires Xcode CLI tools |

## 5. Asset Pipeline Integration

Before building, run the asset pipeline:

```bash
python scripts/assets_pipeline/validate_assets.py
python scripts/assets_pipeline/build_manifests.py
npm run tauri build
```
