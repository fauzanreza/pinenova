import * as Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Npc } from '../entities/Npc';
import { TileRenderer } from '../rendering/TileRenderer';
import { EntityChunkManager } from '../rendering/EntityChunkManager';
import { BuildingRenderer } from '../rendering/BuildingRenderer';
import { LivingAtmosphere } from '../rendering/LivingAtmosphere';
import { GameUI } from '../ui/GameUI';
import { getSelectedSkinGender } from '../ui/SkinMenuUI';
import { BlueprintDesignerUI } from '../ui/BlueprintDesignerUI';
import { SoundFX } from '../utils/SoundFX';
import { TauriBridge, WorldData, EntityData, StreamedChunk, GameTickPayload, ActionResult, SocialActionResult } from '../utils/TauriBridge';

/**
 * WorldScene — Main gameplay scene with Minecraft-style controls,
 * Stardew-style work animations, particle bursts, floating reward popups,
 * 3D rocky mountains, varied giant trees, walkable flora, and ambient butterflies.
 */
export class WorldScene extends Phaser.Scene {
    private player!: Player;
    private npcs: Map<string, Npc> = new Map();
    private entityChunks!: EntityChunkManager;
    private buildingRenderer!: BuildingRenderer;
    private atmosphere: LivingAtmosphere | null = null;
    private blueprintUI: BlueprintDesignerUI | null = null;
    private hitstopUntil: number = 0;
    private butterflies: Phaser.GameObjects.Image[] = [];
    private dayNightOverlay: Phaser.GameObjects.Rectangle | null = null;
    private currentWeather: string = 'sunny';
    private currentDay: number = 1;
    private weatherParticleTimer: number = 0;
    private tileRenderer!: TileRenderer;
    private ui!: GameUI;
    private tileSize: number = 32;
    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private nativeHeldDirs: Set<string> = new Set();
    private useKey!: Phaser.Input.Keyboard.Key;
    private moveCooldown: number = 0;
    private readonly MOVE_DELAY = 155;
    private currentMountedVehicle: import('../utils/TauriBridge').VehicleState | null = null;
    private unlistenTick: (() => void) | null = null;
    private lastWorldVersion: number = 0;
    private isSyncingWorld: boolean = false;
    private latestPlayerPos = { x: 0, y: 0, dir: 'south' };
    private latestNpcs: import('../utils/TauriBridge').NpcState[] = [];
    private lastStreamCX: number = Number.NaN;
    private lastStreamCY: number = Number.NaN;
    private pendingChunks: Set<string> = new Set();
    private handHoldGfx: Phaser.GameObjects.Graphics | null = null;

    constructor() {
        super({ key: 'WorldScene' });
    }

    create() {
        this.npcs.clear();
        this.butterflies = [];
        this.lastWorldVersion = 0;
        this.isSyncingWorld = false;
        this.lastStreamCX = Number.NaN;
        this.lastStreamCY = Number.NaN;
        this.pendingChunks.clear();

        const worldData: WorldData | undefined = this.registry.get('worldData');
        const initialChunks: StreamedChunk[] | undefined = this.registry.get('initialChunks');
        const initialPlayer = this.registry.get('initialPlayer');

        const startX = initialPlayer?.x ?? 0;
        const startY = initialPlayer?.y ?? 0;
        this.latestPlayerPos = { x: startX, y: startY, dir: initialPlayer?.direction || 'south' };
        this.tileSize = worldData?.tile_size || 32;

        // Infinite 16x16 Chunk-Streamed Terrain, Entities & Baked Composite Custom Buildings!
        this.tileRenderer = new TileRenderer(this, this.tileSize);
        this.entityChunks = new EntityChunkManager(this, this.tileSize);
        this.buildingRenderer = new BuildingRenderer(this, this.tileSize);
        this.refreshCustomBuildings();

        // Mount unified Minecraft + Stardew HUD overlay (with Celebration, Wedding & Architect Blueprint hooks!)
        this.ui = new GameUI(
            (slotIdx) => {
                TauriBridge.selectHotbarSlot(slotIdx).catch(console.error);
            },
            (_msg) => {
                SoundFX.playAction('shop');
            },
            (res) => this.handleCelebrationEvent(res),
            () => this.openBlueprintDesigner()
        );
        this.handHoldGfx = this.add.graphics().setDepth(8400);
        // Sync player gender from selected skin to backend (for realistic biological conception rules!)
        TauriBridge.setPlayerGender(getSelectedSkinGender()).catch(() => {});

        // Load initial 5x5 chunks streamed during PreloadScene (instant frame 1, zero pop-in!)
        if (initialChunks && initialChunks.length > 0) {
            for (const chunk of initialChunks) {
                this.tileRenderer.loadChunk(chunk);
                this.entityChunks.loadChunk(chunk);
                this.ui.registerMinimapChunk(chunk);
            }
            this.lastStreamCX = Math.floor(startX / 16);
            this.lastStreamCY = Math.floor(startY / 16);
        }

        // Camera-locked biome & Stardew Day/Night overlays (works across infinite ±30M coordinates!)
        const tType = worldData?.terrain_type ? worldData.terrain_type.toLowerCase() : 'forest';
        if (tType === 'winter') {
            this.add.rectangle(0, 0, this.scale.width * 2, this.scale.height * 2, 0xccccff, 0.14)
                .setOrigin(0.5)
                .setScrollFactor(0)
                .setDepth(8900);
        } else if (tType === 'desert') {
            this.add.rectangle(0, 0, this.scale.width * 2, this.scale.height * 2, 0xffaa00, 0.11)
                .setOrigin(0.5)
                .setScrollFactor(0)
                .setDepth(8900);
        }
        this.dayNightOverlay = this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width * 2,
            this.scale.height * 2,
            0x142048,
            0
        ).setOrigin(0.5).setScrollFactor(0).setDepth(8950);

        // Create player at exact loaded/saved coordinates
        this.player = new Player(this, startX, startY, this.tileSize);

        // Ambient fluttering butterflies + Living World Dynamic Lighting, Fireflies, Clouds & Micro-Fauna!
        this.spawnAmbientButterflies(startX * this.tileSize, startY * this.tileSize);
        this.atmosphere = new LivingAtmosphere(this, this.tileSize, startX * this.tileSize, startY * this.tileSize);

        // Smooth pixel-crisp camera follow
        this.cameras.main.startFollow(this.player.getSprite(), true, 0.14, 0.14);
        this.cameras.main.roundPixels = true;

        const savedZoom = this.registry.get('cameraZoom') || 3.0;
        this.cameras.main.setZoom(savedZoom);

        // Disable browser right-click context menu
        this.input.mouse?.disableContextMenu();

        this.events.on(Phaser.Scenes.Events.RESUME, () => {
            this.moveCooldown = 0;
            this.hitstopUntil = 0;
            this.nativeHeldDirs.clear();
            this.ui?.closeModal();
            this.input.keyboard?.resetKeys();
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
        });

