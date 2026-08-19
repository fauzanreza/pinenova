### Yang seharusnya ditambahkan

Aku akan menaikkan struktur dokumentasinya menjadi kira-kira seperti ini:

```text
pinenova/
│
├── 00_project/
│   ├── README.md
│   ├── vision.md
│   ├── prd.md
│   ├── roadmap.md
│   └── glossary.md
│
├── 01_architecture/
│   ├── architecture.md
│   ├── gameplay_architecture.md
│   ├── data_architecture.md
│   ├── networking_architecture.md
│   └── save_architecture.md
│
├── 02_gameplay/
│   ├── player.md
│   ├── movement.md
│   ├── interaction.md
│   ├── inventory.md
│   ├── items.md
│   ├── crafting.md
│   ├── economy.md
│   ├── quests.md
│   ├── dialogue.md
│   ├── npc_ai.md
│   ├── relationships.md
│   ├── vehicles.md
│   └── buildings.md
│
├── 03_world/
│   ├── world_generation.md
│   ├── terrain.md
│   ├── biomes.md
│   ├── weather.md
│   ├── seasons.md
│   ├── day_night.md
│   ├── navigation.md
│   └── world_events.md
│
├── 04_content/
│   ├── asset_architecture.md
│   ├── asset_examples.md
│   ├── asset_pipeline.md
│   ├── content_registry.md
│   ├── sprites.md
│   ├── tilesets.md
│   ├── buildings.md
│   ├── objects.md
│   ├── characters.md
│   └── variants.md
│
├── 05_audio/
│   ├── audio_architecture.md
│   ├── music.md
│   ├── ambient.md
│   ├── sfx.md
│   ├── voice.md
│   └── audio_assets.md
│
├── 06_rendering/
│   ├── rendering_and_animation.md
│   ├── camera.md
│   ├── lighting.md
│   ├── particles.md
│   ├── shaders.md
│   ├── weather_rendering.md
│   └── performance.md
│
├── 07_ui/
│   ├── ui_architecture.md
│   ├── hud.md
│   ├── menus.md
│   ├── inventory_ui.md
│   ├── dialogue_ui.md
│   ├── settings.md
│   └── accessibility.md
│
├── 08_persistence/
│   ├── save_architecture.md
│   ├── serialization.md
│   ├── migration.md
│   └── backup_recovery.md
│
├── 09_engineering/
│   ├── folder_structure.md
│   ├── coding_standards.md
│   ├── error_handling.md
│   ├── logging.md
│   ├── configuration.md
│   ├── testing.md
│   └── debugging.md
│
├── 10_tools/
│   ├── development_workflow.md
│   ├── asset_tools.md
│   ├── world_editor.md
│   ├── content_validator.md
│   └── debug_tools.md
│
├── 11_build_release/
│   ├── build_pipeline.md
│   ├── packaging.md
│   ├── versioning.md
│   ├── release.md
│   └── distribution.md
│
└── 12_ai_agent/
    ├── agent_contract.md
    ├── task_protocol.md
    ├── context_protocol.md
    ├── change_policy.md
    └── architecture_decisions.md
```

Dan ada beberapa hal **penting banget** yang belum ada di v2.

---

# 1. Audio harus punya architecture sendiri 🎵

Jangan hanya:

```text
assets/audio/
```

Game production biasanya perlu membedakan **music, ambience, SFX, UI audio, voice**, dan sistem yang mengontrol kapan semuanya dimainkan.

Misalnya:

```text
audio/
├── music/
│   ├── exploration/
│   │   ├── day/
│   │   ├── evening/
│   │   └── night/
│   ├── town/
│   ├── interior/
│   ├── combat/
│   ├── events/
│   └── special/
│
├── ambience/
│   ├── forest/
│   ├── town/
│   ├── rain/
│   ├── wind/
│   ├── night/
│   └── interior/
│
├── sfx/
│   ├── player/
│   ├── footsteps/
│   ├── vehicles/
│   ├── furniture/
│   ├── environment/
│   ├── doors/
│   ├── ui/
│   └── interactions/
│
├── voice/
│   ├── npc/
│   └── player/
│
└── ui/
    ├── click
    ├── confirm
    ├── cancel
    └── notification
```

Lalu **music tidak dipanggil langsung oleh gameplay code**.

Misalnya:

```text
World State
    │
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

Jadi sistem bisa melakukan:

```text
Forest Day
       ↓
Forest Evening
       ↓
Forest Evening + Rain
```

tanpa setiap sistem game tahu file MP3 mana yang harus dimainkan.

Itu jauh lebih scalable.

---

# 2. Gameplay logic masih perlu dipecah

v2 punya `gameplay_architecture.md`, tapi belum cukup dalam untuk game besar.

Seharusnya ada:

```text
gameplay/
├── player.md
├── movement.md
├── interaction.md
├── inventory.md
├── item_system.md
├── equipment.md
├── crafting.md
├── farming.md
├── economy.md
├── shops.md
├── quests.md
├── dialogue.md
├── npc_ai.md
├── relationships.md
├── vehicles.md
├── buildings.md
└── events.md
```

Contohnya **interaction** harus punya model:

```text
Player
  ↓
Interaction Query
  ↓
Candidate Entities
  ↓
Capability Check
  ↓
Permission / Condition Check
  ↓
Interaction Resolver
  ↓
