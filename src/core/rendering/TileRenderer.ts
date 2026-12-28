import * as Phaser from 'phaser';
import { StreamedChunk } from '../utils/TauriBridge';

function tileHash(x: number, y: number): number {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
}

/**
 * TileRenderer — True Minecraft-grade Infinite 16x16 Chunk Streaming Terrain Renderer.
 * - Supports unbounded negative & positive coordinates up to ±30,000,000!
 * - Zero full-world tile array in RAM: only stores active streamed 16x16 chunks.
 * - O(1) `updateSingleTile()` for instant Hoe tilling with zero rebuild.
 */
export class TileRenderer {
    private scene: Phaser.Scene;
    private tileSize: number;
    public readonly CHUNK_SIZE = 16;

    // chunkKey "cx,cy" -> 16x16 flat tile ID array
    private chunkTiles = new Map<string, number[]>();
    // chunkKey "cx,cy" -> Map<"wx,wy", Phaser.GameObjects.Image>
    private activeSprites = new Map<string, Map<string, Phaser.GameObjects.Image>>();
    // Object Pool to eliminate GC spikes when crossing chunk borders at 60 FPS!
    private tilePool: Phaser.GameObjects.Image[] = [];

    constructor(scene: Phaser.Scene, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
    }

    private acquireSprite(x: number, y: number, textureKey: string): Phaser.GameObjects.Image {
        const pooled = this.tilePool.pop();
        if (pooled && pooled.scene) {
            pooled.setTexture(textureKey).setPosition(x, y).setActive(true).setVisible(true);
            return pooled;
        }
        return this.scene.add.image(x, y, textureKey).setOrigin(0, 0).setDepth(-1000);
    }

    private releaseSprite(img: Phaser.GameObjects.Image) {
        if (this.tilePool.length < 4096) {
            img.setVisible(false).setActive(false);
            this.tilePool.push(img);
        } else {
            img.destroy();
        }
    }

    hasChunk(cx: number, cy: number): boolean {
        return this.activeSprites.has(`${cx},${cy}`);
    }

    getLoadedChunkCoords(): Array<[number, number]> {
        const out: Array<[number, number]> = [];
        for (const key of this.activeSprites.keys()) {
            const [cx, cy] = key.split(',').map(Number);
            out.push([cx, cy]);
        }
        return out;
    }

