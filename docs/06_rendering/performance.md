# Pinenova — Performance Guidelines

## 1. Rendering Optimization

| Technique | Status | Description |
|-----------|--------|-------------|
| Pixel Art Mode | ✅ | `pixelArt: true`, nearest-neighbor scaling |
| Camera Culling | 🔄 | Only render objects within camera viewport |
| Sprite Batching | 🔄 | Group draw calls for same texture |
| Texture Atlas | 🔄 | Combine sprites into single atlas |
| Object Pooling | 🔄 | Reuse destroyed game objects |
| Chunk Rendering | 🔄 | Only render loaded chunks |

## 2. Memory Budget

Target: < 200MB RAM for a 50×50 tile world with ~200 entities.

Tile grid (50×50 = 2500 ints): ~10KB
Entities (200 × ~200 bytes): ~40KB
Textures: depends on asset count

## 3. Draw Call Management

Minimize draw calls by:
- Using texture atlases instead of individual PNGs
- Batching entities of the same type
- Culling off-screen objects

## 4. Game Loop Performance

The Rust game loop runs at ~30 ticks/sec (33ms per tick). This is independent of the Phaser render frame rate (60fps). The separation ensures that simulation speed doesn't depend on rendering performance.

## 5. Profiling

Use `console.time()`/`console.timeEnd()` for frontend and `std::time::Instant` for Rust to identify bottlenecks.