Gameplay Command
  ↓
State Mutation
  ↓
Event
```

Bukan:

```javascript
if (sprite === chair) {
   sit();
}
```

---

# 3. NPC AI perlu dokumen sendiri

Ini salah satu yang paling penting.

NPC seharusnya punya:

```text
NPC
├── identity
├── needs
├── schedule
├── goals
├── relationships
├── memory
├── navigation
├── behavior
└── state
```

Dan behavior:

```text
Schedule
   ↓
Goal Selection
   ↓
Utility / Rule Evaluation
   ↓
Action
   ↓
Navigation
   ↓
Interaction
   ↓
State Update
```

Misalnya:

```text
07:00
 ↓
NPC wakes
 ↓
eat breakfast
 ↓
walk to shop
 ↓
work
 ↓
go home
 ↓
sleep
```

AI agent perlu tahu bahwa **schedule, navigation, animation, dan interaction adalah subsystem berbeda**.

---

# 4. UI/UX belum cukup

Perlu:

```text
ui/
├── hud
├── inventory
├── dialogue
├── map
├── shop
├── crafting
├── settings
├── pause
├── save_load
├── notifications
└── accessibility
```

Dan UI tetap harus mengikuti prinsip:

```text
UI
 ↓
Command
 ↓
Rust
 ↓
State
 ↓
Event
 ↓
UI update
```

Bukan UI langsung mengubah state.

---

# 5. Save system perlu jauh lebih serius

Ini sangat penting untuk game simulation.

Misalnya:

```text
Save
├── metadata
│   ├── save_version
│   ├── game_version
│   └── timestamp
│
├── world
│   ├── seed
│   ├── generator_version
│   └── modifications
│
├── player
├── inventory
├── entities
├── NPCs
├── quests
├── relationships
├── economy
└── settings
```

Dan harus ada:

```text
Save v1
   ↓
Migration
   ↓
Save v2
```

Jangan sampai update game membuat save lama mati.

---

# 6. Rendering juga belum lengkap

Selain sprite:

```text
rendering/
├── sprites
├── animation
├── camera
├── depth_sorting
├── particles
├── weather
├── lighting
├── transitions
├── screen_effects
└── optimization
```

Termasuk:

* sprite batching;
* texture atlas;
* object pooling;
* culling;
* chunk rendering;
* animation optimization;
* draw-call management;
* memory budget.

---

# 7. Asset pipeline harus lebih serius

Ini penting kalau game nantinya punya ribuan asset.

Idealnya:

```text
Artist
  ↓
assets_raw
  ↓
Importer
  ↓
Validator
  ↓
Processor
  ↓
Atlas Builder
  ↓
Manifest Builder
  ↓
Production Assets
```

Validator harus bisa mendeteksi:

```text
❌ duplicate asset ID
❌ missing south sprite
❌ invalid dimensions
❌ wrong pixel scale
❌ missing anchor
❌ orphaned asset
❌ invalid definition reference
❌ duplicate animation
❌ unsupported format
```

Jadi AI agent tidak perlu menebak apakah asset valid.

---

# 8. Yang paling penting untuk AI agent: dependency/context system

Ini justru bagian yang akan membuat AI agent konsisten.

Misalnya agent menerima:

> Tambahkan motor baru.

Agent harus tahu:

```text
Read:
├── README
├── prd
├── architecture
├── asset_architecture
├── asset_examples
├── vehicles
├── data_model
└── agent_contract

Modify:
├── asset package
├── definition
└── registry

Validate:
├── asset validator
├── schema validator
└── tests
```

Sedangkan kalau task:

> Tambahkan musik ketika hujan malam.

Context-nya berbeda:

```text
Read:
├── architecture
├── audio_architecture
├── music
├── weather
├── day_night
└── agent_contract
```

Ini membuat AI tidak perlu membaca **seluruh repository documentation setiap prompt**.

---

## Jadi kesimpulannya

**v2 = fondasi yang bagus, tetapi belum production-complete.**

Kalau targetmu hanya:

> "buat prototype game"

v2 sudah lebih dari cukup.

Tapi kalau targetmu:

> **"buat game dengan struktur engineering yang bisa dikembangkan AI agent secara konsisten selama berbulan-bulan/tahun, dengan ratusan sistem dan ribuan asset"**

aku **belum akan menganggap v2 final**.

Aku justru akan membuat **v3 sebagai Project Specification Pack**, dengan sekitar **30-40 `.md` files**, bukan satu dokumen raksasa.

Dan menurutku itu lebih tepat daripada terus memperbesar `prd.md`. Prinsipnya:

```text
                    PINENOVA
                       │
       ┌───────────────┼────────────────┐
       │               │                │
   GAMEPLAY         WORLD           CONTENT
       │               │                │
   NPC/Quest       Terrain          Assets
   Economy         Weather          Sprites
   Vehicle         Seasons          Tiles
   Inventory       Day/Night        Buildings
       │               │                │
       └───────────────┼────────────────┘
                       │
                  ENGINEERING
                       │
        ┌──────────────┼───────────────┐
        │              │               │
      Rust           Phaser          Python
        │              │               │
     Logic         Rendering        Pipeline
        │              │               │
        └──────────────┼───────────────┘
                       │
                  AI AGENT LAYER
                       │
              Context + Contract
              + Workflow + Tests
```

