import * as Phaser from 'phaser';

// Tile type to Image Key mapping
const TILE_MAP: Record<number, string> = {
    0: 'terrain_grass',
    1: 'terrain_water',
    2: 'terrain_sand',
    3: 'terrain_stone',
    4: 'terrain_dirt',
    5: 'terrain_water', // DeepWater fallback
    6: 'terrain_road',
    7: 'terrain_floor',
    8: 'terrain_wall',
};

export class TileRenderer {
    private scene: Phaser.Scene;
    private tileSize: number;

    private globalGrid: number[] = [];
    private globalWidth: number = 0;
    private globalHeight: number = 0;

    // Chunk size in tiles (8x8 as requested)
    public readonly CHUNK_SIZE = 8;

    // activeChunks stores the sprite images for each chunk key "cx,cy"
    private activeChunks = new Map<string, Phaser.GameObjects.Image[]>();

    constructor(scene: Phaser.Scene, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
    }

    setWorldData(grid: number[], width: number, height: number) {
        this.globalGrid = grid;
        this.globalWidth = width;
        this.globalHeight = height;
        
        // Clear old chunks if world changes
        for (const sprites of this.activeChunks.values()) {
            sprites.forEach(s => s.destroy());
        }
        this.activeChunks.clear();
    }

    updateChunks(cameraX: number, cameraY: number, renderDistanceChunks: number) {
        if (this.globalWidth === 0) return;

        // Determine center chunk based on camera position
        const centerCX = Math.floor(cameraX / (this.CHUNK_SIZE * this.tileSize));
        const centerCY = Math.floor(cameraY / (this.CHUNK_SIZE * this.tileSize));

        // renderDistanceChunks is total chunks across, so radius is half
        const radius = Math.max(1, Math.floor(renderDistanceChunks / 2));

        const neededChunks = new Set<string>();

        // Gather all chunk coordinates that should be visible
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const cx = centerCX + dx;
                const cy = centerCY + dy;

                const maxCX = Math.ceil(this.globalWidth / this.CHUNK_SIZE);
                const maxCY = Math.ceil(this.globalHeight / this.CHUNK_SIZE);

                if (cx >= 0 && cx < maxCX && cy >= 0 && cy < maxCY) {
                    neededChunks.add(`${cx},${cy}`);
                }
            }
        }

        // Unload chunks that are out of bounds
        for (const [key, sprites] of this.activeChunks.entries()) {
            if (!neededChunks.has(key)) {
                sprites.forEach(s => s.destroy());
                this.activeChunks.delete(key);
            }
        }

        // Load new chunks
        for (const key of neededChunks) {
            if (!this.activeChunks.has(key)) {
                const [cxStr, cyStr] = key.split(',');
                this.activeChunks.set(key, this.createChunk(parseInt(cxStr), parseInt(cyStr)));
            }
        }
    }

    private createChunk(cx: number, cy: number): Phaser.GameObjects.Image[] {
        const sprites: Phaser.GameObjects.Image[] = [];
        const startX = cx * this.CHUNK_SIZE;
        const startY = cy * this.CHUNK_SIZE;

        // Get world metadata to determine biome
        const worldData = this.scene.registry.get('worldData');
        const tType = worldData && worldData.terrain_type ? worldData.terrain_type.toLowerCase() : 'forest';
        const isWinter = tType === 'winter';

        for (let y = 0; y < this.CHUNK_SIZE; y++) {
            for (let x = 0; x < this.CHUNK_SIZE; x++) {
                const worldX = startX + x;
                const worldY = startY + y;

                if (worldX >= this.globalWidth || worldY >= this.globalHeight) continue;

                const tileType = this.globalGrid[worldY * this.globalWidth + worldX];
                let textureKey = TILE_MAP[tileType] ?? 'terrain_grass';

                // Map textures if winter biome
                if (isWinter) {
                    if (textureKey === 'terrain_grass') textureKey = 'terrain_snow';
                    else if (textureKey === 'terrain_dirt') textureKey = 'terrain_snow_path';
                    else if (textureKey === 'terrain_water') textureKey = 'terrain_ice';
                }

                const px = worldX * this.tileSize;
                const py = worldY * this.tileSize;

                const tile = this.scene.add.image(px, py, textureKey).setOrigin(0, 0);
                tile.setDepth(-1000); // Terrain is base layer
                
                // Smooth fade-in transition
                tile.setAlpha(0);
                this.scene.tweens.add({
                    targets: tile,
                    alpha: 1,
                    duration: 300,
                    ease: 'Sine.easeInOut'
                });

                sprites.push(tile);
            }
        }
        return sprites;
    }
}
