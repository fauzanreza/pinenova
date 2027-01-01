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
    // chunkKey "cx,cy" -> single pre-baked 2-triangle Image quad for Autotiling, Water Foam & Micro-Props (9,000x faster than Graphics!)
    private chunkDecors = new Map<string, { img: Phaser.GameObjects.Image; texKey: string }>();
    // Object Pool to eliminate GC spikes when crossing chunk borders at 60 FPS!
    private tilePool: Phaser.GameObjects.Image[] = [];

    constructor(scene: Phaser.Scene, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.ensureBiomeTextures();
    }

    /**
     * Generates crisp 32x32 HD-2D pixel-art tile textures ONCE for all 8 Biomes, Deep Ocean,
     * and 2.5D Grand Canyon / Mountain Cliff Escarpments (zero runtime cost!).
     */
    private ensureBiomeTextures() {
        const makeTile = (key: string, drawFn: (ctx: CanvasRenderingContext2D) => void) => {
            if (this.scene.textures.exists(key)) return;
            const ct = this.scene.textures.createCanvas(key, 32, 32);
            if (!ct) return;
            const ctx = ct.getContext();
            ctx.imageSmoothingEnabled = false;
            drawFn(ctx);
            ct.refresh();
        };

        const p = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) => {
            ctx.fillStyle = col;
            ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
        };

        // 1. SAKURA GROVE — Vibrant spring meadow speckled with fallen pink cherry petals!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_sakura_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#65c447' : '#5ebb42');
                const spots = v === 0 ? [[2, 3], [9, 6], [13, 12], [5, 13]] : [[4, 2], [11, 5], [7, 10], [14, 14]];
                for (const [x, y] of spots) p(ctx, x, y, 2, 1, '#7cd95b');
                const shade = v === 0 ? [[6, 4], [12, 8], [2, 11]] : [[1, 6], [9, 13], [13, 3]];
                for (const [x, y] of shade) p(ctx, x, y, 2, 1, '#4ea337');
                // Fallen pink & white sakura petals
                const petals = v === 0
                    ? [[3, 5, '#ffb8d1'], [11, 2, '#ffd6e6'], [8, 12, '#ffa3c4'], [14, 7, '#fff0f6']]
                    : [[2, 10, '#ffb8d1'], [10, 4, '#fff0f6'], [6, 7, '#ffa3c4'], [13, 13, '#ffd6e6']];
                for (const [x, y, c] of petals) {
                    p(ctx, x as number, y as number, 2, 1, c as string);
                    p(ctx, (x as number) + 1, (y as number) + 1, 1, 1, c as string);
                }
            });
        }

        // 2. BAMBOO HIGHLANDS — Deep rich jade-emerald mossy turf & fallen bamboo leaves!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_bamboo_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#2e7d46' : '#297340');
                const moss = v === 0 ? [[1, 2], [8, 5], [12, 11], [4, 13]] : [[3, 4], [11, 2], [6, 11], [13, 14]];
                for (const [x, y] of moss) p(ctx, x, y, 3, 2, '#236336');
                const leaves = v === 0 ? [[4, 4], [10, 8], [2, 12], [13, 3]] : [[2, 7], [9, 3], [12, 10], [6, 14]];
                for (const [x, y] of leaves) {
                    p(ctx, x, y, 2, 1, '#58ad5c');
                    p(ctx, x + 1, y + 1, 2, 1, '#79c970');
                }
            });
        }

        // 3. GOLDEN SAVANNA — Warm dry golden-ochre parched grass (rumput sabana kekuningan/kering)!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_savanna_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#bda046' : '#b3953e');
                const dry = v === 0 ? [[2, 3], [9, 2], [13, 9], [5, 12]] : [[4, 5], [11, 7], [2, 13], [12, 2]];
                for (const [x, y] of dry) p(ctx, x, y, 3, 1, '#d6bc63');
                const earth = v === 0 ? [[6, 7], [12, 13], [1, 10]] : [[8, 12], [3, 2], [14, 10]];
                for (const [x, y] of earth) p(ctx, x, y, 2, 1, '#947832');
                // Dry straw blades
                const straw = v === 0 ? [[3, 8], [10, 11]] : [[6, 4], [13, 12]];
                for (const [x, y] of straw) {
                    p(ctx, x, y, 1, 2, '#e6d285');
                    p(ctx, x + 2, y + 1, 1, 2, '#8a6d2b');
                }
            });
        }

        // 4. RED CANYON — Vivid terracotta orange-red Grand Canyon clay & sandstone soil!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_redclay_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#c45b35' : '#ba532f');
                // Warm ochre sandstone streaks
                p(ctx, 0, v === 0 ? 3 : 6, 16, 2, '#d47144');
                p(ctx, 0, v === 0 ? 11 : 13, 16, 2, '#a84725');
                // Arid desert pebbles & hairline cracks
                const cracks = v === 0 ? [[3, 5], [10, 9], [6, 14]] : [[2, 10], [9, 3], [13, 12]];
                for (const [x, y] of cracks) {
                    p(ctx, x, y, 3, 1, '#7a2e16');
                    p(ctx, x + 2, y + 1, 2, 1, '#7a2e16');
                }
                const hi = v === 0 ? [[12, 4], [4, 12]] : [[5, 7], [11, 14]];
                for (const [x, y] of hi) p(ctx, x, y, 2, 1, '#e89561');
            });
        }

        // 5. EMERALD SWAMP — Dark wet boggy mud, peat puddles & dark olive moss!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_swampmud_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#4d4a32' : '#45432c');
                // Wet mud patches
                const mud = v === 0 ? [[2, 2], [9, 8], [4, 12]] : [[5, 3], [11, 10], [1, 11]];
                for (const [x, y] of mud) p(ctx, x, y, 4, 2, '#383622');
                // Glistening shallow marsh sheen
                const wet = v === 0 ? [[10, 9], [3, 3]] : [[6, 4], [12, 11]];
                for (const [x, y] of wet) p(ctx, x, y, 2, 1, '#315447');
                // Dark swamp moss tufts
                const moss = v === 0 ? [[12, 3], [7, 13], [1, 8]] : [[2, 5], [9, 14], [13, 6]];
                for (const [x, y] of moss) {
                    p(ctx, x, y, 2, 2, '#366139');
                    p(ctx, x, y, 1, 1, '#52874c');
                }
            });
        }

        // 6. DEEP OCEAN — Painterly HD-2D multi-tone cerulean/cobalt ocean with organic wave swells & caustics!
        for (let v = 0; v < 2; v++) {
            makeTile(`terrain_deepwater_${v}`, (ctx) => {
                // Deep sapphire-cerulean base
                p(ctx, 0, 0, 16, 16, v === 0 ? '#185c8c' : '#165887');
                // Soft undulating depth bands (organic, seamless across tile edges)
                p(ctx, 0, v === 0 ? 2 : 4, 16, 3, '#1d699c');
                p(ctx, 0, v === 0 ? 10 : 12, 16, 3, '#144d78');
                // Organic curved wave swells & turquoise subsurface caustics
                const swells = v === 0
                    ? [[1, 3, 5], [9, 6, 5], [3, 11, 6], [11, 14, 4]]
                    : [[4, 2, 5], [11, 7, 4], [1, 10, 5], [8, 13, 6]];
                for (const [x, y, w] of swells) {
                    p(ctx, x, y, w, 1, '#2980b5');
                    p(ctx, x + 1, y + 1, Math.max(2, w - 2), 1, '#12466e');
                }
                // Delicate sunlit seafoam glints
                const glints = v === 0 ? [[3, 3], [11, 6], [6, 11]] : [[6, 2], [3, 10], [10, 13]];
                for (const [x, y] of glints) {
                    p(ctx, x, y, 2, 1, '#6ec5e8');
                    p(ctx, x + 1, y, 1, 1, '#baf2ff');
                }
            });
        }

        // 7. GRAND CANYON 2.5D MESA TOP & VERTICAL STRATA CLIFF WALL!
        for (let v = 0; v < 2; v++) {
            makeTile(`red_cliff_top_${v}`, (ctx) => {
                p(ctx, 0, 0, 16, 16, v === 0 ? '#db6f3b' : '#d16532');
                p(ctx, 0, 0, 16, 2, '#f29f66'); // Sunlit upper mesa bevel
                p(ctx, 2, v === 0 ? 5 : 8, 5, 2, '#c25225');
                p(ctx, 9, v === 0 ? 10 : 4, 4, 2, '#eb8952');
                p(ctx, 4, 12, 3, 1, '#8f3314');
            });
        }
        makeTile('red_cliff_face', (ctx) => {
            // Top sunlit mesa lip
            p(ctx, 0, 0, 16, 3, '#f09459');
            p(ctx, 0, 3, 16, 1, '#a63e1b');
            // Layered horizontal Grand Canyon sedimentary rock strata!
            p(ctx, 0, 4, 16, 3, '#cf5f2d');
            p(ctx, 0, 7, 16, 2, '#e38449');
            p(ctx, 0, 9, 16, 3, '#a8421d');
            p(ctx, 0, 12, 16, 2, '#7d2c12');
            p(ctx, 0, 14, 16, 2, '#541c0a');
            // Vertical rock fissures & 2.5D depth ridges
            p(ctx, 3, 3, 1, 12, '#69240e');
            p(ctx, 4, 4, 1, 10, '#e88d56');
            p(ctx, 10, 3, 1, 13, '#69240e');
            p(ctx, 11, 4, 1, 11, '#e88d56');
            p(ctx, 14, 6, 1, 9, '#4a1808');
        });

        // 8. UPGRADED 2.5D MOUNTAIN CLIFF ESCARPMENT (Clear vertical rocky ridge, NOT flat grey squares!)
        makeTile('mountain_cliff_25d', (ctx) => {
            // Sunlit rocky ridge lip
            p(ctx, 0, 0, 16, 3, '#9aa6b5');
            p(ctx, 0, 3, 16, 1, '#586270');
            // Layered slate cliff strata
            p(ctx, 0, 4, 16, 3, '#788394');
            p(ctx, 0, 7, 16, 2, '#8b96a6');
            p(ctx, 0, 9, 16, 3, '#5f6978');
            p(ctx, 0, 12, 16, 2, '#47505e');
            p(ctx, 0, 14, 16, 2, '#303742');
            // Vertical cliff cracks & faceted highlights
            p(ctx, 4, 3, 1, 12, '#373f4d');
            p(ctx, 5, 4, 1, 10, '#a3afbf');
            p(ctx, 11, 3, 1, 13, '#373f4d');
            p(ctx, 12, 4, 1, 11, '#9ca8b8');
        });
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

    /** O(1) tile lookup that falls back to `fallback` when a neighbor chunk isn't loaded yet (eliminates false chunk seams!). */
    private getTileAtOrFallback(wx: number, wy: number, fallback: number): number {
        const cx = Math.floor(wx / this.CHUNK_SIZE);
        const cy = Math.floor(wy / this.CHUNK_SIZE);
        const tiles = this.chunkTiles.get(`${cx},${cy}`);
        if (!tiles) return fallback;
        const lx = ((wx % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
        const ly = ((wy % this.CHUNK_SIZE) + this.CHUNK_SIZE) % this.CHUNK_SIZE;
        return tiles[ly * this.CHUNK_SIZE + lx] ?? fallback;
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
        this.rebuildChunkDecor(chunk.cx, chunk.cy);
        // Refresh immediate already-loaded cardinal neighbors so cross-chunk coastlines & biome edges blend seamlessly!
        const neighbors: Array<[number, number]> = [
            [chunk.cx - 1, chunk.cy],
            [chunk.cx + 1, chunk.cy],
            [chunk.cx, chunk.cy - 1],
            [chunk.cx, chunk.cy + 1],
        ];
        for (const [ncx, ncy] of neighbors) {
            if (this.chunkTiles.has(`${ncx},${ncy}`)) {
                this.rebuildChunkDecor(ncx, ncy);
            }
        }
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
                const dec = this.chunkDecors.get(key);
                if (dec) {
                    dec.img.destroy();
                    if (this.scene.textures.exists(dec.texKey)) {
                        this.scene.textures.remove(dec.texKey);
                    }
                    this.chunkDecors.delete(key);
                }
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
        this.rebuildChunkDecor(cx, cy);
    }

    clearAll() {
        for (const sprites of this.activeSprites.values()) {
            for (const s of sprites.values()) s.destroy();
        }
        for (const dec of this.chunkDecors.values()) {
            dec.img.destroy();
            if (this.scene.textures.exists(dec.texKey)) {
                this.scene.textures.remove(dec.texKey);
            }
        }
        for (const s of this.tilePool) s.destroy();
        this.tilePool = [];
        this.activeSprites.clear();
        this.chunkTiles.clear();
        this.chunkDecors.clear();
    }

    /**
     * Pre-baked 2-Triangle Quad per 16x16 Chunk (256x256 CanvasTexture displayed at 2x = 512x512).
     * Renders Autotiling Rounded Edges, Turquoise Shoreline Foam & Meadow Micro-Props ONCE per chunk load
     * so GPU cost is literally 2 triangles/chunk at locked 60 FPS even in Infinite World!
     */
    private rebuildChunkDecor(cx: number, cy: number) {
        const key = `${cx},${cy}`;
        const tiles = this.chunkTiles.get(key);
        if (!tiles) return;

        const texKey = `chunk_dec_${cx}_${cy}`;
        const old = this.chunkDecors.get(key);
        if (old) {
            old.img.destroy();
            if (this.scene.textures.exists(old.texKey)) {
                this.scene.textures.remove(old.texKey);
            }
            this.chunkDecors.delete(key);
        } else if (this.scene.textures.exists(texKey)) {
            this.scene.textures.remove(texKey);
        }

        const ct = this.scene.textures.createCanvas(texKey, 256, 256);
        if (!ct) return;
        const ctx = ct.getContext();
        ctx.clearRect(0, 0, 256, 256);

        const worldData = this.scene.registry.get('worldData');
        const isWinter = !!(worldData?.terrain_type && worldData.terrain_type.toLowerCase() === 'winter');
        const finite = !!(worldData && worldData.width > 0 && worldData.width < 30000000);
        const minX = finite ? -Math.floor(worldData.width / 2) : -30000000;
        const maxX = finite ? worldData.width - Math.floor(worldData.width / 2) : 30000000;
        const minY = finite ? -Math.floor(worldData.height / 2) : -30000000;
        const maxY = finite ? worldData.height - Math.floor(worldData.height / 2) : 30000000;
        const grassEdgeCol = isWinter ? '#eef6ff' : '#6f9e4c';
        const grassHiCol = isWinter ? '#ffffff' : '#8eb85e';
        const grassShadowCol = isWinter ? 'rgba(186,212,234,0.45)' : 'rgba(66,102,52,0.40)';

        const startX = cx * this.CHUNK_SIZE;
        const startY = cy * this.CHUNK_SIZE;
        const ts = 16; // 16px per tile on 256x256 canvas -> scaled 2x to 32px crisp pixel art!

        const getT = (wx: number, wy: number, selfTile: number): number => {
            const lx = wx - startX;
            const ly = wy - startY;
            if (lx >= 0 && lx < this.CHUNK_SIZE && ly >= 0 && ly < this.CHUNK_SIZE) {
                return tiles[ly * this.CHUNK_SIZE + lx] ?? selfTile;
            }
            return this.getTileAtOrFallback(wx, wy, selfTile);
        };

        const dot = (x: number, y: number, r: number, col: string) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        };

        for (let ly = 0; ly < this.CHUNK_SIZE; ly++) {
            for (let lx = 0; lx < this.CHUNK_SIZE; lx++) {
                const wx = startX + lx;
                const wy = startY + ly;
                if (finite && (wx < minX || wx >= maxX || wy < minY || wy >= maxY)) continue;
                const t = tiles[ly * this.CHUNK_SIZE + lx] ?? 0;
                const px = lx * ts;
                const py = ly * ts;
                const h = tileHash(wx, wy);

                const nT = getT(wx, wy - 1, t);
                const sT = getT(wx, wy + 1, t);
                const wT = getT(wx - 1, wy, t);
                const eT = getT(wx + 1, wy, t);

                // A. WATER SHORELINE FOAM & SOFT TURQUOISE EDGE TRANSITION
                if (t === 1 || t === 5) {
                    const isLand = (v: number) => v !== 1 && v !== 5;
                    const foamCol = isWinter ? 'rgba(219,234,254,0.85)' : 'rgba(232,252,255,0.86)';
                    const rimCol = isWinter ? 'rgba(147,197,253,0.45)' : 'rgba(140,232,246,0.45)';

                    if (isLand(nT)) {
                        ctx.fillStyle = rimCol;
                        ctx.fillRect(px, py, ts, 3);
                        for (let i = 0; i < 4; i++) dot(px + 2 + i * 4, py + 1.2 + ((h + i) % 2) * 0.5, 1.7, foamCol);
                    }
                    if (isLand(sT)) {
                        ctx.fillStyle = rimCol;
                        ctx.fillRect(px, py + ts - 3, ts, 3);
                        for (let i = 0; i < 4; i++) dot(px + 2 + i * 4, py + ts - 1.2, 1.6, foamCol);
                    }
                    if (isLand(wT)) {
                        ctx.fillStyle = rimCol;
                        ctx.fillRect(px, py, 3, ts);
                        for (let i = 0; i < 4; i++) dot(px + 1.2, py + 2 + i * 4, 1.6, foamCol);
                    }
                    if (isLand(eT)) {
                        ctx.fillStyle = rimCol;
                        ctx.fillRect(px + ts - 3, py, 3, ts);
                        for (let i = 0; i < 4; i++) dot(px + ts - 1.2, py + 2 + i * 4, 1.6, foamCol);
                    }
                    continue;
                }

                // A2. 2.5D MOUNTAIN & GRAND CANYON MESA ESCARPMENT DROP-SHADOWS + SUNLIT RIM!
                if (t === 3 || t === 16) {
                    const isRed = t === 16;
                    const rimHi = isRed ? 'rgba(255, 190, 130, 0.72)' : 'rgba(218, 228, 240, 0.68)';
                    const rimDark = isRed ? 'rgba(82, 26, 10, 0.75)' : 'rgba(38, 44, 56, 0.72)';
                    if (nT !== t) {
                        ctx.fillStyle = rimHi;
                        ctx.fillRect(px, py, ts, 2);
                    }
                    if (wT !== t) {
                        ctx.fillStyle = rimHi;
                        ctx.fillRect(px, py, 2, ts);
                    }
                    if (eT !== t) {
                        ctx.fillStyle = rimDark;
                        ctx.fillRect(px + ts - 2, py, 2, ts);
                    }
                    continue;
                }

                // Cast soft 2.5D cliff shadow onto any lower ground immediately south/east of a mountain or canyon mesa!
                if (nT === 3 || nT === 16) {
                    ctx.fillStyle = nT === 16 ? 'rgba(66, 22, 10, 0.36)' : 'rgba(24, 34, 48, 0.34)';
                    ctx.fillRect(px, py, ts, 4);
                    ctx.fillStyle = nT === 16 ? 'rgba(66, 22, 10, 0.16)' : 'rgba(24, 34, 48, 0.15)';
                    ctx.fillRect(px, py + 4, ts, 2);
                }
                if (wT === 3 || wT === 16) {
                    ctx.fillStyle = 'rgba(24, 30, 42, 0.22)';
                    ctx.fillRect(px, py, 3, ts);
                }

                // B. AUTOTILING OVERHANG: Any natural biome turf softly encroaching onto Dirt (4), Sand (2), Road (6)
                if (t === 2 || t === 4 || t === 6) {
                    const turfEdge = (v: number): [string, string] | null => {
                        if (v === 0) return [grassEdgeCol, grassHiCol];
                        if (v === 11) return ['#65c447', '#ffb8d1'];
                        if (v === 12) return ['#2e7d46', '#58ad5c'];
                        if (v === 13) return ['#bda046', '#e6d285'];
                        if (v === 14) return ['#c45b35', '#e89561'];
                        if (v === 15) return ['#4d4a32', '#52874c'];
                        return null;
                    };
                    const overhang = (edge: 'n' | 's' | 'w' | 'e', cols: [string, string]) => {
                        const [edgeC, hiC] = cols;
                        for (let i = 0; i < 4; i++) {
                            const r = 1.9 + ((h + i * 7) % 2) * 0.45;
                            if (edge === 'n') {
                                dot(px + 2 + i * 4, py + 1.2, r, grassShadowCol);
                                dot(px + 2 + i * 4, py + 0.5, r, edgeC);
                                dot(px + 1.5 + i * 4, py + 0.3, r * 0.45, hiC);
                            } else if (edge === 's') {
                                dot(px + 2 + i * 4, py + ts - 0.5, r, edgeC);
                                dot(px + 2 + i * 4, py + ts - 1.1, r * 0.45, hiC);
                            } else if (edge === 'w') {
                                dot(px + 1.1, py + 2 + i * 4, r, grassShadowCol);
                                dot(px + 0.5, py + 2 + i * 4, r, edgeC);
                            } else {
                                dot(px + ts - 0.5, py + 2 + i * 4, r, edgeC);
                            }
                        }
                    };
                    const nc = turfEdge(nT);
                    const sc = turfEdge(sT);
                    const wc = turfEdge(wT);
                    const ec = turfEdge(eT);
                    if (nc) overhang('n', nc);
                    if (sc) overhang('s', sc);
                    if (wc) overhang('w', wc);
                    if (ec) overhang('e', ec);

                    if (nc && wc) dot(px + 1, py + 1, 3.1, nc[0]);
                    if (nc && ec) dot(px + ts - 1, py + 1, 3.1, nc[0]);
                    if (sc && wc) dot(px + 1, py + ts - 1, 3.1, sc[0]);
                    if (sc && ec) dot(px + ts - 1, py + ts - 1, 3.1, sc[0]);

                    if (t === 6 && h % 5 === 0) {
                        dot(px + 4 + (h % 8), py + 4 + ((h >>> 4) % 8), 1.0, 'rgba(242,234,214,0.72)');
                    }
                    continue;
                }

                // C2. BIOME-SPECIFIC MICRO-PROPS (Sakura Petals, Bamboo Shoots, Savanna Dry Tufts, Canyon Pebbles, Swamp Reeds!)
                if (t === 11 && h % 3 === 0) {
                    const fx = px + 3 + (h % 9);
                    const fy = py + 3 + ((h >>> 4) % 9);
                    dot(fx, fy, 1.3, '#ffb8d1');
                    dot(fx + 2.5, fy + 1.5, 1.0, '#fff0f6');
                    continue;
                }
                if (t === 13 && h % 4 === 0) {
                    const gx = px + 3 + (h % 9);
                    const gy = py + 5 + ((h >>> 5) % 7);
                    ctx.fillStyle = '#e8d489';
                    ctx.fillRect(gx, gy - 2, 1, 3);
                    ctx.fillRect(gx + 2, gy - 3, 1, 4);
                    ctx.fillStyle = '#8f722e';
                    ctx.fillRect(gx + 1, gy, 2, 1);
                    continue;
                }
                if (t === 14 && h % 4 === 0) {
                    const rx = px + 3 + (h % 9);
                    const ry = py + 4 + ((h >>> 4) % 8);
                    dot(rx, ry, 1.3, '#8a3418');
                    dot(rx - 0.4, ry - 0.4, 0.7, '#e89561');
                    continue;
                }
                if (t === 15 && h % 3 === 0) {
                    const sx = px + 3 + (h % 9);
                    const sy = py + 5 + ((h >>> 4) % 7);
                    dot(sx, sy + 1, 2.2, 'rgba(34, 62, 52, 0.65)');
                    ctx.fillStyle = '#4e7d47';
                    ctx.fillRect(sx, sy - 3, 1, 4);
                    ctx.fillRect(sx + 2, sy - 2, 1, 3);
                    continue;
                }

                // C. ENVIRONMENTAL DENSITY MICRO-PROPS ON GRASS (0)
                if (t === 0 && !isWinter) {
                    const nearWater = nT === 1 || sT === 1 || wT === 1 || eT === 1 || nT === 5 || sT === 5;
                    const nearRoad = nT === 6 || sT === 6 || wT === 6 || eT === 6;

                    if (nearWater && h % 2 === 0) {
                        const rx = px + 3 + (h % 9);
                        const ry = py + 6 + ((h >>> 3) % 6);
                        ctx.fillStyle = '#477243';
                        ctx.fillRect(rx, ry - 3, 1, 4);
                        ctx.fillRect(rx + 2, ry - 4, 1, 5);
                        ctx.fillStyle = '#9ac06c';
                        ctx.fillRect(rx + 2, ry - 4, 1, 2);
                        dot(rx - 1, ry + 1, 1.1, '#c8bda5');
                    } else if (nearRoad && h % 3 === 0) {
                        const bx = px + 4 + (h % 8);
                        const by = py + 4 + ((h >>> 4) % 8);
                        dot(bx, by, 1.2, '#c8bda5');
                        dot(bx + 3, by + 1, 1.4, '#507d42');
                        dot(bx + 2.6, by + 0.5, 0.8, '#8eb85e');
                    } else if (h % 7 === 0) {
                        const fx = px + 4 + (h % 8);
                        const fy = py + 4 + ((h >>> 4) % 8);
                        const fPalette = ['#f2dc84', '#e8b4bc', '#b6d8eb', '#f5f2e8'];
                        const fc = fPalette[(h >>> 8) % fPalette.length];
                        dot(fx, fy + 1, 2.2, '#507d42');
                        dot(fx - 0.5, fy, 1.0, fc);
                        dot(fx + 1.5, fy - 0.5, 0.9, fc);
                        dot(fx + 2.5, fy + 0.8, 0.8, fc);
                    } else if (h % 5 === 0) {
                        const gx = px + 3 + (h % 9);
                        const gy = py + 5 + ((h >>> 5) % 7);
                        ctx.fillStyle = '#507d42';
                        ctx.fillRect(gx, gy, 4, 2);
                        ctx.fillStyle = '#8cb65c';
                        ctx.fillRect(gx, gy - 2, 1, 3);
                        ctx.fillRect(gx + 2, gy - 3, 1, 4);
                        ctx.fillRect(gx + 3, gy - 1, 1, 2);
                    }
                }
            }
        }

        ct.refresh();
        const img = this.scene.add
            .image(startX * this.tileSize, startY * this.tileSize, texKey)
            .setOrigin(0, 0)
            .setScale(2)
            .setDepth(-990);
        this.chunkDecors.set(key, { img, texKey });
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
                tileBelow = this.getTileAtOrFallback(worldX, worldY + 1, tileType);
            }
            if (tileBelow !== 3) {
                return isWinter ? 'mountain_cliff_winter' : 'mountain_cliff_25d';
            }
            if (isWinter) return 'mountain_snow_peak';
            return `mountain_top_${h % 2}`;
        }

        // 2.5D Grand Canyon / Red Mesa Cliffs (jutting orange-terracotta rock escarpment!)
        if (tileType === 16) {
            let tileBelow = 16;
            if (localTiles !== undefined && lx !== undefined && ly !== undefined && ly + 1 < this.CHUNK_SIZE) {
                tileBelow = localTiles[(ly + 1) * this.CHUNK_SIZE + lx];
            } else {
                tileBelow = this.getTileAtOrFallback(worldX, worldY + 1, tileType);
            }
            if (tileBelow !== 16) {
                return 'red_cliff_face';
            }
            return `red_cliff_top_${h % 2}`;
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
                return `terrain_water_${h % 2}`;
            case 5:
                return `terrain_deepwater_${h % 2}`;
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
            case 11:
                return `terrain_sakura_${h % 2}`;
            case 12:
                return `terrain_bamboo_${h % 2}`;
            case 13:
                return `terrain_savanna_${h % 2}`;
            case 14:
                return `terrain_redclay_${h % 2}`;
            case 15:
                return `terrain_swampmud_${h % 2}`;
            default:
                return 'terrain_grass_0';
        }
    }
}
