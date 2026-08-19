# Pinenova — Camera System

## 1. Follow Mode

The camera follows the player's logical grid position. Phaser's `startFollow` is used with easing (lerp 0.1) for smooth tracking.

```text
Camera follows: player sprite (presentation object)
Bounds: 0, 0, world_width * tile_size, world_height * tile_size
```

## 2. Rendering Interpolation

Camera position updates are **presentation-only**. They never modify authoritative player position.

## 3. Zoom (Future)

```text
Zoom levels: 0.5x, 1x, 1.5x, 2x
Default: 1x
Pixel art mode: pixelArt=true, antialias=false
```

## 4. Camera Bounds

The camera is bounded to the world dimensions so it never shows void outside the map.

## 5. Screen Shake (Future)

For impact feedback (mining, explosions):
```text
camera.shake(duration, intensity)
```