        // Reliable native window keydown/keyup fallback so WASD & Arrow keys NEVER freeze in WebKitGTK!
        const mapKeyToDir = (key: string): string | null => {
            const k = key.toLowerCase();
            if (k === 'w' || k === 'arrowup') return 'north';
            if (k === 's' || k === 'arrowdown') return 'south';
            if (k === 'd' || k === 'arrowright') return 'east';
            if (k === 'a' || k === 'arrowleft') return 'west';
            return null;
        };
        const onWinKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement | null)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            const d = mapKeyToDir(e.key);
            if (d) this.nativeHeldDirs.add(d);
        };
        const onWinKeyUp = (e: KeyboardEvent) => {
            const d = mapKeyToDir(e.key);
            if (d) this.nativeHeldDirs.delete(d);
        };
        const onWinBlur = () => this.nativeHeldDirs.clear();
        window.addEventListener('keydown', onWinKeyDown);
        window.addEventListener('keyup', onWinKeyUp);
        window.addEventListener('blur', onWinBlur);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            window.removeEventListener('keydown', onWinKeyDown);
            window.removeEventListener('keyup', onWinKeyUp);
            window.removeEventListener('blur', onWinBlur);
            this.atmosphere?.destroy();
            this.atmosphere = null;
        });

        // Minecraft-style mouse controls (ignore clicks that hit DOM HUD buttons/hotbar)
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            const domTarget = pointer.event?.target as HTMLElement | null;
            if (domTarget && domTarget.closest && domTarget.closest('#pinenova-hud')) {
                return;
            }
            if (this.ui.isMiniMenuOpen()) {
                this.ui.closeMiniNpcMenu();
                return;
            }
            if (this.ui.isBlockingModalOpen() || this.blueprintUI) return;
            if (pointer.rightButtonDown()) {
                this.handleRightClickAction();
            } else if (pointer.leftButtonDown()) {
                this.handleLeftClickAction();
            }
        });

        // Mouse wheel scrolls hotbar 1–9
        this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gos: any, _dx: number, deltaY: number) => {
            if (this.ui.isModalOpen() || this.blueprintUI) return;
            const cur = this.ui.getSelectedSlot();
            const next = deltaY > 0 ? (cur + 1) % 9 : (cur + 8) % 9;
            TauriBridge.selectHotbarSlot(next).catch(console.error);
        });

        // Keyboard controls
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
            this.useKey = this.input.keyboard.addKey(kc.SPACE);

            const numKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
            numKeys.forEach((keyName, idx) => {
                this.input.keyboard!.on(`keydown-${keyName}`, () => {
                    TauriBridge.selectHotbarSlot(idx).catch(console.error);
                });
            });

            // Event-driven F & P (100% reliable, never missed between frames!) for interact/talk/gift/enter house
            this.input.keyboard.on('keydown-F', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI) this.handleRightClickAction();
            });
            this.input.keyboard.on('keydown-P', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI) this.handleRightClickAction();
            });
            // H: Warm affectionate Hug with nearby Sahabat / Pacar / Pasangan / Anak
            this.input.keyboard.on('keydown-H', () => {
                if (!this.ui.isModalOpen()) this.handleAffectionAction('hug');
            });
            // K: Romantic Kiss with nearby Pacar / Pasangan
            this.input.keyboard.on('keydown-K', () => {
                if (!this.ui.isModalOpen()) this.handleAffectionAction('kiss');
            });
            // G: Toggle Hand-Holding / Walking Together with nearby Friend / Partner / Child!
            this.input.keyboard.on('keydown-G', () => {
                if (!this.ui.isModalOpen()) this.handleToggleFollowNearest();
            });
            // J: Interactive Date Spot Moment (Water / Campfire / Cafe) when walking hand-in-hand with Partner!
            this.input.keyboard.on('keydown-J', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI) this.handleDateSpotAction();
            });
            // U: Enter Infinite Underground Mine (Gua Tambang Bawah Tanah) when near mountain/rock or holding Pickaxe!
            this.input.keyboard.on('keydown-U', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI) this.enterUndergroundMine();
            });
            // V: Mount / Dismount (Park) Horse, Motorbike, or Car!
            this.input.keyboard.on('keydown-V', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI) this.handleToggleMountVehicle();
            });
            // R: Refuel Motorbike/Car with Fuel Can or feed Horse!
            this.input.keyboard.on('keydown-R', () => {
                if (!this.ui.isBlockingModalOpen() && !this.blueprintUI && this.currentMountedVehicle) {
                    this.handleRefuelVehicle();
                }
            });

            // B: Open Architect Blueprint Designer!
            this.input.keyboard.on('keydown-B', () => {
                if (this.blueprintUI) {
                    this.blueprintUI.destroy();
                } else if (!this.ui.isModalOpen()) {
                    this.openBlueprintDesigner();
                }
            });

            // E: Open/close unified Tas, Crafting, Sosial, Misi & Toko menu
            this.input.keyboard.on('keydown-E', () => {
                this.ui.toggleMenu();
            });

            // M: Open/close Full-Screen Interactive World Map (GTA / RTS Fog of War!)
            this.input.keyboard.on('keydown-M', () => {
                this.ui.toggleFullMap();
            });

            // ESC: Close modal first, else PauseMenu
            this.input.keyboard.on('keydown-ESC', () => {
                if (this.ui.isModalOpen()) {
                    this.ui.closeModal();
                } else {
                    this.scene.pause();
                    this.scene.launch('PauseMenuScene');
                }
            });
        }

        // Listen for authoritative 30Hz ticks from Rust
        TauriBridge.onGameTick((payload: GameTickPayload) => {
            if (!this.scene.isActive()) return;

            this.latestPlayerPos = {
                x: payload.player.x,
                y: payload.player.y,
                dir: payload.player.direction,
            };

            const wasMounted = !!this.currentMountedVehicle;
            this.currentMountedVehicle = payload.player.mounted_vehicle || null;
            const nowMounted = !!this.currentMountedVehicle;
            if (nowMounted && !wasMounted) {
                // Immediately trigger expanded 7x7 chunk prefetch for high-speed driving!
                this.lastStreamCX = Number.NaN;
            }
            this.player.syncMountedVehicle(this.currentMountedVehicle, payload.hour);
            this.ui.updateVehicleStatus(this.currentMountedVehicle);

            this.player.updateFromState(
                payload.player.x,
                payload.player.y,
                payload.player.direction,
                payload.hour
            );

            this.ui.updateStats(
                payload.player.health ?? 100,
                payload.player.max_health ?? 100,
                payload.player.hunger ?? 100,
                payload.player.max_hunger ?? 100
            );

            this.ui.updateTimeAndCoords(
                payload.time,
                payload.day,
                payload.period,
                payload.player.x,
                payload.player.y
            );

            this.currentWeather = payload.weather || 'sunny';
            this.currentDay = payload.day || 1;
            this.ui.updateGoldAndWeather(payload.player.gold ?? 120, this.currentWeather);
            this.ui.setCurrentHour(payload.hour);
            if (payload.game_mode) {
                this.ui.setGameMode(payload.game_mode);
            }
            this.updateDayNightLighting(payload.hour);

            if (payload.inventory !== undefined && payload.selected_slot !== undefined) {
                this.ui.updateInventory(payload.inventory, payload.selected_slot);
            }

            if (payload.npcs) {
                this.latestNpcs = payload.npcs;
                this.ui.updateNpcs(payload.npcs);
                this.ui.updateMinimap(payload.player.x, payload.player.y, payload.npcs);

                // Distance-culled NPC streaming (GTA/Minecraft style: only render NPCs within 26 tiles of player!)
                const px = payload.player.x;
                const py = payload.player.y;
                const visibleNpcIds = new Set<string>();

                for (const npcState of payload.npcs) {
                    // Hide NPC outdoors when they have walked home indoors for the night!
                    if (npcState.is_indoors) continue;
                    const dist = Math.abs(npcState.x - px) + Math.abs(npcState.y - py);
                    if (dist <= 26) {
                        visibleNpcIds.add(npcState.entity_id);
                        let npc = this.npcs.get(npcState.entity_id);
                        if (!npc) {
                            npc = new Npc(this, npcState, this.tileSize);
                            this.npcs.set(npcState.entity_id, npc);
                        } else {
                            npc.updateFromState(npcState);
                        }
                    }
                }

                // Unload out-of-range or defeated NPCs/Slimes
                for (const [id, npcObj] of this.npcs.entries()) {
                    if (!visibleNpcIds.has(id)) {
                        npcObj.destroy();
                        this.npcs.delete(id);
                    }
                }
            }

            if (payload.village_news && payload.village_news.length > 0) {
                this.ui.showMessage(payload.village_news.join('  '), 5500);
            }

            this.refreshContextActionHints();

            if (payload.world_version && payload.world_version !== this.lastWorldVersion && !this.isSyncingWorld) {
                if (this.lastWorldVersion === 0) {
                    this.lastWorldVersion = payload.world_version;
                } else {
                    this.syncWorldFromRust(payload.world_version);
                }
            }
        }).then((unlisten) => {
            this.unlistenTick = unlisten;
        }).catch(console.error);

        // Pause/Resume: hide DOM HUD & pause Rust simulation (stops hunger/clock drain while paused!)
        this.events.on(Phaser.Scenes.Events.PAUSE, () => {
            this.ui.setVisible(false);
            TauriBridge.setGameRunning(false).catch(console.error);
        });
        this.events.on(Phaser.Scenes.Events.RESUME, () => {
            this.ui.setVisible(true);
            this.ui.applyUiScale();
            TauriBridge.setGameRunning(true).catch(console.error);
            this.refreshCustomBuildings();
            this.ui.refreshCivicBadge();
        });

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            TauriBridge.setGameRunning(false).catch(console.error);
            if (this.unlistenTick) {
                this.unlistenTick();
                this.unlistenTick = null;
            }
            for (const npc of this.npcs.values()) {
                npc.destroy();
            }
            this.npcs.clear();
            this.tileRenderer?.clearAll();
            this.entityChunks?.clearAll();
            this.buildingRenderer?.clearAll();
            this.blueprintUI?.destroy();
            for (const bf of this.butterflies) {
                bf.destroy();
            }
            this.butterflies = [];
            this.ui.destroy();
        });
    }

    /** Spawns cute drifting Stardew-style butterflies around the meadow. */
    private spawnAmbientButterflies(centerX: number, centerY: number) {
        const tints = [0xffe066, 0x99e6ff, 0xffb3d9, 0xfff0b3];
        for (let i = 0; i < 6; i++) {
            const bx = centerX + Phaser.Math.Between(-240, 240);
            const by = centerY + Phaser.Math.Between(-180, 180);
            const bf = this.add.image(bx, by, 'butterfly');
            bf.setScale(0.7);
            bf.setTint(tints[i % tints.length]);
            bf.setDepth(8500);
            this.butterflies.push(bf);

            // Wing flutter
            this.tweens.add({
                targets: bf,
                scaleX: { from: 0.7, to: 0.25 },
                duration: 180 + i * 20,
                yoyo: true,
                repeat: -1,
            });

            // Gentle wandering flight loop
            const wander = () => {
                if (!bf.active) return;
                const nx = bf.x + Phaser.Math.Between(-90, 90);
                const ny = bf.y + Phaser.Math.Between(-70, 70);
                this.tweens.add({
                    targets: bf,
                    x: nx,
                    y: ny,
                    duration: Phaser.Math.Between(2400, 4200),
                    ease: 'Sine.easeInOut',
                    onComplete: wander,
                });
            };
            wander();
        }
    }

    /** Spawns crisp pixel particle bursts at `(tileX, tileY)` for juicy action feedback! */
    private spawnActionParticles(actionKind: string, tileX: number, tileY: number) {
        const cx = tileX * this.tileSize + this.tileSize / 2;
        const cy = tileY * this.tileSize + this.tileSize / 2;

        let colors: number[] = [0xfff5e6];
        let count = 8;

        switch (actionKind) {
            case 'chop':
                colors = [0x9c6236, 0xc8884e, 0x5da844, 0x8bd66e]; // wood chips + leaves
                count = 14;
                break;
            case 'mine':
                colors = [0x9a9ea8, 0xd4d8e0, 0xf2a65a, 0xffdf7a]; // stone chunks + sparks
                count = 14;
                break;
            case 'till':
            case 'plant':
                colors = [0xa87648, 0x7c5230, 0x8bd66e]; // dirt clods + sprouts
                count = 10;
                break;
            case 'harvest':
                colors = [0xf25c54, 0xffe066, 0xff9ec4, 0x8bd66e]; // berries / petals
                count = 10;
                break;
            case 'eat':
                colors = [0x86efac, 0xf25c54, 0xffe066];
                count = 10;
                break;
            case 'fish':
            case 'water':
                colors = [0x7dd3fc, 0x38bdf8, 0xe0f2fe]; // water splashes
                count = 14;
                break;
            case 'chest':
                colors = [0xffd859, 0xfde047, 0xffffff, 0xf59e0b]; // golden treasure burst!
                count = 18;
                break;
            case 'combat':
                colors = [0x4ade80, 0x86efac, 0xffffff, 0xfacc15]; // slime pop!
                count = 16;
                break;
            default:
                return;
        }

        for (let i = 0; i < count; i++) {
            const col = colors[i % colors.length];
            const size = Phaser.Math.Between(2, 4);
            const p = this.add.rectangle(cx, cy, size, size, col);
            p.setDepth(9200);

            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const dist = Phaser.Math.Between(10, 28);
            const tx = cx + Math.cos(angle) * dist;
            const ty = cy + Math.sin(angle) * dist - Phaser.Math.Between(4, 14);

            this.tweens.add({
                targets: p,
                x: tx,
                y: ty,
                alpha: 0,
                duration: Phaser.Math.Between(280, 500),
                ease: 'Cubic.easeOut',
                onComplete: () => p.destroy(),
            });
        }
    }

    /** Spawns a Stardew-style floating reward text ("+3 Kayu", "+2 Besi", etc.) rising from the tile. */
    private spawnFloatingPopup(text: string, tileX: number, tileY: number) {
        if (!text) return;
        const cx = tileX * this.tileSize + this.tileSize / 2;
        const cy = tileY * this.tileSize;

        const label = this.add.text(cx, cy, text, {
            fontSize: '8px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#fff6d6',
            stroke: '#2b180c',
            strokeThickness: 2,
        }).setOrigin(0.5, 1);
        label.setDepth(9600);

        this.tweens.add({
            targets: label,
            y: cy - 26,
            alpha: 0,
            duration: 950,
            ease: 'Quad.easeOut',
            onComplete: () => label.destroy(),
        });
    }

    private playResultJuice(res: ActionResult) {
        const equipped = this.ui.getEquippedItem();
        const itemId = res.item_used || equipped?.item_id || '';

        // Always swing the tool / animate action + retro Web Audio SFX!
        this.player.playWorkAnimation(itemId, res.action_kind || 'swing');
        SoundFX.playAction(res.success ? res.action_kind : 'swing');

        // Apply O(1) surgical world deltas immediately (<0.05ms, ZERO freeze / ZERO full-world reload!)
        if (res.removed_entity_id) {
            this.entityChunks.removeEntity(res.removed_entity_id);
        }
        if (res.added_entity) {
            this.entityChunks.addEntity(res.added_entity);
        }
        if (res.updated_entity) {
            this.entityChunks.updateEntity(res.updated_entity);
        }
        if (res.changed_tile) {
            const [tx, ty, tileId] = res.changed_tile;
            this.tileRenderer.updateSingleTile(tx, ty, tileId);
            this.ui.updateSingleMinimapTile(tx, ty, tileId);
        }

        if (res.success) {
            // Game Feel Micro-Juice: subtle camera shake on chop/mine/combat + brief 45ms hitstop on slime hit!
            if (res.action_kind === 'chop' || res.action_kind === 'mine') {
                this.cameras.main.shake(70, 0.0022);
            } else if (res.action_kind === 'combat') {
                this.cameras.main.shake(110, 0.004);
                this.hitstopUntil = performance.now() + 45;
            }
            this.spawnActionParticles(res.action_kind, res.target_x, res.target_y);
            if (res.popup_text) {
                this.spawnFloatingPopup(res.popup_text, res.target_x, res.target_y);
            }
            this.refreshContextActionHints();
        }
        if (res.message) {
            this.ui.showMessage(res.message, 2400);
        }
    }

    /** Left Click / Space: chop, mine, harvest, till, plant, or swing tool. */
    private handleLeftClickAction() {
        TauriBridge.useEquippedItem()
            .then((res) => this.playResultJuice(res))
            .catch(console.error);
    }

    /** Dynamic Stardew-style warm golden sunset, blue twilight night, and rosy dawn tint. */
    private updateDayNightLighting(hour: number) {
        if (!this.dayNightOverlay) return;
        const { color, alpha } = LivingAtmosphere.getSkyTint(hour, this.currentWeather, this.currentDay);
        this.dayNightOverlay.setFillStyle(color, alpha);
    }

    private getFacingTile(): { tx: number; ty: number } {
        const { x, y, dir } = this.latestPlayerPos;
        if (dir === 'north') return { tx: x, ty: y - 1 };
        if (dir === 'south') return { tx: x, ty: y + 1 };
        if (dir === 'east') return { tx: x + 1, ty: y };
        return { tx: x - 1, ty: y };
    }

    /** Finds a Stardew cottage, Koperasi shop, City building, or Clinic whose front door is directly in front of the player! */
    private findAdjacentHouseDoor(): EntityData | undefined {
        const { x, y } = this.latestPlayerPos;
        const { tx, ty } = this.getFacingTile();
        const nearby = this.entityChunks.getNearbyEntities(x, y);
        return nearby.find(
            (e) =>
                (e.definition_id.includes('structure.house.') ||
                    e.definition_id.includes('structure.shop.') ||
                    e.definition_id.includes('structure.clinic.')) &&
                ((e.x === tx && e.y === ty) || (e.x === x && e.y === y - 1))
        );
    }

    /** Computes live context-sensitive action suggestions for the bottom-right HUD box! */
    private refreshContextActionHints() {
        if (this.ui.isModalOpen()) {
            this.ui.updateActionHints([]);
            return;
        }

        const hints: Array<{ key: string; label: string }> = [];
        const { x, y } = this.latestPlayerPos;
        this.entityChunks.updateProximityLabels(x, y);
        const { tx, ty } = this.getFacingTile();
        const equipped = this.ui.getEquippedItem();
        const eqId = equipped?.item_id || '';
        const isGiftable =
            !!equipped &&
            (equipped.category === 'food' ||
                eqId === 'flower' ||
                eqId === 'diamond' ||
                eqId === 'aether_crystal' ||
                eqId === 'gold_ore' ||
                eqId === 'iron_ore' ||
                eqId === 'wood' ||
                eqId === 'stone');

        // 1. House door entry
        const house = this.findAdjacentHouseDoor();
        if (house) {
            hints.push({ key: 'Klik Kanan / F', label: `🏠 Masuk ke ${house.state || 'Rumah'}` });
        }

        // 2. Nearby NPC / Animal / Slime (matches Rust's generous 2-tile interaction radius!)
        const nearNpc = this.latestNpcs.find(
            (n) => (n.x === tx && n.y === ty) || (Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2)
        );
        if (nearNpc) {
            if (nearNpc.definition_id.includes('slime')) {
                hints.push({ key: 'Klik Kiri / Spasi', label: '⚔️ Serang Slime (Pakai Pedang)' });
            } else if (nearNpc.is_animal) {
                const sp = nearNpc.sprite_key || '';
                const favFeed = sp.includes('cow') || sp.includes('sheep')
                    ? 'wheat'
                    : sp.includes('chicken')
                    ? 'wheat_seed'
                    : sp.includes('horse')
                    ? 'apple'
                    : 'berry';
                if (eqId === favFeed && equipped) {
                    hints.push({ key: 'Klik Kanan / F / P', label: `💕 Beri ${equipped.name} (Jinakkan & Breeding ${nearNpc.name})` });
                } else if (nearNpc.produce_ready && !nearNpc.is_baby_animal) {
                    const pLbl = sp.includes('cow') ? '🥛 Perah Susu Sapi' : sp.includes('chicken') ? '🥚 Ambil Telur Ayam' : '🧶 Cukur Wol Domba';
                    hints.push({ key: 'Klik Kanan / F / P', label: pLbl });
                } else {
                    hints.push({ key: 'Klik Kanan / F / P', label: `♥ Elus / Cek Pakan ${nearNpc.name}` });
                }
                hints.push({ key: 'Klik Kiri / Spasi', label: `⚔️ Berburu ${nearNpc.name} (Daging & Kulit)` });
            } else {
                if (isGiftable && equipped) {
                    hints.push({ key: 'Klik Kanan / F / P', label: `✨ Menu ${nearNpc.name} (Ngobrol / 🎁 Beri ${equipped.name})` });
                } else {
                    hints.push({ key: 'Klik Kanan / F / P', label: `✨ Menu Interaksi ${nearNpc.name}` });
                }
                const hearts = Math.floor((nearNpc.relationship_points || 0) / 100);
                const isCreative = this.ui.isCreativeMode();
                const isFamily = nearNpc.relationship_status === 'Keluarga' || nearNpc.relationship_status === 'Anak';
                if (isCreative || nearNpc.following_player || hearts >= 2 || nearNpc.relationship_status === 'Pacar' || nearNpc.relationship_status === 'Pasangan' || isFamily) {
                    hints.push({
                        key: 'G',
                        label: nearNpc.following_player ? `👋 Lepas Gandengan ${nearNpc.name}` : `🤝 Gandeng Tangan ${nearNpc.name}`,
                    });
                }
                if (!isFamily && nearNpc.age_stage !== 'child' && (isCreative || nearNpc.relationship_status === 'Pacar' || nearNpc.relationship_status === 'Pasangan')) {
                    hints.push({ key: 'H / K', label: `🤗 Peluk / 💋 Cium ${nearNpc.name}` });
                } else if (hearts >= 5 || isFamily) {
                    hints.push({ key: 'H', label: `🤗 Peluk ${nearNpc.name}` });
                }
            }
        }

        // 3. Facing entity (O(1) spatial chunk lookup — never scans full world!)
        const nearbyEnts = this.entityChunks.getNearbyEntities(x, y);
        const targetEnt =
            nearbyEnts.find(
                (e) =>
                    (e.x === tx && e.y === ty) ||
                    (e.definition_id.includes('giant') && e.x + 1 === tx && e.y === ty)
            ) ||
            nearbyEnts.find(
                (e) =>
                    e.x === x &&
                    e.y === y &&
                    (e.definition_id.includes('flower') ||
                        e.definition_id.includes('mushroom') ||
                        e.definition_id.includes('fern') ||
                        e.definition_id.includes('crop'))
            );

        if (targetEnt) {
            const d = targetEnt.definition_id;
            if (d.includes('chest')) {
                hints.push({ key: 'Klik Kiri / Spasi', label: '🎁 Buka Peti Harta Karun!' });
            } else if (d.includes('tree') || d.includes('stump')) {
                hints.push({
                    key: eqId.includes('axe') ? 'Klik Kiri / Spasi' : 'Slot 1 (Kapak)',
                    label: '🪓 Tebang Pohon',
                });
            } else if (d.includes('rock') || d.includes('iron')) {
                hints.push({
                    key: eqId.includes('pickaxe') ? 'Klik Kiri / Spasi' : 'Slot 2 (Beliung)',
                    label: d.includes('iron') ? '⛏️ Tambang Biji Besi' : '⛏️ Tambang Batu',
                });
            } else if (d.includes('crop')) {
                if (eqId === 'watering_can') {
                    hints.push({ key: 'Klik Kiri / Spasi', label: '💧 Siram Tanaman' });
                } else if (targetEnt.state.includes('2')) {
                    hints.push({ key: 'Klik Kiri / Spasi', label: '🌾 Panen Tanaman Matang!' });
                } else {
                    hints.push({ key: 'Slot 6 (Penyiram)', label: '💧 Siram agar cepat matang' });
                }
            } else if (d.includes('bush') || d.includes('flower') || d.includes('fern') || d.includes('mushroom')) {
                hints.push({ key: 'Klik Kiri / Spasi', label: '🌿 Panen / Petik' });
            } else if (d.includes('campfire')) {
                hints.push({ key: '🛏️ Tidur', label: '🔥 Hangatkan diri / Tidur sampai pagi' });
            }
        }

        // 4. Facing terrain (O(1) infinite chunk lookup: Water -> Fish, Mountain -> Mine/Cave, Grass + Hoe -> Till, Dirt + Seed -> Plant)
        const tile = this.tileRenderer.getTileAt(tx, ty);
        if (tile === 1 || tile === 5) {
            hints.push({
                key: eqId === 'fishing_rod' ? 'Klik Kiri / Spasi' : 'Slot 5 (Pancingan)',
                label: '🎣 Memancing Ikan',
            });
        } else if (tile === 3) {
            hints.push({
                key: eqId.includes('pickaxe') ? 'Klik Kiri / Spasi' : 'Slot 2 (Beliung)',
                label: '⛰️ Tambang Tebing Gunung',
            });
            hints.push({
                key: 'U',
                label: '🕳️ Masuk Gua Tambang Bawah Tanah',
            });
        } else if (tile === 0 && eqId === 'wood_hoe' && !targetEnt) {
            hints.push({ key: 'Klik Kiri / Spasi', label: '🌾 Cangkul jadi Tanah Kebun' });
        } else if (tile === 4 && (eqId === 'wheat_seed' || eqId === 'strawberry_seed') && !targetEnt) {
            hints.push({ key: 'Klik Kiri / Spasi', label: `🌱 Tanam ${equipped?.name}` });
        } else if (eqId.includes('pickaxe')) {
            hints.push({
                key: 'U',
                label: '🕳️ Gali Masuk Gua Tambang Bawah Tanah',
            });
        }

        // 5. Holding food (when not gifting to an NPC)
        if (equipped && equipped.category === 'food' && !nearNpc) {
            hints.push({ key: 'Klik Kanan / F', label: `🍴 Makan ${equipped.name}` });
        }

        // 6. Interactive Date Spot Hint when walking hand-in-hand with Pacar/Pasangan!
        const dateSpot = this.detectNearbyDateSpot();
        if (dateSpot) {
            const spotLabel =
                dateSpot.kind === 'water'
                    ? `🌊 Piknik Tepi Air bersama ${dateSpot.partnerName}`
                    : dateSpot.kind === 'campfire'
                    ? `🔥 Menatap Bintang di Api Unggun (${dateSpot.partnerName})`
                    : `☕ Ngopi & Santai Berdua (${dateSpot.partnerName})`;
            hints.unshift({ key: 'J', label: spotLabel });
        }

        // 6.5. Mounted Vehicle / Nearby Steed or Parked Vehicle hints!
        if (this.currentMountedVehicle) {
            const pct = Math.round((this.currentMountedVehicle.energy / Math.max(1, this.currentMountedVehicle.max_energy)) * 100);
            hints.unshift({
                key: pct <= 35 ? 'R / V' : 'V',
                label: pct <= 35
                    ? `⛽ Isi ${this.currentMountedVehicle.name} (${pct}%) [R] • Parkir [V]`
                    : `🅿️ Turun & Parkir ${this.currentMountedVehicle.name}`,
            });
        } else {
            const nearHorse = this.latestNpcs.find((n) => n.is_animal && (n.sprite_key || '').includes('horse') && Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2);
            const nearParked = nearbyEnts.find((e) => e.definition_id.startsWith('prop.vehicle_') && Math.abs(e.x - x) <= 2 && Math.abs(e.y - y) <= 2);
            if (nearParked) {
                const vLbl = nearParked.definition_id.includes('car') ? '🚗 Naik Mobil Touring' : nearParked.definition_id.includes('motorbike') ? '🛵 Naik Motor Klasik' : '🐎 Tunggangi Kuda';
                hints.unshift({ key: 'V', label: vLbl });
            } else if (nearHorse) {
                hints.unshift({ key: 'V', label: `🐎 Tunggangi ${nearHorse.name}` });
            } else if (eqId === 'car_key' || eqId === 'motorbike_key' || eqId === 'horse_saddle') {
                hints.unshift({ key: 'V', label: `🔑 Kendarai ${equipped?.name}` });
            }
        }

        this.ui.updateActionHints(hints.slice(0, 3));
    }

    private detectNearbyDateSpot(): { kind: 'water' | 'campfire' | 'cafe'; partnerName: string } | null {
        const partner = this.latestNpcs.find(
            (n) => !n.is_animal && n.following_player && (n.relationship_status === 'Pacar' || n.relationship_status === 'Pasangan')
        );
        if (!partner) return null;
        const { x, y } = this.latestPlayerPos;
        const nearbyEnts = this.entityChunks.getNearbyEntities(x, y);
        if (nearbyEnts.some((e) => e.definition_id.includes('campfire') && Math.abs(e.x - x) <= 3 && Math.abs(e.y - y) <= 3)) {
            return { kind: 'campfire', partnerName: partner.name };
        }
        if (nearbyEnts.some((e) => (e.definition_id.includes('cafe') || e.definition_id.includes('fountain') || e.definition_id.includes('bench')) && Math.abs(e.x - x) <= 4 && Math.abs(e.y - y) <= 4)) {
            return { kind: 'cafe', partnerName: partner.name };
        }
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const t = this.tileRenderer.getTileAt(x + dx, y + dy);
                if (t === 1 || t === 5) return { kind: 'water', partnerName: partner.name };
            }
        }
        return null;
    }

    private async handleDateSpotAction() {
        const spot = this.detectNearbyDateSpot();
        if (!spot) {
            this.ui.showMessage('Gandeng tangan Pacar/Pasangan ([G]) di dekat Danau, Api Unggun, atau Kafe/Taman untuk kencan [J]! 💕', 3200);
            return;
        }
        try {
            const res = await TauriBridge.triggerDateSpot(spot.kind);
            if (res.success) SoundFX.playAction('dating');
            this.ui.showMessage(res.message, 4600);
        } catch (err) {
            console.error(err);
        }
    }

    /** Enters the O(1) Infinite-Depth Underground Mine (`MineScene`) when near a mountain/rock or holding a Pickaxe! */
    private enterUndergroundMine() {
        const { x, y } = this.latestPlayerPos;
        const eqId = this.ui.getEquippedItem()?.item_id || '';
        let nearRockOrMountain = eqId.includes('pickaxe');
        if (!nearRockOrMountain) {
            for (let dy = -2; dy <= 2 && !nearRockOrMountain; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    if (this.tileRenderer.getTileAt(x + dx, y + dy) === 3) {
                        nearRockOrMountain = true;
                        break;
                    }
                }
            }
        }
        if (!nearRockOrMountain) {
            const ents = this.entityChunks.getNearbyEntities(x, y);
            nearRockOrMountain = ents.some(
                (e) => (e.definition_id.includes('rock') || e.definition_id.includes('iron')) && Math.abs(e.x - x) <= 2 && Math.abs(e.y - y) <= 2
            );
        }
        if (!nearRockOrMountain) {
            this.ui.showMessage('⛏️ Dekati Gunung / Batu atau pegang Beliung (Slot 2) lalu tekan [U] untuk masuk ke Gua Tambang!', 3400);
            return;
        }
        this.ui.closeModal();
        SoundFX.playAction('mine');
        this.cameras.main.fadeOut(180, 0, 0, 0);
        this.time.delayedCall(190, () => {
            this.scene.pause();
            this.scene.launch('MineScene', { depth: 1 });
            this.cameras.main.resetFX();
        });
    }

    private async handleToggleMountVehicle() {
        try {
            const eqId = this.ui.getEquippedItem()?.item_id || '';
            const pref = eqId === 'car_key' ? 'car' : eqId === 'motorbike_key' ? 'motorbike' : eqId === 'horse_saddle' ? 'horse' : undefined;
            const res = await TauriBridge.toggleMountVehicle(pref);
            if (res.success) {
                SoundFX.playAction('place');
                this.currentMountedVehicle = res.mounted_vehicle || null;
                this.player.syncMountedVehicle(this.currentMountedVehicle, this.ui.getCurrentHour());
                this.ui.updateVehicleStatus(this.currentMountedVehicle);
                this.lastStreamCX = Number.NaN;
                this.syncWorldFromRust(this.lastWorldVersion);
            }
            this.ui.showMessage(res.message, 3400);
        } catch (err) {
            console.error(err);
        }
    }

    private async handleRefuelVehicle() {
        try {
            const res = await TauriBridge.refuelMountedVehicle();
            if (res.success) {
                SoundFX.playAction('gift');
                this.currentMountedVehicle = res.mounted_vehicle || null;
                this.ui.updateVehicleStatus(this.currentMountedVehicle);
            }
            this.ui.showMessage(res.message, 3400);
        } catch (err) {
            console.error(err);
        }
    }

    /** Triggers in-world Hug ([H]) or Kiss ([K]) with affectionate lean-in animation & heart burst! */
    private async handleAffectionAction(kind: 'hug' | 'kiss') {
        const { x, y } = this.latestPlayerPos;
        const nearNpc = this.latestNpcs.find(
            (n) => !n.is_animal && Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2
        );
        if (!nearNpc) {
            this.ui.showMessage(
                kind === 'hug' ? 'Dekati warga/pasangan terlebih dahulu untuk memeluk! 🤗' : 'Dekati pacar/pasanganmu terlebih dahulu untuk mencium! 💋',
                2200
            );
            return;
        }

        try {
            const res = kind === 'hug'
                ? await TauriBridge.hugNpc(nearNpc.entity_id)
                : await TauriBridge.kissNpc(nearNpc.entity_id);

            this.ui.showMessage(res.message, 3400);
            if (res.success) {
                this.handleCelebrationEvent(res);
            }
        } catch (err) {
            console.error(err);
        }
    }

    /** Handles full-screen Dating Celebration, Wedding Ceremony Scene, & dedicated Sims-style Romance Mini-Scenes! */
    private handleCelebrationEvent(res: SocialActionResult) {
        if (!res.success) return;
        const partnerName = res.npc_name || 'Pasangan';
        const partnerSprite = res.npc_sprite || 'npc_maya';

        if (res.event_kind === 'marriage') {
            this.cameras.main.fadeOut(280, 255, 240, 245);
            this.time.delayedCall(300, () => {
                this.scene.pause();
                this.scene.launch('WeddingScene', { partnerName, partnerSprite });
                this.cameras.main.resetFX();
            });
        } else if (res.event_kind === 'dating') {
            this.ui.showDatingCelebration(partnerName);
        } else if (
            res.event_kind === 'hug' ||
            res.event_kind === 'kiss' ||
            res.event_kind === 'deep_kiss' ||
            res.event_kind === 'intimate_night' ||
            res.event_kind === 'intimate_date'
        ) {
            const kindMap: Record<string, string> = {
                hug: 'hug',
                kiss: 'kiss',
                deep_kiss: 'deep_kiss',
                intimate_night: 'woohoo',
                intimate_date: 'romantic_dinner',
            };
            this.cameras.main.fadeOut(200, 0, 0, 0);
            this.time.delayedCall(210, () => {
                this.scene.pause();
                this.scene.launch('RomanceScene', {
                    kind: kindMap[res.event_kind!] || 'hug',
                    partnerName,
                    partnerSprite,
                });
                this.cameras.main.resetFX();
            });
        }
    }

    /** Shortcut `[G]`: toggle Hand-Holding / Walking Together with the nearest villager! */
    private async handleToggleFollowNearest() {
        const { x, y } = this.latestPlayerPos;
        const nearNpc = this.latestNpcs.find(
            (n) => !n.is_animal && (n.following_player || (Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2))
        );
        if (!nearNpc) {
            this.ui.showMessage('Dekati teman/pasangan terlebih dahulu untuk bergandengan tangan! 🤝', 2200);
            return;
        }
        try {
            const res = await TauriBridge.toggleFollowPlayer(nearNpc.entity_id);
            if (res.success) SoundFX.playAction('gift');
            this.ui.showMessage(res.message, 3200);
        } catch (err) {
            console.error(err);
        }
    }

    private async refreshCustomBuildings() {
        try {
            const list = await TauriBridge.getPlacedBuildings();
            this.buildingRenderer?.syncBuildings(list);
        } catch {
            // ignore in standalone mode
        }
    }

    private openBlueprintDesigner() {
        if (this.blueprintUI) return;
        this.ui.closeModal();
        const { x, y } = this.latestPlayerPos;
        this.blueprintUI = new BlueprintDesignerUI(
            x,
            y,
            (mode, res) => {
                if (res.building) {
                    if (mode === 'diy') {
                        this.ui.showMessage('🔨 Membangun sendiri... (3-5 detik)', 3600);
                        this.buildingRenderer.playDiyBuildAnimation(res.building, () => {
                            this.ui.showMessage(res.message, 4400);
                            this.ui.refreshCivicBadge();
                        });
                    } else {
                        SoundFX.playAction('place');
                        this.buildingRenderer.renderSingle(res.building, true);
                        this.ui.showMessage(res.message, 4600);
                        this.ui.refreshCivicBadge();
                    }
                }
            },
            () => {
                this.blueprintUI = null;
            }
        );
    }

    /** Right Click / F / P: enter custom/village house door / open Mini Hover Menu / pet animal / eat food. */
    private handleRightClickAction() {
        // 0. Check if facing a custom player-built Blueprint building door -> enter TARDIS 2x InteriorScene!
        const { x: px0, y: py0 } = this.latestPlayerPos;
        const { tx: tx0, ty: ty0 } = this.getFacingTile();
        const customBldg = this.buildingRenderer?.findAdjacentBuildingDoor(px0, py0, tx0, ty0);
        if (customBldg) {
            const indoorNpcs = this.latestNpcs.filter(
                (n) =>
                    !n.is_animal &&
                    (n.home_name === customBldg.name || n.spouse_id === 'player') &&
                    (n.is_indoors || (Math.abs(n.x - customBldg.x) <= 6 && Math.abs(n.y - customBldg.y) <= 6))
            );
            SoundFX.playAction('place');
            this.cameras.main.fadeOut(180, 0, 0, 0);
            this.time.delayedCall(190, () => {
                this.scene.pause();
                this.scene.launch('InteriorScene', { building: customBldg, indoorNpcs });
                this.cameras.main.resetFX();
            });
            return;
        }

        // 1. Check if facing a Stardew cottage/shop/city/clinic front door!
        const house = this.findAdjacentHouseDoor();
        if (house) {
            const hName = house.state || 'Rumah Warga';
            // Clinic door opens Medical Clinic Services directly (Berobat, Cek Kehamilan, Persalinan)!
            if (house.definition_id.includes('structure.clinic.')) {
                const cam = this.cameras.main;
                const sx = (house.x * this.tileSize - cam.worldView.x) * cam.zoom;
                const sy = (house.y * this.tileSize - cam.worldView.y) * cam.zoom;
                this.ui.openClinicMenu(hName, sx, sy);
                return;
            }
            const isPlayerHome = hName.includes('(Rumahmu)');
            const indoorNpcs = this.latestNpcs.filter((n) => {
                if (n.is_animal || n.following_player || n.age_stage === 'baby') return false;
                if (isPlayerHome && n.spouse_id === 'player') {
                    return n.is_indoors;
                }
                if (hName.includes('Koperasi') && (n.job || '').toLowerCase().includes('koperasi')) {
                    return true;
                }
                return n.home_name === hName && n.is_indoors;
            });
            const babies = isPlayerHome
                ? this.latestNpcs.filter((n) => !n.is_animal && n.age_stage === 'baby')
                : [];
            SoundFX.playAction('place');
            this.cameras.main.fadeOut(180, 0, 0, 0);
            this.time.delayedCall(190, () => {
                this.scene.pause();
                this.scene.launch('InteriorScene', { houseName: hName, indoorNpcs, babies });
                this.cameras.main.resetFX();
            });
            return;
        }

        // 2. Check if standing near an outdoor Villager -> open sleek Mini Hover Interaction Menu!
        const { x, y } = this.latestPlayerPos;
        const nearVillager = this.latestNpcs.find(
            (n) => !n.is_animal && !n.is_indoors && !n.definition_id.includes('slime') && Math.abs(n.x - x) <= 2 && Math.abs(n.y - y) <= 2
        );
        if (nearVillager) {
            const cam = this.cameras.main;
            const npcObj = this.npcs.get(nearVillager.entity_id);
            const wx = npcObj ? npcObj.getWorldPosition().x : nearVillager.x * this.tileSize;
            const wy = npcObj ? npcObj.getWorldPosition().y : nearVillager.y * this.tileSize;
            const screenX = (wx - cam.worldView.x) * cam.zoom;
            const screenY = (wy - cam.worldView.y) * cam.zoom;

            const doDirectInteract = () => {
                TauriBridge.interact().then((result) => {
                    if (result.success && (result.action === 'talk' || result.action === 'gift') && this.npcs.has(result.entity_id)) {
                        this.npcs.get(result.entity_id)!.showSpeechBubble(result.message, 4400);
                        if (result.action === 'gift') {
                            SoundFX.playAction('gift');
                            this.ui.showMessage(`🎁 ${result.message}`, 3200);
                        }
                    }
                }).catch(console.error);
            };

            // Ask the NPC to pause, face the player & wait attentively while picking a topic (15s timeout)
            TauriBridge.engageNpc(nearVillager.entity_id, 15.0).catch(() => {});
            this.ui.openMiniNpcMenu(nearVillager, screenX, screenY, this.ui.getEquippedItem(), {
                onTalk: doDirectInteract,
                onGift: doDirectInteract,
                onHug: () => this.handleAffectionAction('hug'),
                onKiss: () => this.handleAffectionAction('kiss'),
                onToggleFollow: async () => {
                    const res = await TauriBridge.toggleFollowPlayer(nearVillager.entity_id);
                    if (res.success) SoundFX.playAction('gift');
                    this.ui.showMessage(res.message, 3200);
                },
                onDate: async () => {
                    const res = await TauriBridge.proposeDating(nearVillager.entity_id);
                    this.ui.showMessage(res.message, 3800);
                    this.handleCelebrationEvent(res);
                },
                onMarry: async () => {
                    const res = await TauriBridge.proposeMarriage(nearVillager.entity_id);
                    this.ui.showMessage(res.message, 4200);
                    this.handleCelebrationEvent(res);
                },
                onOpenShop: () => this.ui.openShopMenu(),
                onIntimate: async (kind) => {
                    const res = await TauriBridge.intimateWithSpouse(nearVillager.entity_id, kind);
                    this.ui.showMessage(res.message, 4000);
                    this.handleCelebrationEvent(res);
                },
            });
            return;
        }

        TauriBridge.interact().then((result) => {
            if (result.success && (result.action === 'talk' || result.action === 'gift') && this.npcs.has(result.entity_id)) {
                this.npcs.get(result.entity_id)!.showSpeechBubble(result.message, 4400);
                if (result.action === 'gift') {
                    SoundFX.playAction('gift');
                    this.ui.showMessage(`🎁 ${result.message}`, 3200);
                }
                return;
            }

            const equipped = this.ui.getEquippedItem();
            if (equipped && (equipped.category === 'food' || equipped.category === 'seed' || equipped.category === 'placeable' || equipped.item_id === 'wood_hoe')) {
                TauriBridge.useEquippedItem()
                    .then((res) => this.playResultJuice(res))
                    .catch(console.error);
                return;
            }

            if (result.success && result.message) {
                this.ui.showMessage(result.message, 2400);
            }
        }).catch(console.error);
    }

    /** Streams missing 16x16 infinite chunks from Rust on-demand & unloads distant chunks! */
    private streamInfiniteChunks(camX: number, camY: number) {
        const chunkPx = 16 * this.tileSize;
        const centerCX = Math.floor(camX / chunkPx);
        const centerCY = Math.floor(camY / chunkPx);

        if (centerCX === this.lastStreamCX && centerCY === this.lastStreamCY) {
            return;
        }
        this.lastStreamCX = centerCX;
        this.lastStreamCY = centerCY;

        // Dynamic Chunk Streaming Prefetch: widens from 5x5 (radius 2) to 7x7 (radius 3) when driving/riding at high speed!
        const isFastMount = !!this.currentMountedVehicle;
        const loadRadius = isFastMount ? 3 : 2;
        const keepRadius = isFastMount ? 4 : 3;
        this.tileRenderer.unloadOutside(centerCX, centerCY, keepRadius);
        this.entityChunks.unloadOutside(centerCX, centerCY, keepRadius);

        const missing: Array<[number, number]> = [];
        for (let dy = -loadRadius; dy <= loadRadius; dy++) {
            for (let dx = -loadRadius; dx <= loadRadius; dx++) {
                const cx = centerCX + dx;
                const cy = centerCY + dy;
                const key = `${cx},${cy}`;
                if (!this.tileRenderer.hasChunk(cx, cy) && !this.pendingChunks.has(key)) {
                    this.pendingChunks.add(key);
                    missing.push([cx, cy]);
                }
            }
        }

        if (missing.length === 0) return;

        TauriBridge.getChunksBatch(missing)
            .then((chunks) => {
                if (!this.scene.isActive()) return;
                for (const chunk of chunks) {
                    const key = `${chunk.cx},${chunk.cy}`;
                    this.pendingChunks.delete(key);
                    // Only mount if still within keepRadius
                    if (
                        Math.abs(chunk.cx - this.lastStreamCX) <= keepRadius &&
                        Math.abs(chunk.cy - this.lastStreamCY) <= keepRadius
                    ) {
                        this.tileRenderer.loadChunk(chunk);
                        this.entityChunks.loadChunk(chunk);
                        this.ui.registerMinimapChunk(chunk);
                    }
                }
            })
            .catch((err) => {
                for (const [cx, cy] of missing) this.pendingChunks.delete(`${cx},${cy}`);
                console.error('Failed to stream infinite chunks:', err);
            });
    }

    /** Refreshes only the currently active local chunks (e.g. after sleeping overnight to grow crops). */
    private async syncWorldFromRust(newVersion: number) {
        this.isSyncingWorld = true;
        try {
            const activeCoords = this.tileRenderer.getLoadedChunkCoords();
            if (activeCoords.length > 0) {
                const refreshed = await TauriBridge.getChunksBatch(activeCoords);
                for (const chunk of refreshed) {
                    this.tileRenderer.loadChunk(chunk);
                    this.entityChunks.loadChunk(chunk);
                    this.ui.registerMinimapChunk(chunk);
                }
            }
            this.lastWorldVersion = newVersion;
        } catch (err) {
            console.error('Failed to sync active chunks:', err);
        } finally {
            this.isSyncingWorld = false;
        }
    }

    update(_time: number, delta: number) {
        if (!this.moveKeys) return;

        const camX = this.cameras.main.midPoint.x;
        const camY = this.cameras.main.midPoint.y;
        this.streamInfiniteChunks(camX, camY);

        if (this.atmosphere && this.player) {
            const curHour = this.ui.getCurrentHour();
            this.player.updateMovement(delta, curHour);
            const pSp = this.player.getSprite();
            this.player.updateHD2D(curHour, this.currentWeather);
            // Update pooled HD-2D cast & contact shadows for visible NPCs & animals (O(1) viewport culled)
            const px = pSp.x;
            const py = pSp.y;
            for (const nObj of this.npcs.values()) {
                const ns = nObj.getSprite();
                if (Math.abs(ns.x - px) <= 440 && Math.abs(ns.y - py) <= 320) {
                    nObj.updateHD2D(curHour, this.currentWeather);
                }
            }
            this.atmosphere.update(
                delta,
                curHour,
                this.currentDay,
                this.currentWeather,
                pSp.x,
                pSp.y,
                this.latestPlayerPos.x,
                this.latestPlayerPos.y,
                this.entityChunks.getNearbyEntities(this.latestPlayerPos.x, this.latestPlayerPos.y),
                (gx, gy) => this.tileRenderer.getTileAt(gx, gy)
            );
        }

        // True Side-by-Side Hand-Holding: companion walks snugly beside the player so their hands physically touch (NO rope!)
        if (this.handHoldGfx && this.player) {
            this.handHoldGfx.clear();
            const pSprite = this.player.getSprite();
            const pMoving = this.moveCooldown > 0;
            let holdIdx = 0;
            for (const nState of this.latestNpcs) {
                if (!nState.following_player || nState.is_animal) continue;
                const nObj = this.npcs.get(nState.entity_id);
                if (!nObj) continue;
                nObj.syncHandHoldingPosition(pSprite.x, pSprite.y, this.latestPlayerPos.dir, holdIdx, pMoving);
                holdIdx++;
                const nPos = nObj.getWorldPosition();
                const dist = Math.hypot(pSprite.x - nPos.x, pSprite.y - nPos.y);
                if (dist <= 20) {
                    // Draw tiny pixel clasped hands right where their wrists touch!
                    const mx = (pSprite.x + nPos.x) * 0.5;
                    const my = (pSprite.y + nPos.y) * 0.5 - 13;
                    this.handHoldGfx.fillStyle(0x5c3317, 0.9);
                    this.handHoldGfx.fillCircle(mx, my, 2.6);
                    this.handHoldGfx.fillStyle(0xffd2b3, 1);
                    this.handHoldGfx.fillCircle(mx, my, 1.8);
                }
            }
        }

        // Live Weather Particles (Stardew Valley Rain / Storm / Sakura Breeze!)
        this.weatherParticleTimer -= delta;
        if (this.weatherParticleTimer <= 0 && (this.currentWeather === 'rain' || this.currentWeather === 'storm' || this.currentWeather === 'breeze')) {
            const cam = this.cameras.main;
            const isRain = this.currentWeather === 'rain' || this.currentWeather === 'storm';
            this.weatherParticleTimer = this.currentWeather === 'storm' ? 35 : isRain ? 65 : 180;
            const spawnCount = this.currentWeather === 'storm' ? 4 : isRain ? 2 : 1;

            for (let i = 0; i < spawnCount; i++) {
                const rx = cam.midPoint.x + Phaser.Math.Between(-180, 180);
                const ry = cam.midPoint.y - 120 + Phaser.Math.Between(-30, 40);
                if (isRain) {
                    const drop = this.add.rectangle(rx, ry, 1.5, 9, 0xa8dcff, 0.65);
                    drop.setAngle(14);
                    drop.setDepth(9100);
                    this.tweens.add({
                        targets: drop,
                        x: rx - 42,
                        y: ry + 230,
                        alpha: 0,
                        duration: 480,
                        onComplete: () => drop.destroy(),
                    });
                } else {
                    // Drifting pink Sakura petal!
                    const petal = this.add.rectangle(rx, ry, 3, 2, 0xffb7d5, 0.85);
                    petal.setDepth(9100);
                    this.tweens.add({
                        targets: petal,
                        x: rx + Phaser.Math.Between(-50, 60),
                        y: ry + 200,
                        angle: Phaser.Math.Between(90, 270),
                        alpha: 0,
                        duration: 2400,
                        onComplete: () => petal.destroy(),
                    });
                }
            }
        }

        // Festival Lampion golden floating lanterns every 7th day evening!
        const isFestNight = this.ui.isFestivalDay() && this.ui.getCurrentHour() >= 17.0;
        if (isFestNight && Math.random() < 0.04) {
            const cam = this.cameras.main;
            const lx = cam.midPoint.x + Phaser.Math.Between(-160, 160);
            const ly = cam.midPoint.y + 110;
            const lantern = this.add.circle(lx, ly, 3.5, 0xfde047, 0.9).setDepth(9150);
            this.tweens.add({
                targets: lantern,
                x: lx + Phaser.Math.Between(-24, 24),
                y: ly - 220,
                alpha: 0,
                duration: 3800,
                ease: 'Sine.easeOut',
                onComplete: () => lantern.destroy(),
            });
        }

        if (this.ui.isBlockingModalOpen() || this.blueprintUI) return;
        if (performance.now() < this.hitstopUntil) return;

        this.moveCooldown = Math.max(0, this.moveCooldown - delta);
        if (this.moveCooldown <= 0) {
            let direction: string | null = null;

            if (this.moveKeys.north_w.isDown || this.moveKeys.north_up.isDown || this.nativeHeldDirs.has('north')) direction = 'north';
            else if (this.moveKeys.south_s.isDown || this.moveKeys.south_down.isDown || this.nativeHeldDirs.has('south')) direction = 'south';
            else if (this.moveKeys.east_d.isDown || this.moveKeys.east_right.isDown || this.nativeHeldDirs.has('east')) direction = 'east';
            else if (this.moveKeys.west_a.isDown || this.moveKeys.west_left.isDown || this.nativeHeldDirs.has('west')) direction = 'west';

            if (direction) {
                if (this.ui.isMiniMenuOpen()) {
                    this.ui.closeMiniNpcMenu();
                }
                const stepDelay = this.currentMountedVehicle?.effective_move_delay_ms
                    ? Math.max(42, Math.min(210, this.currentMountedVehicle.effective_move_delay_ms))
                    : this.MOVE_DELAY;
                this.moveCooldown = stepDelay;
                // Soft fading footprints on sand, tilled soil, winter snow, or wet grass during rain!
                const curTile = this.tileRenderer.getTileAt(this.latestPlayerPos.x, this.latestPlayerPos.y);
                const isWet = this.currentWeather === 'rain' || this.currentWeather === 'storm';
                const isWinter = LivingAtmosphere.getSeason(this.currentDay) === 'winter';
                if (curTile === 3 || curTile === 4 || isWet || isWinter) {
                    const pSp = this.player.getSprite();
                    const col = isWet ? 0xbae6fd : isWinter ? 0xcbd5e1 : 0x5c4028;
                    const fp = this.add.circle(pSp.x, pSp.y - 2, isWet ? 2.2 : 1.7, col, isWet ? 0.5 : 0.35).setDepth(50);
                    this.tweens.add({
                        targets: fp,
                        scale: isWet ? 2.4 : 1.0,
                        alpha: 0,
                        duration: isWet ? 550 : 2800,
                        onComplete: () => fp.destroy(),
                    });
                }
                TauriBridge.movePlayer(direction)
                    .then((updated) => {
                        if (updated.mounted_vehicle !== undefined) {
                            this.currentMountedVehicle = updated.mounted_vehicle || null;
                            this.player.syncMountedVehicle(this.currentMountedVehicle, this.ui.getCurrentHour());
                            this.ui.updateVehicleStatus(this.currentMountedVehicle);
                        }
                        this.player.updateFromState(updated.x, updated.y, updated.direction, this.ui.getCurrentHour());
                    })
                    .catch((err) => {
                        console.error(err);
                        this.ui.showMessage(`Err: ${err}`, 4000);
                    });
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.useKey)) {
            this.handleLeftClickAction();
        }
    }
}
