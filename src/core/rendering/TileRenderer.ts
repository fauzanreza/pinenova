import * as Phaser from 'phaser';

// Tile type colors matching the Rust TileType enum
const TILE_COLORS: Record<number, number> = {
    0: 0x4a7c3f, // Grass - natural green
    1: 0x3a8fbf, // Water - blue
    2: 0xc2b280, // Sand - sandy beige
    3: 0x6b6b6b, // Stone - grey
    4: 0x8b6b4a, // Dirt - brown
    5: 0x1a4f7f, // DeepWater - dark blue
    6: 0x555555, // Road - dark grey asphalt/gravel
    7: 0x805a3b, // Floor - wood floor brown
    8: 0x333333, // Wall - dark building block
};

export class TileRenderer {
    private scene: Phaser.Scene;
    private tileSize: number;
    private tileGraphics: Phaser.GameObjects.Graphics;

    constructor(scene: Phaser.Scene, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.tileGraphics = scene.add.graphics();
        this.tileGraphics.setDepth(-1000);
    }

    /**
     * Renders the world grid from flat tile data.
     * Each tile is drawn as a filled rectangle with a subtle
     * grid line for visual clarity.
     */
    renderGrid(grid: number[], width: number, height: number) {
        this.tileGraphics.clear();

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const tileType = grid[y * width + x];
                const color = TILE_COLORS[tileType] ?? 0x333333;

                const px = x * this.tileSize;
                const py = y * this.tileSize;

                // Fill tile
                this.tileGraphics.fillStyle(color, 1);
                this.tileGraphics.fillRect(px, py, this.tileSize, this.tileSize);

                // Grid lines (subtle)
                this.tileGraphics.lineStyle(1, 0x000000, 0.1);
                this.tileGraphics.strokeRect(px, py, this.tileSize, this.tileSize);
            }
        }
    }
}
