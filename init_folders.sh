#!/bin/bash
set -e

echo "=== Pinenova Project Initialization ==="

# Create docs structure
echo "Creating docs structure..."
mkdir -p docs/00_project docs/01_architecture docs/02_gameplay docs/03_world docs/04_content docs/05_audio docs/06_rendering docs/07_ui docs/08_persistence docs/09_engineering docs/10_tools docs/11_build_release docs/12_ai_agent

# Move existing docs to new structure (ignore errors if already moved)
mv docs/README.md docs/00_project/ 2>/dev/null || true
mv docs/prd.md docs/00_project/ 2>/dev/null || true
mv docs/revise.md docs/00_project/ 2>/dev/null || true
mv docs/architecture.md docs/01_architecture/ 2>/dev/null || true
mv docs/gameplay_architecture.md docs/01_architecture/ 2>/dev/null || true
mv docs/data_model.md docs/01_architecture/ 2>/dev/null || true
mv docs/world_generation.md docs/03_world/ 2>/dev/null || true
mv docs/asset_architecture.md docs/04_content/ 2>/dev/null || true
mv docs/asset_examples.md docs/04_content/ 2>/dev/null || true
mv docs/rendering_and_animation.md docs/06_rendering/ 2>/dev/null || true
mv docs/folder_structure.md docs/09_engineering/ 2>/dev/null || true
mv docs/development_workflow.md docs/10_tools/ 2>/dev/null || true
mv docs/agent_contract.md docs/12_ai_agent/ 2>/dev/null || true

# Scaffold asset directories
echo "Creating asset directories..."
mkdir -p assets_raw/{characters,terrain,vegetation,rocks,buildings,structures,furniture,vehicles,items,backgrounds,decorations,audio/music,audio/ambience,audio/sfx,audio/voice,sprites}
mkdir -p assets_processed/{characters,terrain,vegetation,rocks,buildings,structures,furniture,vehicles,manifests}
mkdir -p data/definitions/{characters,terrain,vegetation,rocks,buildings,structures,furniture,vehicles,items}
mkdir -p data/worlds data/schemas
mkdir -p scripts/{assets_pipeline,world_tools,build_hooks}
mkdir -p src/assets/{characters,terrain,vegetation,rocks,buildings,structures,furniture,vehicles,items,backgrounds,decorations,effects,tilemaps,ui,audio/{music,ambience,sfx},fonts,sprites}
mkdir -p src/core/{scenes,entities,rendering,ui,audio,utils}
mkdir -p tests/{rust,frontend,content,integration}
mkdir -p docs/{decisions,technical}

echo "=== Done! Run 'npm install && npm run tauri dev' to start ==="
