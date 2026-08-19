# Pinenova - System Architecture

## 1. Architecture style

Pinenova uses a state-authoritative native core with a rendering client.

```text
+------------------------------+
|          Phaser.js           |
| rendering / camera / UI      |
| input collection / animation |
+--------------+---------------+
               |
          Tauri bridge
               |
+--------------v---------------+
|          Rust Core           |
| authoritative state          |
| simulation / collision       |
| world / NPC / save / time    |
+--------------+---------------+
               |
       content definitions
               |
+--------------v---------------+
| data/ + runtime manifests    |
+------------------------------+

Offline:
Python -> asset processing/validation
```

The original design explicitly assigns world generation, collision, game state, save/load and native logic to Tauri/Rust, while Phaser handles rendering, input and UI. 

## 2. Rust owns

- player state;
- entity state;
- movement;
- collision;
- interaction validation;
- inventory;
- world generation;
- NPC state;
- authoritative time;
- persistence;
- content definitions;
- deterministic RNG.

## 3. Phaser owns

- sprite objects;
- tilemap rendering;
- camera;
- animations;
- visual interpolation;
- input collection;
- UI;
- audio presentation;
- visual effects.

Phaser must never become the source of gameplay truth.

## 4. Python owns

Offline processing:

- sprite slicing;
- transparency cleanup;
- atlas creation;
- image validation;
- dimension validation;
- naming validation;
- manifest generation;
- content-reference validation.

## 5. Command/event model

### Commands

Commands request mutations:

```text
move_player
interact
open_container
enter_vehicle
exit_vehicle
save_game
```

Rust validates every mutation.

### Events

Events communicate changes:

```text
player_moved
entity_spawned
entity_updated
entity_removed
interaction_result
world_loaded
```

Events are not a replacement for authoritative state.

## 6. Movement flow

```text
Keyboard
  |
  v
Phaser Input
  |
  v
Tauri command
  |
  v
Rust movement system
  |
  +-- collision?
  |
  +-- valid?
  |
  v
Authoritative state
  |
  v
response/event
  |
  v
Phaser renderer
```

## 7. Entity lifecycle

```text
Definition Registry
       |
       v
World Generator / Save Loader
       |
       v
Entity Instance
       |
       v
Rust Entity State
       |
       v
Presentation Sync
       |
       v
Phaser GameObject
```

A Phaser GameObject is a representation of an entity, not the entity itself.

## 8. Collision

Collision is defined by content data.

Supported conceptual shapes:

- single cell;
- rectangle;
- multi-cell footprint;
- optional custom shape if later required.

Image size must never implicitly determine collision.

## 9. Depth

Use a deterministic depth policy.

Concept:

```text
depth = layer_base + anchor_world_y + local_offset
```

Large sprites must have an explicit visual anchor.

Example tree:

```text
sprite extends upward
          |
          |
       canopy
          |
        trunk
          ^
          |
      depth anchor
```

The player sorts against the tree's anchor, not the top of the PNG.

## 10. Chunking

The world model should support chunks conceptually from the beginning, even if MVP initially renders one loaded map.

This allows future streaming without replacing the world model.

## 11. Persistence

Save logical state:

- seed;
- generator version;
- player;
- persistent entities;
- inventory;
- world modifications;
- time;
- relevant NPC state.

Never save Phaser object references.