    /** O(1) tile lookup at any infinite world coordinate `(wx, wy)` (negative or positive). */
    getTileAt(wx: number, wy: number): number {
        const cx = Math.floor(wx / this.CHUNK_SIZE);
        const cy = Math.floor(wy / this.CHUNK_SIZE);
        const tiles = this.chunkTiles.get(`${cx},${cy}`);
        if (!tiles) return 0;
        const lx = ((wx % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
        const ly = ((wy % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
        return tiles[ly * this.CHUNK_SIZE + lx] ?? 0;
    }

    /** Loads & renders a streamed 16x16 chunk from Rust. */
    loadChunk(chunk: StreamedChunk) {
        const key = `${chunk.cx},${chunk.cy}`;
        this.chunkTiles.set(key, chunk.tiles);

        // Recycle old sprites into pool if reloading
        const existing = this.activeSprites.get(key);
        if (existing) {
            for (const s of existing.values()) this.releaseSprite(s);
        }

        const sprites = new Map<string, Phaser.GameObjects.Image>();
        const startX = chunk.cx * this.CHUNK_SIZE;
        const startY = chunk.cy * this.CHUNK_SIZE;
        const worldData = this.scene.registry.get('worldData');
        const isWinter = !!(worldData?.terrain_type && worldData.terrain_type.toLowerCase() === 'winter');
        const finite = worldData && worldData.width > 0 && worldData.width < 30000000;
        const minX = finite ? -Math.floor(worldData.width / 2) : -30000000;
        const maxX = finite ? worldData.width - Math.floor(worldData.width / 2) : 30000000;
        const minY = finite ? -Math.floor(worldData.height / 2) : -30000000;
        const maxY = finite ? worldData.height - Math.floor(worldData.height / 2) : 30000000;

        for (let ly = 0; ly < this.CHUNK_SIZE; ly++) {
            for (let lx = 0; lx < this.CHUNK_SIZE; lx++) {
                const wx = startX + lx;
                const wy = startY + ly;
                if (finite && (wx < minX || wx >= maxX || wy < minY || wy >= maxY)) continue;
                const tileType = chunk.tiles[ly * this.CHUNK_SIZE + lx] ?? 0;
                const textureKey = this.pickTexture(tileType, wx, wy, isWinter, chunk.tiles, lx, ly);

                const tile = this.acquireSprite(wx * this.tileSize, wy * this.tileSize, textureKey);
                sprites.set(`${wx},${wy}`, tile);
            }
        }
        this.activeSprites.set(key, sprites);
    }

    /** Unloads all chunks outside `keepRadius` from `(centerCX, centerCY)` to keep RAM tiny forever! */
    unloadOutside(centerCX: number, centerCY: number, keepRadius: number) {
        for (const [key, sprites] of this.activeSprites.entries()) {
            const [cxStr, cyStr] = key.split(',');
            const cx = parseInt(cxStr, 10);
            const cy = parseInt(cyStr, 10);
            if (Math.abs(cx - centerCX) > keepRadius || Math.abs(cy - centerCY) > keepRadius) {
                for (const s of sprites.values()) this.releaseSprite(s);
                this.activeSprites.delete(key);
                this.chunkTiles.delete(key);
            }
        }
    }

    /** O(1) surgical update of ONE single tile (e.g. Hoe tilling Grass -> Dirt) with ZERO chunk rebuild! */
    updateSingleTile(wx: number, wy: number, newTileType: number) {
        const cx = Math.floor(wx / this.CHUNK_SIZE);
        const cy = Math.floor(wy / this.CHUNK_SIZE);
        const key = `${cx},${cy}`;
        const tiles = this.chunkTiles.get(key);
        if (tiles) {
            const lx = ((wx % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
            const ly = ((wy % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
            tiles[ly * this.CHUNK_SIZE + lx] = newTileType;
        }

        const chunkMap = this.activeSprites.get(key);
        if (!chunkMap) return;
        const tileImg = chunkMap.get(`${wx},${wy}`);
        if (!tileImg) return;

        const worldData = this.scene.registry.get('worldData');
        const isWinter = !!(worldData?.terrain_type && worldData.terrain_type.toLowerCase() === 'winter');
        tileImg.setTexture(this.pickTexture(newTileType, wx, wy, isWinter));
    }

    clearAll() {
        for (const sprites of this.activeSprites.values()) {
            for (const s of sprites.values()) s.destroy();
        }
        for (const s of this.tilePool) s.destroy();
        this.tilePool = [];
        this.activeSprites.clear();
        this.chunkTiles.clear();
    }

    private pickTexture(
        tileType: number,
        worldX: number,
        worldY: number,
        isWinter: boolean,
        localTiles?: number[],
        lx?: number,
        ly?: number
    ): string {
        const h = tileHash(worldX, worldY);

        if (tileType === 3) {
            let tileBelow = 3;
            if (localTiles !== undefined && lx !== undefined && ly !== undefined && ly + 1 < this.CHUNK_SIZE) {
                tileBelow = localTiles[(ly + 1) * this.CHUNK_SIZE + lx];
            } else {
                tileBelow = this.getTileAt(worldX, worldY + 1);
            }
            if (tileBelow !== 3) {
                return isWinter ? 'mountain_cliff_winter' : 'mountain_cliff_face';
            }
            if (isWinter) return 'mountain_snow_peak';
            return `mountain_top_${h % 2}`;
        }

        if (isWinter) {
            if (tileType === 0) return `terrain_snow_${h % 2}`;
            if (tileType === 4) return 'terrain_snow_path';
            if (tileType === 1 || tileType === 5) return 'terrain_ice';
        }

        switch (tileType) {
            case 0: {
                const r = h % 10;
                if (r < 4) return 'terrain_grass_0';
                if (r < 7) return 'terrain_grass_1';
                if (r < 9) return 'terrain_grass_2';
                return 'terrain_grass_3';
            }
            case 1:
            case 5:
                return `terrain_water_${h % 2}`;
            case 2:
                return `terrain_sand_${h % 2}`;
            case 4:
                return `terrain_dirt_${h % 2}`;
            case 6:
                return `terrain_road_${h % 2}`;
            case 7:
                return 'terrain_floor';
            case 8:
                return 'terrain_wall';
            case 9:
                return 'terrain_asphalt';
            case 10:
                return 'terrain_sidewalk';
            default:
                return 'terrain_grass_0';
        }
    }
}
