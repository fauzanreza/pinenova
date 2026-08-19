# Pinenova — Vision

## What is Pinenova?

Pinenova is a 2D top-down life simulation and management RPG where players inhabit a procedurally generated world filled with characters, buildings, vehicles, and interactive objects. The game is built on a hybrid architecture where a Rust/Tauri native backend owns all authoritative game state, while a Phaser.js frontend handles rendering and input.

## Design Philosophy

### 1. Data-Driven Content

Every object in the game — from a chair to a car — is defined by data files, not hardcoded classes. Adding a new chair variant should require creating a JSON definition and a visual package, not writing new gameplay code.

### 2. Authoritative Backend

The Rust backend is the single source of truth. The frontend is a "dumb renderer" that displays what the backend tells it. This prevents desynchronization, enables deterministic simulation, and makes save/load reliable.

### 3. Procedural + Authored

The world is procedurally generated from a seed for terrain and natural elements, but important locations (quest areas, landmarks, NPC homes) are authored and placed deterministically within the generated landscape.

### 4. Scalable Asset Pipeline

Assets flow through a pipeline: raw AI-generated art → Python processing (transparency, slicing) → validated production assets → runtime manifest. This scales to thousands of assets without manual bookkeeping.

### 5. AI Agent Compatibility

The project structure and documentation are designed so that AI coding agents can contribute consistently. Every system has clear boundaries, every object type has a documented creation workflow, and every architectural decision is recorded.

## Inspirations

- **Stardew Valley**: Life simulation, farming, relationships, seasonal world.
- **The Sims**: Object interaction, needs-based NPC AI, building management.
- **Factorio**: Data-driven content system, mod support architecture.
- **Dwarf Fortress**: Deep simulation, emergent behavior from simple rules.

## Target Experience

The player should feel like they're living in a world that exists independently of their actions. NPCs follow schedules, weather changes, day turns to night, and the economy fluctuates. The player's actions ripple through this simulation rather than being the only thing that makes the world tick.
