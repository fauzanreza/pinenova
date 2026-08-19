import * as Phaser from 'phaser';
import { Player } from '../entities/Player';
import { WorldObject } from '../entities/WorldObject';
import { TileRenderer } from '../rendering/TileRenderer';
import { HUD } from '../ui/HUD';
import { TauriBridge, WorldData, EntityData, GameTickPayload } from '../utils/TauriBridge';

/**
 * WorldScene — Main gameplay scene.
 *
 * Architecture flow (from architecture.md):
 *   Keyboard → Phaser Input → Tauri command →
 *   Rust movement system → collision? → valid? →
 *   Authoritative state → response/event → Phaser renderer
 *
 * This scene NEVER modifies game state directly.
 * All mutations go through TauriBridge commands.
 */
export class WorldScene extends Phaser.Scene {
    private player!: Player;
    private worldObjects: WorldObject[] = [];
    private tileRenderer!: TileRenderer;
    private hud!: HUD;
    private tileSize: number = 32;
    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private interactKey!: Phaser.Input.Keyboard.Key;
    private moveCooldown: number = 0;
    private readonly MOVE_DELAY = 150; // ms between moves

    constructor() {
        super({ key: 'WorldScene' });
    }

    create() {
        // Get world data from registry (loaded in PreloadScene)
        const worldData: WorldData | undefined = this.registry.get('worldData');
        const entities: EntityData[] | undefined = this.registry.get('entities');

        // Render terrain
        this.tileRenderer = new TileRenderer(this, this.tileSize);
        if (worldData && worldData.chunks.length > 0) {
            // Provide the global map data to the chunk system
            this.tileRenderer.setWorldData(worldData.chunks[0].grid, worldData.width, worldData.height);
            this.tileSize = worldData.tile_size;
            
            // Initial chunk render around the center
            const startX = Math.floor(worldData.width / 2);
            const startY = Math.floor(worldData.height / 2);
            const initialRD = this.registry.get('renderDistance') || 16;
            this.tileRenderer.updateChunks(startX * this.tileSize, startY * this.tileSize, initialRD);

            // Apply environment tint based on biome
            const tType = worldData.terrain_type ? worldData.terrain_type.toLowerCase() : 'forest';
            
            // We use an overlay rectangle that covers the whole map to tint the screen.
            // HUD is unaffected because it's a separate class/scene layer conceptually.
            if (tType === 'winter') {
                const overlay = this.add.rectangle(0, 0, worldData.width * this.tileSize, worldData.height * this.tileSize, 0xccccff, 0.25).setOrigin(0, 0);
                overlay.setDepth(9000); // High depth to cover terrain and entities
            } else if (tType === 'desert') {
                const overlay = this.add.rectangle(0, 0, worldData.width * this.tileSize, worldData.height * this.tileSize, 0xffaa00, 0.15).setOrigin(0, 0);
                overlay.setDepth(9000);
            }
        }

        // Render entities
        if (entities) {
            for (const e of entities) {
                this.worldObjects.push(new WorldObject(this, e, this.tileSize));
            }
        }

        // Create player at center
        const startX = worldData ? Math.floor(worldData.width / 2) : 25;
        const startY = worldData ? Math.floor(worldData.height / 2) : 25;
        this.player = new Player(this, startX, startY, this.tileSize);

        // Camera follows player without bounds so it always centers
        this.cameras.main.startFollow(this.player.getSprite(), true, 0.1, 0.1);

        // Apply saved zoom from registry
        const savedZoom = this.registry.get('cameraZoom') || 4.0;
        this.cameras.main.setZoom(savedZoom);

        // HUD
        this.hud = new HUD(this);

        // Input setup
        if (this.input.keyboard) {
            const kc = Phaser.Input.Keyboard.KeyCodes;
            this.moveKeys = {
                north_w: this.input.keyboard.addKey(kc.W),
                south_s: this.input.keyboard.addKey(kc.S),
                east_d: this.input.keyboard.addKey(kc.D),
                west_a: this.input.keyboard.addKey(kc.A),
                north_up: this.input.keyboard.addKey(kc.UP),
                south_down: this.input.keyboard.addKey(kc.DOWN),
                east_right: this.input.keyboard.addKey(kc.RIGHT),
                west_left: this.input.keyboard.addKey(kc.LEFT),
            };
            this.interactKey = this.input.keyboard.addKey(kc.E);
            
            // ESC for pause menu
            this.input.keyboard.on('keydown-ESC', () => {
                this.scene.pause();
                this.scene.launch('PauseMenuScene');
            });
        }

        // Listen for authoritative state updates from Rust
        TauriBridge.onGameTick((payload: GameTickPayload) => {
            this.player.updateFromState(
                payload.player.x,
                payload.player.y,
                payload.player.direction
            );
            this.hud.updateCoords(
                payload.player.x,
                payload.player.y,
                payload.player.direction
            );
            this.hud.updateTime(payload.time, payload.day, payload.period);
        });

        console.log('WorldScene created. WASD to move, E to interact.');
    }

    update(_time: number, delta: number) {
        if (!this.moveKeys) return;

        this.hud.update(delta);

        // Update terrain chunks based on camera position
        const currentRD = this.registry.get('renderDistance') || 16;
        // The camera's midPoint perfectly represents the visual center regardless of zoom
        this.tileRenderer.updateChunks(this.cameras.main.midPoint.x, this.cameras.main.midPoint.y, currentRD);

        // Movement with cooldown (grid-based, one tile at a time)
        this.moveCooldown -= delta;
        if (this.moveCooldown <= 0) {
            let direction: string | null = null;

            if (this.moveKeys.north_w.isDown || this.moveKeys.north_up.isDown) direction = 'north';
            else if (this.moveKeys.south_s.isDown || this.moveKeys.south_down.isDown) direction = 'south';
            else if (this.moveKeys.east_d.isDown || this.moveKeys.east_right.isDown) direction = 'east';
            else if (this.moveKeys.west_a.isDown || this.moveKeys.west_left.isDown) direction = 'west';

            if (direction) {
                this.moveCooldown = this.MOVE_DELAY;
                TauriBridge.movePlayer(direction).catch((err) => {
                    console.error(err);
                    this.hud.showMessage(`Err: ${err}`, 5000);
                });
            }
        }

        // Interaction
        if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
            TauriBridge.interact().then((result) => {
                this.hud.showMessage(result.message);
            }).catch(console.error);
        }
    }
}
