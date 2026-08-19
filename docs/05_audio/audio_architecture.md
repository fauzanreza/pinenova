# Pinenova — Audio Architecture

## 1. Audio Categories

```text
Audio
├── Music      (background tracks, context-driven)
├── Ambience   (environmental loops, layered)
├── SFX        (one-shot effects, interaction feedback)
├── Voice      (NPC dialogue, future)
└── UI Audio   (clicks, confirms, notifications)
```

## 2. Audio Director

Music is **never called directly by gameplay code**. Instead, an Audio Director reads world state and selects appropriate tracks.

```text
World State
  ├── biome = forest
  ├── time = evening
  ├── weather = rain
  └── player_state = exploration
            │
            ▼
      Audio Director
            │
     ┌──────┴──────┐
     ▼             ▼
 Music Layer    Ambience Layer
```

The Director handles crossfading between contexts:

```text
Forest Day → Forest Evening → Forest Evening + Rain
```

## 3. Asset Organization

```text
src/assets/audio/
├── music/
│   ├── exploration/
│   │   ├── day/
│   │   ├── evening/
│   │   └── night/
│   ├── town/
│   └── interior/
├── ambience/
│   ├── forest/
│   ├── rain/
│   ├── wind/
│   └── night/
├── sfx/
│   ├── footsteps/
│   ├── interactions/
│   ├── environment/
│   └── ui/
└── voice/ (future)
```

## 4. Implementation Location

Audio presentation lives in **Phaser** (`src/core/audio/`). The Rust backend provides the context (biome, time, weather) via events. It never references audio files.

## 5. Technical Requirements

- Crossfading between music tracks (1-2 second fade)
- Layered ambience (multiple ambient loops simultaneously)
- Positional SFX (volume based on distance from source, future)
- Volume controls per category (music, sfx, ambience separate sliders)
