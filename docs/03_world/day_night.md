# Pinenova — Day/Night Cycle

## 1. Game Clock

```text
GameClock
├── hour: f32    (0.0 to 24.0)
├── day: i32     (starts at 1)
└── time_scale: f32 (game-minutes per real second)
```

Default: 1 game-minute = 1 real second. A full day = 24 real minutes.

## 2. Time Periods

| Period | Hours | Lighting | Music |
|--------|-------|----------|-------|
| Dawn | 05:00 - 07:59 | Warm yellow, brightening | Gentle wake-up |
| Day | 08:00 - 16:59 | Full brightness | Exploration |
| Evening | 17:00 - 19:59 | Orange/amber, dimming | Winding down |
| Night | 20:00 - 04:59 | Dark blue, low visibility | Calm/mysterious |

## 3. System Integration

The clock drives multiple systems:

```text
GameClock
  ├── NPC Scheduler (check schedule entries)
  ├── Audio Director (select music/ambience by period)
  ├── Rendering (lighting tint, shadow direction)
  └── Gameplay (shop hours, event triggers)
```

## 4. Clock Broadcasting

The Rust game loop advances the clock every tick and broadcasts via `game_tick` event:

```text
GameTickPayload {
    player: PlayerData,
    time: "08:30",
    hour: 8.5,
    day: 1,
    period: "day"
}
```

The HUD displays time and period. Future: visual dimming overlay.
