# Pinenova — Context Protocol for AI Agents

## 1. Purpose

This document tells AI agents which docs to read for which tasks, preventing the need to read the entire repository on every prompt.

## 2. Context Map

| Task Category | Required Reading |
|--------------|-----------------|
| New entity type | README, prd, architecture, asset_architecture, asset_examples, gameplay_architecture, data_model, agent_contract |
| Movement/collision | architecture, player, movement, interaction |
| Audio | architecture, audio_architecture, day_night |
| NPC behavior | architecture, npc_ai, interaction, day_night |
| UI changes | architecture, ui_architecture |
| Save/load | save_architecture, serialization, data_model |
| World generation | architecture, world_generation, terrain |
| Rendering | rendering_and_animation, camera, performance |
| Asset processing | asset_pipeline, asset_architecture, coding_standards |
| New documentation | This file, agent_contract, coding_standards |

## 3. Priority Order

When documents conflict:
1. `prd.md` — product scope
2. `architecture.md` — system boundaries
3. `data_model.md` — canonical schemas
4. `asset_architecture.md` — asset rules
5. `agent_contract.md` — implementation constraints

**Never silently resolve a conflict. Report it.**

## 4. File Locations

| Category | Path |
|----------|------|
| Project docs | `docs/00_project/` |
| Architecture | `docs/01_architecture/` |
| Gameplay | `docs/02_gameplay/` |
| World | `docs/03_world/` |
| Content/Assets | `docs/04_content/` |
| Audio | `docs/05_audio/` |
| Rendering | `docs/06_rendering/` |
| UI | `docs/07_ui/` |
| Persistence | `docs/08_persistence/` |
| Engineering | `docs/09_engineering/` |
| Tools | `docs/10_tools/` |
| Build | `docs/11_build_release/` |
| AI Agent | `docs/12_ai_agent/` |
