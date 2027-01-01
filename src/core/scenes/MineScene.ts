import * as Phaser from 'phaser';
import { LivingAtmosphere } from '../rendering/LivingAtmosphere';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { InventorySlot, MineFloorData, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import { MobileControls } from '../ui/MobileControls';
import { isMobileDevice } from '../utils/Platform';

interface BiomeVisuals {
    floorKey: string;
    wallKey: string;
    isLava: boolean;
    veilColor: number;
    veilAlpha: number;
    ambientColor: number;
    slimeTint: number;
}

const BIOME_VISUALS: Record<string, BiomeVisuals> = {
    mossy: {
        floorKey: 'mine_floor_mossy',
        wallKey: 'mine_wall_mossy',
        isLava: false,
        veilColor: 0x0b1020,
        veilAlpha: 0.38,
        ambientColor: 0x86efac,
        slimeTint: 0x86efac,
    },
    fungal: {
        floorKey: 'mine_floor_fungal',
        wallKey: 'mine_wall_fungal',
        isLava: false,
        veilColor: 0x071522,
        veilAlpha: 0.42,
        ambientColor: 0x5eead4,
        slimeTint: 0x2dd4bf,
    },
    frozen: {
        floorKey: 'mine_floor_frozen',
        wallKey: 'mine_wall_frozen',
        isLava: false,
        veilColor: 0x07122a,
        veilAlpha: 0.40,
        ambientColor: 0xbae6fd,
        slimeTint: 0x7dd3fc,
    },
    magma: {
        floorKey: 'mine_floor_magma',
        wallKey: 'mine_wall_magma',
        isLava: true,
        veilColor: 0x1a0808,
        veilAlpha: 0.42,
        ambientColor: 0xfdba74,
        slimeTint: 0xfb923c,
    },
    aether: {
        floorKey: 'mine_floor_aether',
        wallKey: 'mine_wall_aether',
        isLava: false,
        veilColor: 0x0c0720,
        veilAlpha: 0.45,
        ambientColor: 0xd8b4fe,
        slimeTint: 0xc084fc,
    },
};

interface ActiveCaveMonster {
    id: string;
    kind: string;
    name: string;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    damage: number;
    speed: number;
    baseTint: number;
    patrolAngle: number;
    patrolTimer: number;
    hitFlashMs: number;
    knockVx: number;
    knockVy: number;
    sprite: Phaser.GameObjects.Sprite;
    hpBg: Phaser.GameObjects.Rectangle;
    hpFill: Phaser.GameObjects.Rectangle;
}

interface ActiveBomb {
    gx: number;
    gy: number;
    timerMs: number;
    sprite: Phaser.GameObjects.Arc;
    halo: Phaser.GameObjects.Image;
}

/**
 * MineScene — Ultra-Fast 60 FPS GPU-Accelerated HD-2D Underground Cavern!
 * - Zero per-frame or per-step Graphics redraws (uses cached TileSprite + pooled GPU Images).
 * - Silky-smooth continuous 8-directional WASD movement with wall-sliding collision.
 * - 5 distinct pixel-art biomes (Mossy, Fungal, Frozen, Magma, Aether).
 * - Carvable inner cavern walls, multi-hit rock cracks, hold-to-mine, Bombs [B], Torches [T],
 *   Glowing Mushrooms [H], Geodes, Cave Crates, active Cave Monsters & 5-floor Mine Elevator!
 */
export class MineScene extends Phaser.Scene {
    private readonly TILE = 32;
    private readonly PLAYER_SPEED = 148; // smooth continuous px/sec!

    private depthLevel = 1;
    private maxUnlockedDepth = 1;
    private floor: MineFloorData | null = null;
    private biome: BiomeVisuals = BIOME_VISUALS.mossy;
    private grid: number[] = [];
    private nodeHp: Map<number, number> = new Map();
    private nodeMaxHp: Map<number, number> = new Map();
    private tileSprites: Map<number, Phaser.GameObjects.Image> = new Map();
    private crackSprites: Map<number, Phaser.GameObjects.Image> = new Map();
    private tileHalos: Map<number, Phaser.GameObjects.Image> = new Map();
    private roomW = 28;
    private roomH = 20;

    private playerX = 0;
    private playerY = 0;
    private facingDir: 'north' | 'south' | 'east' | 'west' = 'south';
    private walkAnimTime = 0;
    private skinKey = 'skin_farmer';
    private selectedSlot = 0;
    private equippedId = 'wood_pickaxe';
    private equippedCat = 'tool';
    private playerHp = 100;
    private playerMaxHp = 100;
    private playerInvulnMs = 0;
    private ladderGraceUntil = 0;

    private floorTileSprite: Phaser.GameObjects.TileSprite | null = null;
    private playerSprite!: Phaser.GameObjects.Sprite;
    private playerShadow!: Phaser.GameObjects.Ellipse;
    private playerLantern!: Phaser.GameObjects.Image;
    private darkVeil!: Phaser.GameObjects.Rectangle;
    private reticleBox!: Phaser.GameObjects.Rectangle;
    private ambientSpores: { img: Phaser.GameObjects.Arc; vx: number; vy: number; phase: number }[] = [];
    private monsters: ActiveCaveMonster[] = [];
    private bombs: ActiveBomb[] = [];

    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private nativeHeldDirs: Set<string> = new Set();
    private holdMineCooldown = 0;
    private isTransitioning = false;
    private hoverCell: { x: number; y: number } | null = null;

    private barEl: HTMLDivElement | null = null;
    private elevatorSelect: HTMLSelectElement | null = null;
    private hpBadgeEl: HTMLSpanElement | null = null;
    private toastEl: HTMLDivElement | null = null;
    private toastTimer: number | null = null;
    private unlistenTick: (() => void) | null = null;

    constructor() {
        super({ key: 'MineScene' });
    }

    init(data?: { depth?: number }) {
        this.depthLevel = Math.max(1, data?.depth || 1);
        this.isTransitioning = false;
        this.playerInvulnMs = 0;
        this.holdMineCooldown = 0;
        this.ladderGraceUntil = Date.now() + 700;
        this.nativeHeldDirs.clear();
        this.monsters = [];
        this.bombs = [];
        this.ambientSpores = [];
        this.tileSprites.clear();
        this.crackSprites.clear();
        this.tileHalos.clear();
    }

    async create() {
        this.cameras.main.setBackgroundColor('#090910');
        const sel = getSelectedSkinId();
        this.skinKey = this.textures.exists(sel) ? sel : 'player_sprite';
        LivingAtmosphere.ensureSoftHaloTexture(this);
        this.ensureCaveBatTexture();

        this.reticleBox = this.add
            .rectangle(0, 0, this.TILE - 2, this.TILE - 2)
            .setStrokeStyle(1.8, 0x86efac, 0.7)
            .setFillStyle(0x86efac, 0.12)
            .setVisible(false)
            .setDepth(170);

        this.playerShadow = this.add
            .ellipse(0, 0, 18, 8, 0x000000, 0.42)
            .setDepth(195);

        this.playerSprite = this.add
            .sprite(0, 0, this.skinKey, 0)
            .setOrigin(0.5, 0.88)
            .setDepth(200);

        // Single GPU dark veil (zero per-frame redraws!) + soft additive lantern
        this.darkVeil = this.add
            .rectangle(0, 0, 2600, 2000, 0x0b1020, 0.4)
            .setOrigin(0.5)
            .setDepth(780);

        this.playerLantern = this.add
            .image(0, 0, 'soft_light_halo')
            .setDisplaySize(290, 290)
            .setTint(0xffd28a)
            .setAlpha(0.46)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(820);

        this.cameras.main.setZoom(isMobileDevice() ? 1.5 : 2.0);
        this.cameras.main.roundPixels = true;
        this.cameras.main.startFollow(this.playerSprite, true, 0.18, 0.18);

        this.createMineHud();
        this.setupControls();
        MobileControls.setContext('mine', {
            onPrimaryAction: () => this.mineFacingOrSlash(),
            onSecondaryAction: () => this.digStaircaseDown(),
            onOpenBag: () => this.getWorldUI()?.toggleMenu(),
            onMineTorch: () => void this.placeCaveTorch(),
            onMineBomb: () => void this.dropMiningBomb(),
            onPause: () => {
                if (this.isUiModalOpen()) {
                    this.getWorldUI()?.closeModal();
                } else {
                    this.exitToSurface();
                }
            },
        });

        // Track live equipped tool + HP from backend ticks (lightweight scalar update only)
        this.unlistenTick = await TauriBridge.onGameTick((payload) => {
            if (!this.scene.isActive()) return;
            this.playerHp = payload.player.health;
            this.playerMaxHp = payload.player.max_health;
            this.selectedSlot = payload.selected_slot ?? 0;
            const slot: InventorySlot | null = payload.inventory?.[this.selectedSlot] ?? null;
            this.equippedId = slot?.item_id || '';
            this.equippedCat = slot?.category || '';
        });

        await this.loadDepth(this.depthLevel);
    }

    /** Generates a crisp 24x24 pixel-art cave bat texture once so bat monsters render on GPU with zero Graphics.clear! */
    private ensureCaveBatTexture() {
        if (this.textures.exists('mine_cave_bat')) return;
        const g = this.add.graphics();
        g.fillStyle(0x2e2340, 1);
        g.fillEllipse(12, 13, 10, 8);
        g.fillTriangle(8, 12, 1, 6, 4, 17);
        g.fillTriangle(16, 12, 23, 6, 20, 17);
        g.fillStyle(0x5b467a, 1);
        g.fillEllipse(12, 12, 6, 5);
        g.fillStyle(0xf87171, 1);
        g.fillRect(9, 11, 2, 2);
        g.fillRect(13, 11, 2, 2);
        g.generateTexture('mine_cave_bat', 24, 24);
        g.destroy();
    }

    private getWorldUI(): any {
        const ws = this.scene.get('WorldScene') as any;
        return ws?.ui || null;
    }

    private isUiModalOpen(): boolean {
        const ui = this.getWorldUI();
        return !!(ui && ui.isModalOpen && ui.isModalOpen());
    }

    private setupControls() {
        this.input.mouse?.disableContextMenu();

        this.input.on('wheel', (_ptr: Phaser.Input.Pointer, _gos: any, _dx: number, dy: number) => {
            if (this.isUiModalOpen()) return;
            const next = (this.selectedSlot + (dy > 0 ? 1 : -1) + 9) % 9;
            this.selectedSlot = next;
            TauriBridge.selectHotbarSlot(next).catch(() => {});
        });

        this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
            if (!this.floor || this.isUiModalOpen()) {
                this.reticleBox.setVisible(false);
                return;
            }
            const wp = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
            const ox = -(this.roomW * this.TILE) / 2;
            const oy = -(this.roomH * this.TILE) / 2;
            const gx = Math.floor((wp.x - ox) / this.TILE);
            const gy = Math.floor((wp.y - oy) / this.TILE);
            this.hoverCell = gx >= 0 && gx < this.roomW && gy >= 0 && gy < this.roomH ? { x: gx, y: gy } : null;
            this.updateReticleBox();
        });

        this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            if (this.isUiModalOpen()) return;
            const t = ptr.event?.target as HTMLElement | null;
            if (t && t.closest && (t.closest('#pinenova-hud') || t.closest('#pn-mine-bar') || t.closest('#pn-mobile-root'))) return;
            if (ptr.rightButtonDown()) {
                this.handleRightClickInMine();
            } else {
                const wp = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
                if (this.trySlashMonsterNear(wp.x, wp.y)) return;
                const pg = this.playerGrid();
                if (this.hoverCell && Math.hypot(this.hoverCell.x - pg.x, this.hoverCell.y - pg.y) <= 1.95) {
                    this.faceTowardCell(this.hoverCell.x, this.hoverCell.y);
                    void this.mineCell(this.hoverCell.x, this.hoverCell.y);
                } else {
                    this.mineFacingOrSlash();
                }
            }
        });

        const mapDir = (key: string): string | null => {
            const k = key.toLowerCase();
            if (k === 'w' || k === 'arrowup') return 'north';
            if (k === 's' || k === 'arrowdown') return 'south';
            if (k === 'd' || k === 'arrowright') return 'east';
            if (k === 'a' || k === 'arrowleft') return 'west';
            return null;
        };
        const onKD = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
            if (this.isUiModalOpen()) return;
            const d = mapDir(e.key);
            if (d) this.nativeHeldDirs.add(d);
            if (e.key >= '1' && e.key <= '9') {
                this.selectedSlot = parseInt(e.key, 10) - 1;
                TauriBridge.selectHotbarSlot(this.selectedSlot).catch(() => {});
            }
        };
        const onKU = (e: KeyboardEvent) => {
            const d = mapDir(e.key);
            if (d) this.nativeHeldDirs.delete(d);
        };
        const onBlur = () => this.nativeHeldDirs.clear();
        window.addEventListener('keydown', onKD);
        window.addEventListener('keyup', onKU);
        window.addEventListener('blur', onBlur);

        if (this.input.keyboard) {
            const kc = Phaser.Input.Keyboard.KeyCodes;
            this.moveKeys = {
                w: this.input.keyboard.addKey(kc.W),
                s: this.input.keyboard.addKey(kc.S),
                a: this.input.keyboard.addKey(kc.A),
                d: this.input.keyboard.addKey(kc.D),
                up: this.input.keyboard.addKey(kc.UP),
                down: this.input.keyboard.addKey(kc.DOWN),
                left: this.input.keyboard.addKey(kc.LEFT),
                right: this.input.keyboard.addKey(kc.RIGHT),
            };
            this.input.keyboard.on('keydown-E', () => {
                this.nativeHeldDirs.clear();
                this.getWorldUI()?.toggleMenu();
            });
            this.input.keyboard.on('keydown-SPACE', () => {
                if (!this.isUiModalOpen()) this.mineFacingOrSlash();
            });
            this.input.keyboard.on('keydown-F', () => {
                if (!this.isUiModalOpen()) this.tryUseLadderUnderOrFacing();
            });
            this.input.keyboard.on('keydown-T', () => {
                if (!this.isUiModalOpen()) void this.placeCaveTorch();
            });
            this.input.keyboard.on('keydown-B', () => {
                if (!this.isUiModalOpen()) void this.dropMiningBomb();
            });
            this.input.keyboard.on('keydown-H', () => {
                if (!this.isUiModalOpen()) void this.eatCaveMushroom();
            });
            this.input.keyboard.on('keydown-G', () => {
                if (!this.isUiModalOpen()) this.digStaircaseDown();
            });
            this.input.keyboard.on('keydown-ESC', () => {
                if (this.isUiModalOpen()) {
                    this.getWorldUI()?.closeModal();
                } else {
                    this.exitToSurface();
                }
            });
        }

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            window.removeEventListener('keydown', onKD);
            window.removeEventListener('keyup', onKU);
            window.removeEventListener('blur', onBlur);
            if (this.unlistenTick) {
                this.unlistenTick();
                this.unlistenTick = null;
            }
            if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
            this.clearFloorObjects();
            this.barEl?.remove();
            this.toastEl?.remove();
        });
    }

    private createMineHud() {
        this.barEl = document.createElement('div');
        this.barEl.id = 'pn-mine-bar';
        this.barEl.style.cssText = isMobileDevice()
            ? `
                position:fixed; top:42px; left:50%; transform:translateX(-50%); z-index:700;
                background:rgba(24,26,34,0.68); border:1.5px solid rgba(255,255,255,0.25);
                border-radius:7px; padding:3px 8px; font-family:"Pixelify Sans",monospace; color:#f8fafc;
                display:flex; align-items:center; gap:6px;
            `
            : `
                position:fixed; top:12px; left:50%; transform:translateX(-50%); z-index:740;
                background:linear-gradient(180deg,#251e34 0%,#130f1e 100%);
                border:2px solid #94a3b8; border-radius:9px; padding:6px 12px;
                font-family:"Pixelify Sans",monospace; color:#f8fafc;
                display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:center;
                box-shadow:0 8px 24px rgba(0,0,0,0.72);
            `;
        const mkBtn = (label: string, bg: string, title: string, fn: () => void) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.title = title;
            b.style.cssText = `background:${bg};border:1.5px solid #0f172a;color:#fff;font-family:"Pixelify Sans",monospace;font-size:11.5px;font-weight:700;padding:4px 8px;border-radius:5px;cursor:pointer;`;
            b.addEventListener('click', () => {
                b.blur();
                fn();
            });
            return b;
        };

        const info = document.createElement('span');
        info.id = 'pn-mine-info';
        info.style.cssText = 'font-size:12.5px;font-weight:700;color:#fde68a;';
        info.textContent = `⛏️ Lt.${this.depthLevel}`;
        this.barEl.appendChild(info);

        this.elevatorSelect = document.createElement('select');
        this.elevatorSelect.title = 'Lift Tambang (terbuka setiap kelipatan 5 lantai)';
        this.elevatorSelect.style.cssText = `
            background:#1e293b; color:#e2e8f0; border:1.5px solid #64748b; border-radius:5px;
            font-family:"Pixelify Sans",monospace; font-size:11.5px; padding:3px 6px; cursor:pointer;
        `;
        this.elevatorSelect.addEventListener('change', () => {
            const target = parseInt(this.elevatorSelect!.value, 10);
            this.elevatorSelect!.blur();
            if (!Number.isNaN(target) && target !== this.depthLevel) {
                this.jumpToDepth(target);
            }
        });
        this.barEl.appendChild(this.elevatorSelect);

        if (!isMobileDevice()) {
            this.barEl.appendChild(mkBtn('🕳️ Gali Turun [G/Klik Kanan]', '#0284c7', 'Gali lubang tangga turun ke lantai berikutnya di posisimu', () => this.digStaircaseDown()));
            this.barEl.appendChild(mkBtn('🔥 Obor [T]', '#c2410c', 'Pasang Obor untuk menerangi gua', () => this.placeCaveTorch()));
            this.barEl.appendChild(mkBtn('💣 Bom [B]', '#b91c1c', 'Jatuhkan Bom Tambang (ledakan 3×3)', () => this.dropMiningBomb()));
            this.barEl.appendChild(mkBtn('🪜 Permukaan [ESC]', '#475569', 'Kembali ke permukaan', () => this.exitToSurface()));
        } else {
            this.barEl.appendChild(mkBtn('🪜 Keluar', '#475569', 'Kembali ke permukaan', () => this.exitToSurface()));
        }
        document.body.appendChild(this.barEl);

        this.toastEl = document.createElement('div');
        this.toastEl.style.cssText = `
            position:fixed; bottom:94px; left:50%; transform:translateX(-50%); z-index:745;
            background:rgba(15,23,42,0.94); border:2px solid #38bdf8; border-radius:7px;
            padding:6px 14px; font-family:"Pixelify Sans",monospace; font-size:12.5px;
            color:#e0f2fe; pointer-events:none; display:none; max-width:90vw; text-align:center;
        `;
        document.body.appendChild(this.toastEl);
    }

    private updateHpBadge() {
        if (!this.hpBadgeEl) return;
        this.hpBadgeEl.textContent = `❤️ ${Math.round(this.playerHp)}/${Math.round(this.playerMaxHp)}`;
    }

    private updateElevatorOptions() {
        if (!this.elevatorSelect) return;
        this.elevatorSelect.innerHTML = '';
        const checkpoints: number[] = [1];
        for (let d = 5; d <= this.maxUnlockedDepth; d += 5) checkpoints.push(d);
        if (!checkpoints.includes(this.depthLevel)) {
            checkpoints.push(this.depthLevel);
            checkpoints.sort((a, b) => a - b);
        }
        for (const d of checkpoints) {
            const opt = document.createElement('option');
            opt.value = String(d);
            opt.textContent = d === this.depthLevel ? `🛗 Lift: Lt.${d}` : `🛗 Ke Lt.${d}`;
            if (d === this.depthLevel) opt.selected = true;
            this.elevatorSelect.appendChild(opt);
        }
    }

    private showToast(msg: string, ms = 3000) {
        if (!this.toastEl || !msg) return;
        this.toastEl.textContent = msg;
        this.toastEl.style.display = 'block';
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
            if (this.toastEl) this.toastEl.style.display = 'none';
        }, ms);
    }

    private clearFloorObjects() {
        this.floorTileSprite?.destroy();
        this.floorTileSprite = null;
        for (const s of this.tileSprites.values()) s.destroy();
        this.tileSprites.clear();
        for (const c of this.crackSprites.values()) c.destroy();
        this.crackSprites.clear();
        for (const h of this.tileHalos.values()) h.destroy();
        this.tileHalos.clear();
        for (const s of this.ambientSpores) s.img.destroy();
        this.ambientSpores = [];
        for (const m of this.monsters) {
            m.sprite.destroy();
            m.hpBg.destroy();
            m.hpFill.destroy();
        }
        this.monsters = [];
        for (const b of this.bombs) {
            b.sprite.destroy();
            b.halo.destroy();
        }
        this.bombs = [];
    }

    private cellToWorld(gx: number, gy: number): { x: number; y: number } {
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        return {
            x: ox + gx * this.TILE + this.TILE / 2,
            y: oy + gy * this.TILE + this.TILE / 2,
        };
    }

    private playerGrid(): { x: number; y: number } {
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        return {
            x: Math.floor((this.playerX - ox) / this.TILE),
            y: Math.floor((this.playerY - oy) / this.TILE),
        };
    }

    private isInnerWall(x: number, y: number): boolean {
        return x > 0 && x < this.roomW - 1 && y > 0 && y < this.roomH - 1;
    }

    private getTileMaxHp(t: number): number {
        switch (t) {
            case 1: return 3;
            case 2: return 2;
            case 3: return 2;
            case 4: return 3;
            case 5: return 4;
            case 6: return 5;
            case 7: return 6;
            case 13: return 3;
            default: return 1;
        }
    }

    private getPickaxePower(): number {
        switch (this.equippedId) {
            case 'diamond_pickaxe': return 6;
            case 'gold_pickaxe': return 4;
            case 'iron_pickaxe': return 3;
            case 'stone_pickaxe': return 2;
            default: return 1;
        }
    }

    private getWeaponDamage(): number {
        switch (this.equippedId) {
            case 'iron_sword': return 22;
            case 'stone_sword': return 15;
            case 'wood_sword': return 11;
            case 'diamond_pickaxe': return 18;
            case 'gold_pickaxe': return 14;
            case 'iron_pickaxe': return 11;
            default: return 8;
        }
    }

    /** Creates the single GPU Image sprite (+ optional additive light halo) for one cell (O(1)!). */
    private spawnTileSprite(x: number, y: number, t: number) {
        const idx = y * this.roomW + x;
        this.removeTileSprite(idx);
        if (t === 0) return;

        let texKey = '';
        let haloTint = 0;
        let haloSize = 0;
        let haloAlpha = 0.28;
        let depth = 30 + y;

        switch (t) {
            case 1:
                texKey = this.isInnerWall(x, y) ? this.biome.wallKey : 'mine_bedrock';
                break;
            case 2: texKey = 'mine_rock'; break;
            case 3: texKey = 'mine_ore_coal'; break;
            case 4: texKey = 'mine_ore_iron'; break;
            case 5:
                texKey = 'mine_ore_gold';
                haloTint = 0xfacc15;
                haloSize = 72;
                break;
            case 6:
                texKey = 'mine_ore_diamond';
                haloTint = 0x38bdf8;
                haloSize = 82;
                haloAlpha = 0.34;
                break;
            case 7:
                texKey = 'mine_ore_aether';
                haloTint = 0xc084fc;
                haloSize = 88;
                haloAlpha = 0.38;
                break;
            case 8:
                texKey = 'mine_ladder_up';
                depth = 15;
                haloTint = 0xfef08a;
                haloSize = 86;
                haloAlpha = 0.25;
                break;
            case 9:
                texKey = 'mine_ladder_down';
                depth = 15;
                break;
            case 10:
                texKey = 'mine_chest';
                haloTint = 0xfacc15;
                haloSize = 70;
                break;
            case 11: texKey = 'mine_crate'; break;
            case 12:
                texKey = 'mine_mushroom';
                haloTint = 0x2dd4bf;
                haloSize = 64;
                haloAlpha = 0.32;
                break;
            case 13:
                texKey = 'mine_geode';
                haloTint = 0xc084fc;
                haloSize = 64;
                break;
            case 14:
                texKey = this.biome.isLava ? 'mine_pool_lava' : 'mine_pool_water';
                depth = 14;
                if (this.biome.isLava) {
                    haloTint = 0xfb923c;
                    haloSize = 128;
                    haloAlpha = 0.36;
                }
                break;
            case 15:
                texKey = 'mine_torch';
                depth = 20 + y;
                haloTint = 0xffb85c;
                haloSize = 220;
                haloAlpha = 0.44;
                break;
        }
        if (!texKey) return;

        const wp = this.cellToWorld(x, y);
        const img = this.add.image(wp.x, wp.y, texKey).setDepth(depth);
        this.tileSprites.set(idx, img);

        if (haloSize > 0) {
            const halo = this.add
                .image(wp.x, wp.y, 'soft_light_halo')
                .setDisplaySize(haloSize, haloSize)
                .setTint(haloTint)
                .setAlpha(haloAlpha)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(815);
            this.tileHalos.set(idx, halo);
        }
    }

    private removeTileSprite(idx: number) {
        const s = this.tileSprites.get(idx);
        if (s) {
            s.destroy();
            this.tileSprites.delete(idx);
        }
        const c = this.crackSprites.get(idx);
        if (c) {
            c.destroy();
            this.crackSprites.delete(idx);
        }
        const h = this.tileHalos.get(idx);
        if (h) {
            h.destroy();
            this.tileHalos.delete(idx);
        }
    }

    private updateCrackOverlay(x: number, y: number, idx: number, hp: number, maxHp: number) {
        const existing = this.crackSprites.get(idx);
        if (hp >= maxHp) {
            if (existing) {
                existing.destroy();
                this.crackSprites.delete(idx);
            }
            return;
        }
        const ratio = 1 - hp / maxHp;
        const key = ratio >= 0.5 ? 'mine_crack_2' : 'mine_crack_1';
        if (existing) {
            existing.setTexture(key);
        } else {
            const wp = this.cellToWorld(x, y);
            const ck = this.add.image(wp.x, wp.y, key).setDepth(32 + y);
            this.crackSprites.set(idx, ck);
        }
    }

    private async loadDepth(depth: number) {
        this.isTransitioning = true;
        this.clearFloorObjects();
        this.nodeHp.clear();
        this.nodeMaxHp.clear();

        this.depthLevel = Math.max(1, depth);
        const data = await TauriBridge.getMineFloor(this.depthLevel);
        this.floor = data;
        this.biome = BIOME_VISUALS[data.biome_id] || BIOME_VISUALS.mossy;
        this.roomW = data.width;
        this.roomH = data.height;
        this.maxUnlockedDepth = Math.max(this.maxUnlockedDepth, data.max_unlocked_depth || this.depthLevel);
        this.grid = [...data.grid];
        this.ladderGraceUntil = Date.now() + 750;

        // 1 GPU Draw Call for the entire 28x20 cavern floor!
        this.floorTileSprite = this.add
            .tileSprite(0, 0, this.roomW * this.TILE, this.roomH * this.TILE, this.biome.floorKey)
            .setDepth(5);

        this.darkVeil.setFillStyle(this.biome.veilColor, this.biome.veilAlpha);

        // Spawn GPU sprites for walls, ores, chests, crates, mushrooms, geodes, pools & torches ONCE per floor
        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const idx = y * this.roomW + x;
                const t = this.grid[idx];
                if ((t === 1 && this.isInnerWall(x, y)) || (t >= 2 && t <= 7) || (t >= 10 && t <= 13)) {
                    const hp = this.getTileMaxHp(t);
                    this.nodeHp.set(idx, hp);
                    this.nodeMaxHp.set(idx, hp);
                }
                if (t !== 0) {
                    this.spawnTileSprite(x, y, t);
                }
            }
        }

        const spawn = this.cellToWorld(data.spawn_x, data.spawn_y);
        this.playerX = spawn.x;
        this.playerY = spawn.y + 4;
        this.facingDir = 'south';
        this.syncPlayerVisuals();

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        this.cameras.main.setBounds(ox - 48, oy - 48, this.roomW * this.TILE + 96, this.roomH * this.TILE + 96);

        const infoEl = this.barEl?.querySelector('#pn-mine-info');
        if (infoEl) infoEl.textContent = `⛏️ Lt.${data.depth} • ${data.zone_name}`;
        this.updateElevatorOptions();

        // Spawn GPU-sprite cave monsters (zero Graphics.clear!)
        const hasSlimeTex = this.textures.exists('mob_slime');
        for (const ms of data.monsters || []) {
            const wp = this.cellToWorld(ms.x, ms.y);
            const isBat = ms.kind === 'cave_bat';
            const baseTint = isBat
                ? 0xffffff
                : ms.kind === 'magma_slime'
                ? 0xfb923c
                : ms.kind === 'frost_slime'
                ? 0x7dd3fc
                : ms.kind === 'shadow_slime'
                ? 0xc084fc
                : this.biome.slimeTint;

            const sprite = this.add
                .sprite(wp.x, wp.y, isBat ? 'mine_cave_bat' : hasSlimeTex ? 'mob_slime' : 'mine_cave_bat', 0)
                .setTint(baseTint)
                .setDepth(210 + ms.y);
            if (!isBat) sprite.setScale(0.95);

            const hpBg = this.add.rectangle(wp.x, wp.y - 16, 22, 4, 0x09090b, 0.85).setVisible(false).setDepth(840);
            const hpFill = this.add.rectangle(wp.x - 10, wp.y - 16, 20, 2, 0xef4444, 1).setOrigin(0, 0.5).setVisible(false).setDepth(841);

            this.monsters.push({
                id: ms.id,
                kind: ms.kind,
                name: ms.name,
                x: wp.x,
                y: wp.y,
                hp: ms.max_hp,
                maxHp: ms.max_hp,
                damage: ms.damage,
                speed: ms.speed,
                baseTint,
                patrolAngle: Math.random() * Math.PI * 2,
                patrolTimer: 1200 + Math.random() * 1600,
                hitFlashMs: 0,
                knockVx: 0,
                knockVy: 0,
                sprite,
                hpBg,
                hpFill,
            });
        }

        // Lightweight ambient cave dust / spores / magma embers
        for (let i = 0; i < 18; i++) {
            const sx = ox + Math.random() * this.roomW * this.TILE;
            const sy = oy + Math.random() * this.roomH * this.TILE;
            const img = this.add
                .circle(sx, sy, 1.4, this.biome.ambientColor, 0.42)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(810);
            this.ambientSpores.push({
                img,
                vx: (Math.random() - 0.5) * 8,
                vy: this.biome.isLava ? -(10 + Math.random() * 12) : (Math.random() - 0.5) * 6,
                phase: Math.random() * Math.PI * 2,
            });
        }

        if (this.depthLevel % 5 === 0) {
            this.showToast(`🛗 Lift Tambang Lantai ${this.depthLevel} terbuka! (${data.zone_name})`, 3400);
        } else {
            this.showToast(`⛏️ Lt.${this.depthLevel}: ${data.zone_name} • [Tahan Klik] Gali • [T] Obor • [B] Bom • Jalan ke Tangga = Otomatis!`, 3000);
        }
        this.isTransitioning = false;
    }

    private syncPlayerVisuals() {
        this.playerSprite.setPosition(this.playerX, this.playerY);
        this.playerSprite.setDepth(200 + Math.floor((this.playerY + (this.roomH * this.TILE) / 2) / this.TILE));
        this.playerShadow.setPosition(this.playerX, this.playerY + 2);
        this.playerLantern.setPosition(this.playerX, this.playerY - 12);
    }

    private updateReticleBox() {
        if (!this.hoverCell || !this.floor || isMobileDevice()) {
            this.reticleBox.setVisible(false);
            return;
        }
        const pg = this.playerGrid();
        const { x, y } = this.hoverCell;
        if (Math.hypot(x - pg.x, y - pg.y) > 1.95) {
            this.reticleBox.setVisible(false);
            return;
        }
        const t = this.grid[y * this.roomW + x] ?? 0;
        const canDigDownHere = t === 0 && this.isInnerWall(x, y) && this.equippedId.includes('pickaxe');
        const interactive = (t === 1 && this.isInnerWall(x, y)) || (t >= 2 && t <= 13) || canDigDownHere;
        if (!interactive) {
            this.reticleBox.setVisible(false);
            return;
        }
        const wp = this.cellToWorld(x, y);
        const color =
            t === 8 || t === 9 ? 0x38bdf8 :
            t === 10 || t === 13 ? 0xfacc15 :
            canDigDownHere ? 0xfde68a :
            t === 1 ? 0xfdba74 :
            0x86efac;
        this.reticleBox
            .setPosition(wp.x, wp.y)
            .setStrokeStyle(1.6, color, canDigDownHere ? 0.45 : 0.72)
            .setFillStyle(color, canDigDownHere ? 0.08 : 0.14)
            .setVisible(true);
    }

    private faceTowardCell(tx: number, ty: number) {
        const pg = this.playerGrid();
        const dx = tx - pg.x;
        const dy = ty - pg.y;
        if (Math.abs(dx) >= Math.abs(dy)) {
            this.facingDir = dx >= 0 ? 'east' : 'west';
        } else {
            this.facingDir = dy >= 0 ? 'south' : 'north';
        }
        const idleFrame =
            this.facingDir === 'south' ? 0 :
            this.facingDir === 'west' ? 4 :
            this.facingDir === 'east' ? 8 : 12;
        this.playerSprite.setFrame(idleFrame);
    }

    private getFacingCell(): { x: number; y: number } {
        const pg = this.playerGrid();
        const d =
            this.facingDir === 'north' ? [0, -1] :
            this.facingDir === 'south' ? [0, 1] :
            this.facingDir === 'east' ? [1, 0] : [-1, 0];
        return { x: pg.x + d[0], y: pg.y + d[1] };
    }

    private trySlashMonsterNear(wx: number, wy: number): boolean {
        for (const m of this.monsters) {
            if (m.hp <= 0) continue;
            const distCursor = Math.hypot(m.x - wx, m.y - wy);
            const distPlayer = Math.hypot(m.x - this.playerX, m.y - (this.playerY - 10));
            if (distCursor <= 34 && distPlayer <= 68) {
                this.damageMonster(m, this.getWeaponDamage());
                return true;
            }
        }
        return false;
    }

    private mineFacingOrSlash() {
        if (this.isTransitioning) return;
        const fc = this.getFacingCell();
        const wp = this.cellToWorld(fc.x, fc.y);
        if (this.trySlashMonsterNear(wp.x, wp.y)) return;
        void this.mineCell(fc.x, fc.y);
    }

    private damageMonster(m: ActiveCaveMonster, dmg: number) {
        m.hp -= dmg;
        m.hitFlashMs = 140;
        m.sprite.setTintFill(0xffffff);
        const angle = Math.atan2(m.y - (this.playerY - 10), m.x - this.playerX);
        m.knockVx = Math.cos(angle) * 145;
        m.knockVy = Math.sin(angle) * 145;
        SoundFX.playAction('mine');
        this.playSwingArc(m.x, m.y);
        this.spawnPopup(m.x, m.y - 14, `-${dmg}`, '#fca5a5');
        this.spawnChips(m.x, m.y, 5, 0xf87171);

        if (m.hp <= 0) {
            m.sprite.destroy();
            m.hpBg.destroy();
            m.hpFill.destroy();
            this.monsters = this.monsters.filter((x) => x !== m);
            this.spawnMagneticOrbs(m.x, m.y, 0xfacc15, 3);
            TauriBridge.mineCombatAction('monster_killed', this.depthLevel, 0).then((res) => {
                if (res.message) this.showToast(res.message, 2600);
                if (res.popup_text) this.spawnPopup(m.x, m.y - 18, res.popup_text, '#86efac');
            }).catch(() => {});
        }
    }

    private async mineCell(x: number, y: number) {
        if (this.isTransitioning) return;
        if (x < 0 || x >= this.roomW || y < 0 || y >= this.roomH) return;
        const idx = y * this.roomW + x;
        const t = this.grid[idx] ?? 0;

        if (t === 8) {
            this.climbUp();
            return;
        }
        if (t === 9) {
            this.descendNextFloor();
            return;
        }
        if ((t === 1 && this.isInnerWall(x, y)) || (t >= 2 && t <= 7) || (t >= 10 && t <= 13)) {
            const wp = this.cellToWorld(x, y);
            this.playSwingArc(wp.x, wp.y);
            const curHp = this.nodeHp.get(idx) ?? 1;
            const maxHp = this.nodeMaxHp.get(idx) ?? 1;
            const dmg = t >= 10 && t <= 12 ? 99 : this.getPickaxePower();

            if (curHp > dmg) {
                const nextHp = curHp - dmg;
                this.nodeHp.set(idx, nextHp);
                SoundFX.playAction('mine');
                this.cameras.main.shake(50, 0.002);
                const spr = this.tileSprites.get(idx);
                if (spr) {
                    this.tweens.add({ targets: spr, x: wp.x + 2, yoyo: true, duration: 40 });
                }
                this.updateCrackOverlay(x, y, idx, nextHp, maxHp);
                this.spawnChips(wp.x, wp.y, 4, t >= 6 ? 0x38bdf8 : t === 5 ? 0xfacc15 : 0x9ca3af);
                return;
            }

            const res = await TauriBridge.mineBreakTile(this.depthLevel, t);
            this.showToast(res.message, 3000);
            if (!res.success) return;

            SoundFX.playAction(t === 10 || t === 13 ? 'complete' : 'mine');
            this.cameras.main.shake(70, 0.003);
            this.nodeHp.delete(idx);
            this.nodeMaxHp.delete(idx);

            // Pure O(1) single-sprite update!
            const nextTile = res.revealed_ladder ? 9 : 0;
            this.grid[idx] = nextTile;
            this.spawnTileSprite(x, y, nextTile);
            this.updateReticleBox();

            const orbCol = t >= 6 ? 0x38bdf8 : t === 5 ? 0xfacc15 : t === 4 ? 0xf59e0b : t === 12 ? 0x2dd4bf : 0xcbd5e1;
            this.spawnChips(wp.x, wp.y, 8, orbCol);
            this.spawnMagneticOrbs(wp.x, wp.y, orbCol, t >= 5 ? 3 : 2);
            if (res.popup_text) {
                this.spawnPopup(wp.x, wp.y - 10, res.popup_text, '#fef08a');
            }
        }
    }

    private async placeCaveTorch() {
        if (this.isTransitioning) return;
        const pg = this.playerGrid();
        const idx = pg.y * this.roomW + pg.x;
        if (this.grid[idx] !== 0) {
            this.showToast('🔥 Pindah ke lantai gua kosong untuk memasang Obor!', 2000);
            return;
        }
        const res = await TauriBridge.mineUseItem('torch');
        this.showToast(res.message, 2400);
        if (!res.success) return;

        SoundFX.playAction('place');
        this.grid[idx] = 15;
        this.spawnTileSprite(pg.x, pg.y, 15);
        const wp = this.cellToWorld(pg.x, pg.y);
        this.spawnPopup(wp.x, wp.y - 12, res.popup_text, '#fdba74');
    }

    private async dropMiningBomb() {
        if (this.isTransitioning) return;
        const res = await TauriBridge.mineUseItem('bomb');
        this.showToast(res.message, 2200);
        if (!res.success) return;

        SoundFX.playAction('place');
        const pg = this.playerGrid();
        const wp = this.cellToWorld(pg.x, pg.y);
        const sprite = this.add.circle(wp.x, wp.y + 2, 7, 0x1e293b, 1).setStrokeStyle(1.8, 0xfef08a, 1).setDepth(240);
        const halo = this.add
            .image(wp.x, wp.y, 'soft_light_halo')
            .setDisplaySize(90, 90)
            .setTint(0xf97316)
            .setAlpha(0.45)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(819);
        this.bombs.push({ gx: pg.x, gy: pg.y, timerMs: 1350, sprite, halo });
    }

    private async detonateBomb(b: ActiveBomb) {
        b.sprite.destroy();
        b.halo.destroy();
        const center = this.cellToWorld(b.gx, b.gy);
        SoundFX.playAction('complete');
        this.cameras.main.shake(200, 0.01);

        const ring = this.add.circle(center.x, center.y, 12, 0xfb923c, 0.72).setDepth(860);
        this.tweens.add({
            targets: ring,
            scale: 4.4,
            alpha: 0,
            duration: 320,
            onComplete: () => ring.destroy(),
        });
        this.spawnChips(center.x, center.y, 16, 0xf97316);

        let brokenCount = 0;
        let ladderFound = false;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = b.gx + dx;
                const ny = b.gy + dy;
                if (!this.isInnerWall(nx, ny)) continue;
                const idx = ny * this.roomW + nx;
                const t = this.grid[idx];
                if (t === 1 || (t >= 2 && t <= 7) || t === 11 || t === 13) {
                    const res = await TauriBridge.mineBreakTile(this.depthLevel, t);
                    if (res.success) {
                        brokenCount++;
                        this.nodeHp.delete(idx);
                        this.nodeMaxHp.delete(idx);
                        const nextTile = res.revealed_ladder ? 9 : 0;
                        this.grid[idx] = nextTile;
                        this.spawnTileSprite(nx, ny, nextTile);
                        if (res.revealed_ladder) ladderFound = true;
                    }
                }
            }
        }

        for (const m of [...this.monsters]) {
            if (Math.hypot(m.x - center.x, m.y - center.y) <= 78) {
                this.damageMonster(m, 35);
            }
        }

        this.showToast(
            ladderFound
                ? `💥 BOOM! ${brokenCount} blok hancur & 🕳️ Tangga ke Lt.${this.depthLevel + 1} terbuka!`
                : `💥 BOOM! Bom meledakkan ${brokenCount} blok batu & bijih di sekitarnya!`,
            3000
        );
    }

    private async eatCaveMushroom() {
        const res = await TauriBridge.mineCombatAction('eat_mushroom', this.depthLevel, 0);
        this.playerHp = res.player_hp;
        this.playerMaxHp = res.player_max_hp;
        this.updateHpBadge();
        this.showToast(res.message, 2500);
        if (res.success) {
            SoundFX.playAction('eat');
            this.spawnPopup(this.playerX, this.playerY - 30, res.popup_text, '#5eead4');
        }
    }

    private playSwingArc(targetX: number, targetY: number) {
        const px = this.playerX;
        const py = this.playerY - 12;
        const angle = Math.atan2(targetY - py, targetX - px);
        const arc = this.add.graphics().setDepth(855);
        arc.lineStyle(3, 0xfef3c7, 0.82);
        arc.beginPath();
        arc.arc(px, py, 20, angle - 0.8, angle + 0.8, false);
        arc.strokePath();
        this.tweens.add({
            targets: arc,
            alpha: 0,
            duration: 130,
            onComplete: () => arc.destroy(),
        });
    }

    private spawnMagneticOrbs(wx: number, wy: number, color: number, count: number) {
        for (let i = 0; i < count; i++) {
            const orb = this.add.circle(wx + Phaser.Math.Between(-8, 8), wy + Phaser.Math.Between(-6, 6), 3, color, 1).setDepth(858);
            this.tweens.add({
                targets: orb,
                x: wx + Phaser.Math.Between(-14, 14),
                y: wy - Phaser.Math.Between(6, 14),
                duration: 130,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    this.tweens.add({
                        targets: orb,
                        x: this.playerX,
                        y: this.playerY - 12,
                        scale: 0.35,
                        alpha: 0.15,
                        duration: 190,
                        ease: 'Quad.easeIn',
                        onComplete: () => orb.destroy(),
                    });
                },
            });
        }
    }

    private spawnChips(wx: number, wy: number, count: number, color: number) {
        for (let i = 0; i < count; i++) {
            const p = this.add.rectangle(wx, wy, 3, 3, color).setDepth(850);
            this.tweens.add({
                targets: p,
                x: wx + Phaser.Math.Between(-22, 22),
                y: wy + Phaser.Math.Between(-22, 16),
                alpha: 0,
                duration: 320 + Math.random() * 120,
                onComplete: () => p.destroy(),
            });
        }
    }

    private spawnPopup(wx: number, wy: number, text: string, color: string) {
        const pop = this.add.text(wx, wy, text, {
            fontSize: '11px',
            fontFamily: '"Pixelify Sans", monospace',
            color,
            stroke: '#000000',
            strokeThickness: 3,
            resolution: 3,
        }).setOrigin(0.5).setDepth(920);
        this.tweens.add({
            targets: pop,
            y: wy - 24,
            alpha: 0,
            duration: 850,
            onComplete: () => pop.destroy(),
        });
    }

    /** Right-Click in Mine: Torch -> place torch; Bomb -> drop bomb; Food -> eat; Pickaxe on floor -> dig shaft down! */
    private handleRightClickInMine() {
        if (this.isTransitioning) return;
        if (this.equippedId === 'torch') {
            void this.placeCaveTorch();
            return;
        }
        if (this.equippedId === 'bomb') {
            void this.dropMiningBomb();
            return;
        }
        if (this.equippedCat === 'food') {
            TauriBridge.useEquippedItem().then((res) => {
                if (res.success) SoundFX.playAction('eat');
                if (res.message) this.showToast(res.message, 2400);
            }).catch(() => {});
            return;
        }
        // Check if aiming at an existing ladder first
        const pg = this.playerGrid();
        const under = this.grid[pg.y * this.roomW + pg.x] ?? 0;
        if (under === 8) { this.climbUp(); return; }
        if (under === 9) { this.descendNextFloor(); return; }
        if (this.hoverCell && Math.hypot(this.hoverCell.x - pg.x, this.hoverCell.y - pg.y) <= 1.95) {
            const ht = this.grid[this.hoverCell.y * this.roomW + this.hoverCell.x] ?? 0;
            if (ht === 8) { this.climbUp(); return; }
            if (ht === 9) { this.descendNextFloor(); return; }
            if (ht === 0 && this.isInnerWall(this.hoverCell.x, this.hoverCell.y)) {
                this.digStaircaseDown(this.hoverCell.x, this.hoverCell.y);
                return;
            }
        }
        this.digStaircaseDown();
    }

    /** Minecraft-style: Dig your own shaft/ladder down to the next underground layer anywhere on cave floor! */
    private digStaircaseDown(targetX?: number, targetY?: number) {
        if (this.isTransitioning) return;
        const pg = this.playerGrid();
        const fc = this.getFacingCell();
        const gx = targetX ?? (this.grid[fc.y * this.roomW + fc.x] === 0 ? fc.x : pg.x);
        const gy = targetY ?? (this.grid[fc.y * this.roomW + fc.x] === 0 ? fc.y : pg.y);
        if (!this.isInnerWall(gx, gy)) return;
        const idx = gy * this.roomW + gx;
        if (this.grid[idx] !== 0) {
            this.showToast('⛏️ Arahkan ke lantai gua kosong untuk menggali Tangga Turun!', 2200);
            return;
        }
        SoundFX.playAction('mine');
        this.cameras.main.shake(70, 0.003);
        const wp = this.cellToWorld(gx, gy);
        this.playSwingArc(wp.x, wp.y);
        this.spawnChips(wp.x, wp.y, 10, 0x94a3b8);
        this.grid[idx] = 9;
        this.spawnTileSprite(gx, gy, 9);
        this.spawnPopup(wp.x, wp.y - 10, `🕳️ Ke Lt.${this.depthLevel + 1}`, '#7dd3fc');
        this.showToast(`🕳️ Lubang Tangga ke Lantai ${this.depthLevel + 1} berhasil digali! Jalan masuk ke lubang untuk turun!`, 2800);
    }

    private tryUseLadderUnderOrFacing() {
        const pg = this.playerGrid();
        const under = this.grid[pg.y * this.roomW + pg.x] ?? 0;
        const fc = this.getFacingCell();
        const facing =
            fc.x >= 0 && fc.x < this.roomW && fc.y >= 0 && fc.y < this.roomH
                ? (this.grid[fc.y * this.roomW + fc.x] ?? 0)
                : 0;
        if (under === 8 || facing === 8) this.climbUp();
        else if (under === 9 || facing === 9) this.descendNextFloor();
    }

    private jumpToDepth(targetDepth: number) {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        SoundFX.playAction('mine');
        this.cameras.main.fadeOut(130, 0, 0, 0);
        this.time.delayedCall(140, async () => {
            await this.loadDepth(targetDepth);
            this.cameras.main.fadeIn(130, 0, 0, 0);
        });
    }

    private descendNextFloor() {
        this.jumpToDepth(this.depthLevel + 1);
    }

    private climbUp() {
        if (this.depthLevel <= 1) {
            this.exitToSurface();
        } else {
            this.jumpToDepth(this.depthLevel - 1);
        }
    }

    private exitToSurface() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this.cameras.main.fadeOut(150, 0, 0, 0);
        this.time.delayedCall(160, () => {
            this.scene.stop('MineScene');
            this.scene.resume('WorldScene');
            const ws = this.scene.get('WorldScene') as any;
            if (ws?.cameras?.main) ws.cameras.main.fadeIn(150, 0, 0, 0);
            if (ws?.onExitMineScene) ws.onExitMineScene();
            else if (ws?.ui) ws.ui.setVisible(true);
        });
    }

    private isSolidAtWorld(wx: number, wy: number): boolean {
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const gx = Math.floor((wx - ox) / this.TILE);
        const gy = Math.floor((wy - oy) / this.TILE);
        if (gx < 0 || gx >= this.roomW || gy < 0 || gy >= this.roomH) return true;
        const t = this.grid[gy * this.roomW + gx] ?? 1;
        return t !== 0 && t !== 8 && t !== 9 && t !== 15;
    }

    private canStandAt(wx: number, wy: number): boolean {
        const r = 8; // compact foot hitbox for effortless corridor sliding!
        return (
            !this.isSolidAtWorld(wx - r, wy - r) &&
            !this.isSolidAtWorld(wx + r, wy - r) &&
            !this.isSolidAtWorld(wx - r, wy + r) &&
            !this.isSolidAtWorld(wx + r, wy + r)
        );
    }

    private updateMonsters(delta: number, time: number) {
        const dt = delta / 1000;
        const px = this.playerX;
        const py = this.playerY - 10;

        if (this.playerInvulnMs > 0) {
            this.playerInvulnMs = Math.max(0, this.playerInvulnMs - delta);
            this.playerSprite.setAlpha(this.playerInvulnMs > 0 && Math.floor(time / 80) % 2 === 0 ? 0.45 : 1);
        }

        for (const m of this.monsters) {
            if (m.hitFlashMs > 0) {
                m.hitFlashMs = Math.max(0, m.hitFlashMs - delta);
                if (m.hitFlashMs === 0) m.sprite.setTint(m.baseTint);
            }

            const dx = px - m.x;
            const dy = py - m.y;
            const dist = Math.hypot(dx, dy);

            let vx = 0;
            let vy = 0;
            if (Math.abs(m.knockVx) > 2 || Math.abs(m.knockVy) > 2) {
                vx = m.knockVx;
                vy = m.knockVy;
                m.knockVx *= 0.84;
                m.knockVy *= 0.84;
            } else if (dist < 175) {
                const spd = 46 * m.speed;
                vx = (dx / Math.max(1, dist)) * spd;
                vy = (dy / Math.max(1, dist)) * spd;
            } else {
                m.patrolTimer -= delta;
                if (m.patrolTimer <= 0) {
                    m.patrolAngle = Math.random() * Math.PI * 2;
                    m.patrolTimer = 1400 + Math.random() * 1800;
                }
                const spd = 18 * m.speed;
                vx = Math.cos(m.patrolAngle) * spd;
                vy = Math.sin(m.patrolAngle) * spd;
            }

            const nx = m.x + vx * dt;
            const ny = m.y + vy * dt;
            if (m.kind === 'cave_bat' || !this.isSolidAtWorld(nx, ny)) {
                m.x = nx;
                m.y = ny;
            } else {
                m.patrolAngle += Math.PI * 0.7;
            }

            if (dist < 19 && this.playerInvulnMs <= 0 && !this.isTransitioning) {
                this.playerInvulnMs = 1150;
                this.cameras.main.shake(110, 0.0055);
                TauriBridge.mineCombatAction('player_hit', this.depthLevel, m.damage).then((res) => {
                    this.playerHp = res.player_hp;
                    this.playerMaxHp = res.player_max_hp;
                    this.updateHpBadge();
                    if (res.message) this.showToast(res.message, 2600);
                    if (res.popup_text) this.spawnPopup(this.playerX, this.playerY - 30, res.popup_text, '#f87171');
                    if (res.fainted) this.time.delayedCall(550, () => this.exitToSurface());
                }).catch(() => {});
            }

            const bob = Math.sin(time * 0.009 + m.x * 0.08) * 2.2;
            m.sprite.setPosition(m.x, m.y + bob);
            m.sprite.setDepth(205 + Math.floor((m.y + (this.roomH * this.TILE) / 2) / this.TILE));

            const showHp = m.hp < m.maxHp;
            m.hpBg.setVisible(showHp).setPosition(m.x, m.y - 16);
            m.hpFill.setVisible(showHp).setPosition(m.x - 10, m.y - 16).setDisplaySize(20 * Math.max(0, m.hp / m.maxHp), 2);
        }
    }

    private updateBombs(delta: number, time: number) {
        const toExplode: ActiveBomb[] = [];
        for (const b of this.bombs) {
            b.timerMs -= delta;
            const blink = Math.floor(time / 100) % 2 === 0;
            b.sprite.setFillStyle(blink ? 0xef4444 : 0x1e293b, 1);
            b.halo.setAlpha(blink ? 0.65 : 0.25);
            if (b.timerMs <= 0) toExplode.push(b);
        }
        if (toExplode.length > 0) {
            this.bombs = this.bombs.filter((b) => !toExplode.includes(b));
            for (const b of toExplode) void this.detonateBomb(b);
        }
    }

    update(time: number, delta: number) {
        const dt = Math.min(0.05, delta / 1000);
        this.playerLantern.setAlpha(0.43 + Math.sin(time * 0.0055) * 0.04);

        // Lightweight ambient particles
        const halfW = (this.roomW * this.TILE) / 2;
        const halfH = (this.roomH * this.TILE) / 2;
        for (const s of this.ambientSpores) {
            s.img.x += s.vx * dt;
            s.img.y += s.vy * dt;
            if (s.img.x < -halfW) s.img.x = halfW;
            if (s.img.x > halfW) s.img.x = -halfW;
            if (s.img.y < -halfH) s.img.y = halfH;
            if (s.img.y > halfH) s.img.y = -halfH;
        }

        const modalOpen = this.isUiModalOpen();
        MobileControls.setModalHidden(modalOpen);
        if (this.isTransitioning || modalOpen) return;

        this.updateMonsters(delta, time);
        this.updateBombs(delta, time);

        // Hold Left-Mouse OR Mobile Primary Action button to continuously mine!
        this.holdMineCooldown = Math.max(0, this.holdMineCooldown - delta);
        const ptr = this.input.activePointer;
        if (MobileControls.holdingPrimary && this.holdMineCooldown <= 0) {
            this.holdMineCooldown = 210;
            this.mineFacingOrSlash();
        } else if (ptr.isDown && ptr.leftButtonDown() && this.holdMineCooldown <= 0 && this.hoverCell) {
            const t = ptr.event?.target as HTMLElement | null;
            if (!t || !t.closest || (!t.closest('#pinenova-hud') && !t.closest('#pn-mine-bar') && !t.closest('#pn-mobile-root'))) {
                const pg = this.playerGrid();
                if (Math.hypot(this.hoverCell.x - pg.x, this.hoverCell.y - pg.y) <= 1.95) {
                    this.holdMineCooldown = 210;
                    this.faceTowardCell(this.hoverCell.x, this.hoverCell.y);
                    void this.mineCell(this.hoverCell.x, this.hoverCell.y);
                }
            }
        }

        // Silky-smooth 60 FPS continuous 8-directional WASD + Mobile Joystick/D-Pad movement with wall sliding!
        let mx = 0;
        let my = 0;
        if (this.nativeHeldDirs.has('north') || MobileControls.activeDirs.has('north') || this.moveKeys?.w?.isDown || this.moveKeys?.up?.isDown) my -= 1;
        if (this.nativeHeldDirs.has('south') || MobileControls.activeDirs.has('south') || this.moveKeys?.s?.isDown || this.moveKeys?.down?.isDown) my += 1;
        if (this.nativeHeldDirs.has('west') || MobileControls.activeDirs.has('west') || this.moveKeys?.a?.isDown || this.moveKeys?.left?.isDown) mx -= 1;
        if (this.nativeHeldDirs.has('east') || MobileControls.activeDirs.has('east') || this.moveKeys?.d?.isDown || this.moveKeys?.right?.isDown) mx += 1;

        if (mx !== 0 || my !== 0) {
            if (Math.abs(mx) >= Math.abs(my)) {
                this.facingDir = mx > 0 ? 'east' : 'west';
            } else {
                this.facingDir = my > 0 ? 'south' : 'north';
            }
            const len = Math.hypot(mx, my);
            const moveSpeed = isMobileDevice()
                ? (MobileControls.isSprinting() ? 168 : 114)
                : this.PLAYER_SPEED;
            const stepX = (mx / len) * moveSpeed * dt;
            const stepY = (my / len) * moveSpeed * dt;

            if (this.canStandAt(this.playerX + stepX, this.playerY)) {
                this.playerX += stepX;
            }
            if (this.canStandAt(this.playerX, this.playerY + stepY)) {
                this.playerY += stepY;
            }

            this.walkAnimTime += delta;
            const baseFrame =
                this.facingDir === 'south' ? 0 :
                this.facingDir === 'west' ? 4 :
                this.facingDir === 'east' ? 8 : 12;
            const stepFrame = Math.floor(this.walkAnimTime / 120) % 4;
            this.playerSprite.setFrame(baseFrame + stepFrame);
            this.syncPlayerVisuals();
            this.updateReticleBox();

            // Auto-Climb / Auto-Descend when stepping smoothly onto a Ladder!
            if (Date.now() > this.ladderGraceUntil) {
                const pg = this.playerGrid();
                const under = this.grid[pg.y * this.roomW + pg.x] ?? 0;
                if (under === 9) {
                    this.descendNextFloor();
                } else if (under === 8) {
                    this.climbUp();
                }
            }
        } else {
            const idleFrame =
                this.facingDir === 'south' ? 0 :
                this.facingDir === 'west' ? 4 :
                this.facingDir === 'east' ? 8 : 12;
            this.playerSprite.setFrame(idleFrame);
        }
    }
}
