import * as Phaser from 'phaser';
import { LivingAtmosphere } from '../rendering/LivingAtmosphere';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { InventorySlot, MineFloorData, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

interface BiomeTheme {
    floorA: number;
    floorB: number;
    wallDark: number;
    wallTop: number;
    rockDark: number;
    rockLight: number;
    poolColor: number;
    poolGlow: number;
    isLava: boolean;
    veilColor: number;
    ambientParticle: number;
}

const BIOME_THEMES: Record<string, BiomeTheme> = {
    mossy: {
        floorA: 0x2a2934,
        floorB: 0x24262f,
        wallDark: 0x13141b,
        wallTop: 0x3b4440,
        rockDark: 0x4b5563,
        rockLight: 0x6b7280,
        poolColor: 0x0e7490,
        poolGlow: 0x22d3ee,
        isLava: false,
        veilColor: 0x070812,
        ambientParticle: 0x86efac,
    },
    fungal: {
        floorA: 0x1d2b36,
        floorB: 0x182530,
        wallDark: 0x0e1620,
        wallTop: 0x294656,
        rockDark: 0x3f5463,
        rockLight: 0x5d788a,
        poolColor: 0x0f766e,
        poolGlow: 0x2dd4bf,
        isLava: false,
        veilColor: 0x050d16,
        ambientParticle: 0x5eead4,
    },
    frozen: {
        floorA: 0x1e2c44,
        floorB: 0x19253a,
        wallDark: 0x0c1424,
        wallTop: 0x36547a,
        rockDark: 0x4d6b8e,
        rockLight: 0x7aa4cf,
        poolColor: 0x0284c7,
        poolGlow: 0x7dd3fc,
        isLava: false,
        veilColor: 0x050a1a,
        ambientParticle: 0xbae6fd,
    },
    magma: {
        floorA: 0x2b1c1f,
        floorB: 0x24171a,
        wallDark: 0x140b0d,
        wallTop: 0x4c2824,
        rockDark: 0x4b3634,
        rockLight: 0x6e4e49,
        poolColor: 0xea580c,
        poolGlow: 0xfb923c,
        isLava: true,
        veilColor: 0x140608,
        ambientParticle: 0xfdba74,
    },
    aether: {
        floorA: 0x1d1733,
        floorB: 0x17122a,
        wallDark: 0x0a0718,
        wallTop: 0x3f2e69,
        rockDark: 0x4c3d75,
        rockLight: 0x735da6,
        poolColor: 0x7c3aed,
        poolGlow: 0xc084fc,
        isLava: false,
        veilColor: 0x070414,
        ambientParticle: 0xd8b4fe,
    },
};

interface ActiveCaveMonster {
    id: string;
    kind: string;
    name: string;
    x: number; // world px
    y: number; // world px
    hp: number;
    maxHp: number;
    damage: number;
    speed: number;
    patrolAngle: number;
    patrolTimer: number;
    hitFlashMs: number;
    knockVx: number;
    knockVy: number;
    gfx: Phaser.GameObjects.Graphics;
    hpBar: Phaser.GameObjects.Graphics;
}

interface ActiveBomb {
    gx: number;
    gy: number;
    timerMs: number;
    gfx: Phaser.GameObjects.Graphics;
    halo: Phaser.GameObjects.Image;
}

/**
 * MineScene — Complete O(1) Minecraft × Terraria × Stardew Valley Underground Cavern Expedition!
 * - 28×20 multi-chamber deterministic caverns with 5 distinct biomes (Mossy, Fungal, Frozen, Magma, Aether).
 * - Fog of war + dynamic torch/lava/crystal lighting + placeable Torches [T].
 * - Multi-hit rock/ore durability with visual cracks & pickaxe tier progression (Wood → Diamond).
 * - Throwable 3×3 Mining Bombs [B], smashable Cave Crates, Bioluminescent Mushrooms [H], Mineral Geodes.
 * - Active Cave Monsters (Slimes & Bats) with real-time combat, knockback & loot.
 * - Stardew-style Mine Elevator checkpoints every 5 floors!
 */
export class MineScene extends Phaser.Scene {
    private readonly TILE = 32;
    private depthLevel = 1;
    private maxUnlockedDepth = 1;
    private floor: MineFloorData | null = null;
    private biome: BiomeTheme = BIOME_THEMES.mossy;
    private grid: number[] = [];
    private revealed: Uint8Array = new Uint8Array(0);
    private nodeHp: Map<number, number> = new Map();
    private nodeMaxHp: Map<number, number> = new Map();
    private roomW = 28;
    private roomH = 20;

    private gridX = 5;
    private gridY = 4;
    private facingDir: 'north' | 'south' | 'east' | 'west' = 'south';
    private skinKey = 'skin_farmer';
    private equippedId = 'wood_pickaxe';
    private playerHp = 100;
    private playerMaxHp = 100;
    private playerInvulnMs = 0;

    private playerSprite!: Phaser.GameObjects.Sprite;
    private playerLantern!: Phaser.GameObjects.Image;
    private tileGfx!: Phaser.GameObjects.Graphics;
    private fogGfx!: Phaser.GameObjects.Graphics;
    private reticleGfx!: Phaser.GameObjects.Graphics;
    private caveHalos: Phaser.GameObjects.Image[] = [];
    private ambientSpores: { img: Phaser.GameObjects.Arc; vx: number; vy: number; phase: number }[] = [];
    private monsters: ActiveCaveMonster[] = [];
    private bombs: ActiveBomb[] = [];

    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private nativeHeldDirs: Set<string> = new Set();
    private moveCooldown = 0;
    private isMoving = false;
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
        this.isMoving = false;
        this.isTransitioning = false;
        this.moveCooldown = 0;
        this.playerInvulnMs = 0;
        this.nativeHeldDirs.clear();
        this.monsters = [];
        this.bombs = [];
        this.caveHalos = [];
        this.ambientSpores = [];
    }

    async create() {
        this.cameras.main.setBackgroundColor('#07070c');
        const sel = getSelectedSkinId();
        this.skinKey = this.textures.exists(sel) ? sel : 'player_sprite';
        LivingAtmosphere.ensureSoftHaloTexture(this);

        this.tileGfx = this.add.graphics().setDepth(10);
        this.reticleGfx = this.add.graphics().setDepth(160);

        this.playerSprite = this.add
            .sprite(0, 0, this.skinKey, 0)
            .setOrigin(0.5, 0.92)
            .setDepth(200);

        // Fog of war / exploration veil layer (per-tile soft darkness)
        this.fogGfx = this.add.graphics().setDepth(780);

        // Soft warm radial lantern halo around the player
        this.playerLantern = this.add
            .image(0, 0, 'soft_light_halo')
            .setDisplaySize(270, 270)
            .setTint(0xffcf87)
            .setAlpha(0.46)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(820);

        this.cameras.main.setZoom(2.0);
        this.cameras.main.roundPixels = true;
        this.cameras.main.startFollow(this.playerSprite, true, 0.16, 0.16);

        this.createMineHud();
        this.setupControls();

        // Track live equipped tool + HP from backend game ticks
        this.unlistenTick = await TauriBridge.onGameTick((payload) => {
            if (!this.scene.isActive()) return;
            this.playerHp = payload.player.health;
            this.playerMaxHp = payload.player.max_health;
            const slot: InventorySlot | null = payload.inventory?.[payload.selected_slot ?? 0] ?? null;
            this.equippedId = slot?.item_id || '';
            this.updateHpBadge();
        });

        await this.loadDepth(this.depthLevel);
    }

    private setupControls() {
        this.input.mouse?.disableContextMenu();

        this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
            if (!this.floor) return;
            const wp = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
            const ox = -(this.roomW * this.TILE) / 2;
            const oy = -(this.roomH * this.TILE) / 2;
            const gx = Math.floor((wp.x - ox) / this.TILE);
            const gy = Math.floor((wp.y - oy) / this.TILE);
            if (gx >= 0 && gx < this.roomW && gy >= 0 && gy < this.roomH) {
                this.hoverCell = { x: gx, y: gy };
            } else {
                this.hoverCell = null;
            }
            this.drawHoverReticle();
        });

        this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            const t = ptr.event?.target as HTMLElement | null;
            if (t && t.closest && (t.closest('#pinenova-hud') || t.closest('#pn-mine-bar'))) return;
            if (ptr.rightButtonDown()) {
                this.tryUseLadderUnderOrFacing();
            } else {
                // Mouse-aimed attack or mining (Stardew style!)
                const wp = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
                if (this.trySlashMonsterNear(wp.x, wp.y)) return;
                if (this.hoverCell && Math.hypot(this.hoverCell.x - this.gridX, this.hoverCell.y - this.gridY) <= 1.85) {
                    this.faceTowardCell(this.hoverCell.x, this.hoverCell.y);
                    this.mineCell(this.hoverCell.x, this.hoverCell.y);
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
            const d = mapDir(e.key);
            if (d) this.nativeHeldDirs.add(d);
            if (e.key >= '1' && e.key <= '9') {
                TauriBridge.selectHotbarSlot(parseInt(e.key, 10) - 1).catch(() => {});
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
            this.input.keyboard.on('keydown-SPACE', () => this.mineFacingOrSlash());
            this.input.keyboard.on('keydown-F', () => this.tryUseLadderUnderOrFacing());
            this.input.keyboard.on('keydown-T', () => this.placeCaveTorch());
            this.input.keyboard.on('keydown-B', () => this.dropMiningBomb());
            this.input.keyboard.on('keydown-H', () => this.eatCaveMushroom());
            this.input.keyboard.on('keydown-G', () => this.descendNextFloor());
            this.input.keyboard.on('keydown-ESC', () => this.exitToSurface());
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
        this.barEl.style.cssText = `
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

        this.hpBadgeEl = document.createElement('span');
        this.hpBadgeEl.style.cssText = 'font-size:11.5px;padding:2px 7px;border-radius:5px;background:#7f1d1d;border:1px solid #f87171;color:#fecaca;font-weight:700;';
        this.hpBadgeEl.textContent = '❤️ 100/100';
        this.barEl.appendChild(this.hpBadgeEl);

        // Stardew-style Mine Elevator selector (unlocks every 5 floors!)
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

        this.barEl.appendChild(mkBtn('🔥 Obor [T]', '#c2410c', 'Pasang Obor untuk menerangi gua', () => this.placeCaveTorch()));
        this.barEl.appendChild(mkBtn('💣 Bom [B]', '#b91c1c', 'Jatuhkan Bom Tambang (ledakan 3×3)', () => this.dropMiningBomb()));
        this.barEl.appendChild(mkBtn('🍄 Jamur [H]', '#0f766e', 'Makan Jamur Gua (+24 HP)', () => this.eatCaveMushroom()));
        this.barEl.appendChild(mkBtn('🪜 Keluar [ESC]', '#475569', 'Kembali ke permukaan', () => this.exitToSurface()));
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
        for (let d = 5; d <= this.maxUnlockedDepth; d += 5) {
            checkpoints.push(d);
        }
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

    private showToast(msg: string, ms = 3200) {
        if (!this.toastEl || !msg) return;
        this.toastEl.textContent = msg;
        this.toastEl.style.display = 'block';
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
            if (this.toastEl) this.toastEl.style.display = 'none';
        }, ms);
    }

    private clearFloorObjects() {
        for (const h of this.caveHalos) h.destroy();
        this.caveHalos = [];
        for (const s of this.ambientSpores) s.img.destroy();
        this.ambientSpores = [];
        for (const m of this.monsters) {
            m.gfx.destroy();
            m.hpBar.destroy();
        }
        this.monsters = [];
        for (const b of this.bombs) {
            b.gfx.destroy();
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

    private getTileMaxHp(t: number): number {
        switch (t) {
            case 2: return 2; // Stone
            case 3: return 2; // Coal
            case 4: return 3; // Iron
            case 5: return 4; // Gold
            case 6: return 5; // Diamond
            case 7: return 6; // Aether
            case 13: return 3; // Geode
            default: return 1; // Chest, Crate, Mushroom
        }
    }

    private getPickaxePower(): number {
        switch (this.equippedId) {
            case 'diamond_pickaxe': return 6;
            case 'gold_pickaxe': return 4;
            case 'iron_pickaxe': return 3;
            case 'stone_pickaxe': return 2;
            case 'wood_pickaxe': return 1;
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

    private async loadDepth(depth: number) {
        this.isTransitioning = true;
        this.clearFloorObjects();
        this.nodeHp.clear();
        this.nodeMaxHp.clear();

        this.depthLevel = Math.max(1, depth);
        const data = await TauriBridge.getMineFloor(this.depthLevel);
        this.floor = data;
        this.biome = BIOME_THEMES[data.biome_id] || BIOME_THEMES.mossy;
        this.roomW = data.width;
        this.roomH = data.height;
        this.maxUnlockedDepth = Math.max(this.maxUnlockedDepth, data.max_unlocked_depth || this.depthLevel);
        this.grid = [...data.grid];
        this.revealed = new Uint8Array(this.roomW * this.roomH);
        this.gridX = data.spawn_x;
        this.gridY = data.spawn_y;
        this.facingDir = 'south';

        // Initialize node durability
        for (let i = 0; i < this.grid.length; i++) {
            const t = this.grid[i];
            if ((t >= 2 && t <= 7) || (t >= 10 && t <= 13)) {
                const hp = this.getTileMaxHp(t);
                this.nodeHp.set(i, hp);
                this.nodeMaxHp.set(i, hp);
            }
        }

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const px = ox + this.gridX * this.TILE + 16;
        const py = oy + this.gridY * this.TILE + 30;
        this.playerSprite.setPosition(px, py).setFrame(0).setDepth(200 + this.gridY);
        this.playerLantern.setPosition(px, py - 12);

        this.cameras.main.setBounds(ox - 64, oy - 64, this.roomW * this.TILE + 128, this.roomH * this.TILE + 128);

        const infoEl = this.barEl?.querySelector('#pn-mine-info');
        if (infoEl) infoEl.textContent = `⛏️ Lt.${data.depth} • ${data.zone_name}`;
        this.updateElevatorOptions();

        // Spawn biome-themed cave monsters
        for (const ms of data.monsters || []) {
            const wp = this.cellToWorld(ms.x, ms.y);
            const gfx = this.add.graphics().setDepth(210 + ms.y);
            const hpBar = this.add.graphics().setDepth(840);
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
                patrolAngle: Math.random() * Math.PI * 2,
                patrolTimer: 1200 + Math.random() * 1600,
                hitFlashMs: 0,
                knockVx: 0,
                knockVy: 0,
                gfx,
                hpBar,
            });
        }

        // Floating atmospheric cave spores / embers
        for (let i = 0; i < 24; i++) {
            const sx = ox + Math.random() * this.roomW * this.TILE;
            const sy = oy + Math.random() * this.roomH * this.TILE;
            const img = this.add
                .circle(sx, sy, 1.4 + Math.random() * 1.2, this.biome.ambientParticle, 0.45)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(810);
            this.ambientSpores.push({
                img,
                vx: (Math.random() - 0.5) * 9,
                vy: this.biome.isLava ? -(10 + Math.random() * 14) : (Math.random() - 0.5) * 7,
                phase: Math.random() * Math.PI * 2,
            });
        }

        this.revealAround(this.gridX, this.gridY, 5.5);
        this.revealAllLightSources();
        this.redrawCave();
        this.redrawFog();

        if (this.depthLevel % 5 === 0) {
            this.showToast(`🛗 Lift Tambang Lantai ${this.depthLevel} terbuka! (${data.zone_name})`, 3600);
        } else {
            this.showToast(`⛏️ Memasuki Lantai ${this.depthLevel}: ${data.zone_name} • [Klik/Spasi] Tambang/Serang • [T] Obor • [B] Bom`, 3200);
        }

        this.isTransitioning = false;
    }

    private revealAround(cx: number, cy: number, radius: number) {
        const r2 = radius * radius;
        const minX = Math.max(0, Math.floor(cx - radius));
        const maxX = Math.min(this.roomW - 1, Math.ceil(cx + radius));
        const minY = Math.max(0, Math.floor(cy - radius));
        const maxY = Math.min(this.roomH - 1, Math.ceil(cy + radius));
        for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
                const dx = x - cx;
                const dy = y - cy;
                if (dx * dx + dy * dy <= r2) {
                    this.revealed[y * this.roomW + x] = 1;
                }
            }
        }
    }

    private revealAllLightSources() {
        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const t = this.grid[y * this.roomW + x];
                if (t === 15) this.revealAround(x, y, 5.2);
                else if (t === 14 && this.biome.isLava) this.revealAround(x, y, 3.8);
            }
        }
    }

    private redrawFog() {
        this.fogGfx.clear();
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;

        // Collect dynamic light sources (player + placed torches + magma lava)
        const lights: { x: number; y: number; r: number }[] = [
            { x: this.gridX, y: this.gridY, r: 5.5 },
        ];
        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const t = this.grid[y * this.roomW + x];
                if (t === 15) lights.push({ x, y, r: 5.5 });
                else if (t === 14 && this.biome.isLava) lights.push({ x, y, r: 4.0 });
                else if (t === 12) lights.push({ x, y, r: 2.3 });
            }
        }

        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const idx = y * this.roomW + x;
                const tx = ox + x * this.TILE;
                const ty = oy + y * this.TILE;

                if (!this.revealed[idx]) {
                    this.fogGfx.fillStyle(this.biome.veilColor, 0.92);
                    this.fogGfx.fillRect(tx, ty, this.TILE, this.TILE);
                    continue;
                }

                // Compute smooth illumination from nearest light source
                let minRatio = 1.0;
                for (const l of lights) {
                    const dist = Math.hypot(x - l.x, y - l.y);
                    const ratio = dist / l.r;
                    if (ratio < minRatio) minRatio = ratio;
                }
                const darkAlpha = Phaser.Math.Clamp((minRatio - 0.35) * 0.72, 0.0, 0.56);
                if (darkAlpha > 0.03) {
                    this.fogGfx.fillStyle(this.biome.veilColor, darkAlpha);
                    this.fogGfx.fillRect(tx, ty, this.TILE, this.TILE);
                }
            }
        }
    }

    private redrawCave() {
        this.tileGfx.clear();
        for (const h of this.caveHalos) h.destroy();
        this.caveHalos = [];

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;

        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const idx = y * this.roomW + x;
                const t = this.grid[idx] ?? 0;
                const tx = ox + x * this.TILE;
                const ty = oy + y * this.TILE;

                // Biome cave stone floor
                const checker = (x + y) % 2 === 0 ? this.biome.floorA : this.biome.floorB;
                this.tileGfx.fillStyle(checker, 1);
                this.tileGfx.fillRect(tx, ty, this.TILE, this.TILE);

                if (t === 1) {
                    // Solid cavern wall with rocky top cap
                    this.tileGfx.fillStyle(this.biome.wallDark, 1);
                    this.tileGfx.fillRect(tx, ty, this.TILE, this.TILE);
                    this.tileGfx.fillStyle(this.biome.wallTop, 1);
                    this.tileGfx.fillRoundedRect(tx + 2, ty + 2, this.TILE - 4, this.TILE - 9, 3);
                } else if (t >= 2 && t <= 7) {
                    // Breakable rock / mineral ore node
                    this.tileGfx.fillStyle(this.biome.rockDark, 1);
                    this.tileGfx.fillRoundedRect(tx + 3, ty + 5, 26, 22, 6);
                    this.tileGfx.fillStyle(this.biome.rockLight, 1);
                    this.tileGfx.fillRoundedRect(tx + 5, ty + 6, 21, 15, 5);

                    if (t > 2) {
                        const oreColor =
                            t === 3 ? 0x111827 : // Coal
                            t === 4 ? 0xd97706 : // Iron
                            t === 5 ? 0xfacc15 : // Gold
                            t === 6 ? 0x38bdf8 : // Diamond
                            0xc084fc;            // Aether
                        this.tileGfx.fillStyle(oreColor, 1);
                        this.tileGfx.fillRect(tx + 8, ty + 9, 5, 5);
                        this.tileGfx.fillRect(tx + 17, ty + 13, 6, 5);
                        this.tileGfx.fillRect(tx + 11, ty + 18, 5, 4);
                        if (t >= 5) {
                            this.tileGfx.fillStyle(0xffffff, 0.85);
                            this.tileGfx.fillRect(tx + 9, ty + 10, 2, 2);
                            this.tileGfx.fillRect(tx + 19, ty + 14, 2, 2);
                            const glow = this.add
                                .image(tx + 16, ty + 16, 'soft_light_halo')
                                .setDisplaySize(72, 72)
                                .setTint(oreColor)
                                .setAlpha(0.28)
                                .setBlendMode(Phaser.BlendModes.ADD)
                                .setDepth(815);
                            this.caveHalos.push(glow);
                        }
                    }

                    // Draw Minecraft-style crack lines when damaged!
                    const hp = this.nodeHp.get(idx) ?? 1;
                    const maxHp = this.nodeMaxHp.get(idx) ?? 1;
                    if (hp < maxHp) {
                        const dmgRatio = 1 - hp / maxHp;
                        this.tileGfx.lineStyle(1.5, 0x09090b, 0.9);
                        this.tileGfx.beginPath();
                        this.tileGfx.moveTo(tx + 14, ty + 8);
                        this.tileGfx.lineTo(tx + 17, ty + 15);
                        this.tileGfx.lineTo(tx + 12, ty + 22);
                        if (dmgRatio >= 0.45) {
                            this.tileGfx.moveTo(tx + 17, ty + 15);
                            this.tileGfx.lineTo(tx + 24, ty + 19);
                            this.tileGfx.moveTo(tx + 15, ty + 12);
                            this.tileGfx.lineTo(tx + 8, ty + 16);
                        }
                        this.tileGfx.strokePath();
                    }
                } else if (t === 8) {
                    // Ladder Up
                    this.tileGfx.fillStyle(0x78350f, 1);
                    this.tileGfx.fillRect(tx + 8, ty + 4, 3, 24);
                    this.tileGfx.fillRect(tx + 21, ty + 4, 3, 24);
                    this.tileGfx.fillStyle(0xf59e0b, 1);
                    for (let r = 7; r <= 23; r += 5) {
                        this.tileGfx.fillRect(tx + 9, ty + r, 14, 2);
                    }
                } else if (t === 9) {
                    // Ladder Down (Dark shaft + rungs)
                    this.tileGfx.fillStyle(0x050508, 1);
                    this.tileGfx.fillRoundedRect(tx + 5, ty + 5, 22, 22, 4);
                    this.tileGfx.lineStyle(2, 0x94a3b8, 1);
                    this.tileGfx.strokeRoundedRect(tx + 5, ty + 5, 22, 22, 4);
                    this.tileGfx.fillStyle(0xd97706, 1);
                    this.tileGfx.fillRect(tx + 10, ty + 9, 12, 2);
                    this.tileGfx.fillRect(tx + 10, ty + 15, 12, 2);
                    this.tileGfx.fillRect(tx + 10, ty + 21, 12, 2);
                } else if (t === 10) {
                    // Treasure Chest
                    this.tileGfx.fillStyle(0x92400e, 1);
                    this.tileGfx.fillRoundedRect(tx + 5, ty + 8, 22, 17, 3);
                    this.tileGfx.fillStyle(0xfacc15, 1);
                    this.tileGfx.fillRect(tx + 5, ty + 14, 22, 2);
                    this.tileGfx.fillRect(tx + 14, ty + 13, 4, 6);
                    const glow = this.add
                        .image(tx + 16, ty + 16, 'soft_light_halo')
                        .setDisplaySize(64, 64)
                        .setTint(0xfacc15)
                        .setAlpha(0.24)
                        .setBlendMode(Phaser.BlendModes.ADD)
                        .setDepth(815);
                    this.caveHalos.push(glow);
                } else if (t === 11) {
                    // Smashable Wooden Cave Crate
                    this.tileGfx.fillStyle(0x78350f, 1);
                    this.tileGfx.fillRoundedRect(tx + 6, ty + 6, 20, 20, 2);
                    this.tileGfx.fillStyle(0xb45309, 1);
                    this.tileGfx.fillRect(tx + 8, ty + 8, 16, 16);
                    this.tileGfx.lineStyle(1.5, 0x451a03, 1);
                    this.tileGfx.strokeRect(tx + 8, ty + 8, 16, 16);
                    this.tileGfx.beginPath();
                    this.tileGfx.moveTo(tx + 8, ty + 8);
                    this.tileGfx.lineTo(tx + 24, ty + 24);
                    this.tileGfx.strokePath();
                } else if (t === 12) {
                    // Bioluminescent Cave Mushroom
                    this.tileGfx.fillStyle(0xcffafe, 1);
                    this.tileGfx.fillRoundedRect(tx + 13, ty + 16, 6, 10, 2);
                    this.tileGfx.fillStyle(0x14b8a6, 1);
                    this.tileGfx.fillEllipse(tx + 16, ty + 15, 18, 11);
                    this.tileGfx.fillStyle(0x99f6e4, 1);
                    this.tileGfx.fillCircle(tx + 12, ty + 13, 2);
                    this.tileGfx.fillCircle(tx + 19, ty + 14, 1.8);
                    const glow = this.add
                        .image(tx + 16, ty + 15, 'soft_light_halo')
                        .setDisplaySize(54, 54)
                        .setTint(0x2dd4bf)
                        .setAlpha(0.28)
                        .setBlendMode(Phaser.BlendModes.ADD)
                        .setDepth(815);
                    this.caveHalos.push(glow);
                } else if (t === 13) {
                    // Sparkling Mineral Geode
                    this.tileGfx.fillStyle(0x52525b, 1);
                    this.tileGfx.fillCircle(tx + 16, ty + 17, 10);
                    this.tileGfx.fillStyle(0x2e1065, 1);
                    this.tileGfx.fillCircle(tx + 16, ty + 17, 6);
                    this.tileGfx.fillStyle(0xc084fc, 1);
                    this.tileGfx.fillRect(tx + 13, ty + 13, 3, 5);
                    this.tileGfx.fillStyle(0x38bdf8, 1);
                    this.tileGfx.fillRect(tx + 17, ty + 15, 3, 5);
                    const glow = this.add
                        .image(tx + 16, ty + 16, 'soft_light_halo')
                        .setDisplaySize(58, 58)
                        .setTint(0xc084fc)
                        .setAlpha(0.26)
                        .setBlendMode(Phaser.BlendModes.ADD)
                        .setDepth(815);
                    this.caveHalos.push(glow);
                } else if (t === 14) {
                    // Underground Water or Glowing Lava Pool
                    this.tileGfx.fillStyle(this.biome.poolColor, 0.92);
                    this.tileGfx.fillRoundedRect(tx + 2, ty + 2, 28, 28, 7);
                    this.tileGfx.fillStyle(this.biome.poolGlow, 0.55);
                    this.tileGfx.fillEllipse(tx + 13, ty + 12, 12, 6);
                    if (this.biome.isLava) {
                        const glow = this.add
                            .image(tx + 16, ty + 16, 'soft_light_halo')
                            .setDisplaySize(120, 120)
                            .setTint(0xfb923c)
                            .setAlpha(0.34)
                            .setBlendMode(Phaser.BlendModes.ADD)
                            .setDepth(815);
                        this.caveHalos.push(glow);
                    }
                } else if (t === 15) {
                    // Placed Cave Torch
                    this.tileGfx.fillStyle(0x78350f, 1);
                    this.tileGfx.fillRect(tx + 14, ty + 14, 4, 13);
                    this.tileGfx.fillStyle(0xf97316, 1);
                    this.tileGfx.fillCircle(tx + 16, ty + 12, 4.5);
                    this.tileGfx.fillStyle(0xfef08a, 1);
                    this.tileGfx.fillCircle(tx + 16, ty + 11, 2.5);
                    const glow = this.add
                        .image(tx + 16, ty + 14, 'soft_light_halo')
                        .setDisplaySize(210, 210)
                        .setTint(0xffb85c)
                        .setAlpha(0.42)
                        .setBlendMode(Phaser.BlendModes.ADD)
                        .setDepth(818);
                    this.caveHalos.push(glow);
                }
            }
        }
    }

    private drawHoverReticle() {
        this.reticleGfx.clear();
        if (!this.hoverCell || !this.floor) return;
        const { x, y } = this.hoverCell;
        if (Math.hypot(x - this.gridX, y - this.gridY) > 1.85) return;
        const t = this.grid[y * this.roomW + x] ?? 0;
        const interactive = (t >= 2 && t <= 13);
        if (!interactive) return;

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const color = t === 8 || t === 9 ? 0x38bdf8 : t === 10 || t === 13 ? 0xfacc15 : 0x86efac;
        this.reticleGfx.lineStyle(1.5, color, 0.52);
        this.reticleGfx.strokeRoundedRect(ox + x * this.TILE + 2, oy + y * this.TILE + 2, this.TILE - 4, this.TILE - 4, 4);
    }

    private faceTowardCell(tx: number, ty: number) {
        const dx = tx - this.gridX;
        const dy = ty - this.gridY;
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
        const d =
            this.facingDir === 'north' ? [0, -1] :
            this.facingDir === 'south' ? [0, 1] :
            this.facingDir === 'east' ? [1, 0] : [-1, 0];
        return { x: this.gridX + d[0], y: this.gridY + d[1] };
    }

    private trySlashMonsterNear(wx: number, wy: number): boolean {
        for (const m of this.monsters) {
            if (m.hp <= 0) continue;
            const distCursor = Math.hypot(m.x - wx, m.y - wy);
            const distPlayer = Math.hypot(m.x - this.playerSprite.x, m.y - (this.playerSprite.y - 12));
            if (distCursor <= 32 && distPlayer <= 66) {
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
        this.mineCell(fc.x, fc.y);
    }

    private damageMonster(m: ActiveCaveMonster, dmg: number) {
        m.hp -= dmg;
        m.hitFlashMs = 150;
        const angle = Math.atan2(m.y - (this.playerSprite.y - 12), m.x - this.playerSprite.x);
        m.knockVx = Math.cos(angle) * 140;
        m.knockVy = Math.sin(angle) * 140;
        SoundFX.playAction('mine');
        this.spawnPopup(m.x, m.y - 14, `-${dmg}`, '#fca5a5');
        this.spawnChips(m.x, m.y, 6, 0xf87171);

        if (m.hp <= 0) {
            m.gfx.destroy();
            m.hpBar.destroy();
            this.monsters = this.monsters.filter((x) => x !== m);
            this.spawnChips(m.x, m.y, 12, 0xfacc15);
            TauriBridge.mineCombatAction('monster_killed', this.depthLevel, 0).then((res) => {
                if (res.message) this.showToast(res.message, 2800);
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
        if ((t >= 2 && t <= 7) || (t >= 10 && t <= 13)) {
            const wp = this.cellToWorld(x, y);
            const curHp = this.nodeHp.get(idx) ?? 1;
            const dmg = (t >= 10 && t <= 12) ? 99 : this.getPickaxePower();

            if (curHp > dmg) {
                // Multi-hit crack feedback (Minecraft/Stardew feel!)
                this.nodeHp.set(idx, curHp - dmg);
                SoundFX.playAction('mine');
                this.cameras.main.shake(55, 0.0022);
                this.spawnChips(wp.x, wp.y, 5, t >= 6 ? 0x38bdf8 : t === 5 ? 0xfacc15 : 0x9ca3af);
                this.redrawCave();
                return;
            }

            const res = await TauriBridge.mineBreakTile(this.depthLevel, t);
            this.showToast(res.message, 3200);
            if (!res.success) return;

            SoundFX.playAction(t === 10 || t === 13 ? 'complete' : 'mine');
            this.cameras.main.shake(75, 0.0032);
            this.nodeHp.delete(idx);
            this.nodeMaxHp.delete(idx);
            this.grid[idx] = res.revealed_ladder ? 9 : 0;
            this.redrawCave();
            this.redrawFog();
            this.drawHoverReticle();

            this.spawnChips(wp.x, wp.y, 11, t >= 6 ? 0x38bdf8 : t === 5 ? 0xfacc15 : t === 12 ? 0x2dd4bf : 0x9ca3af);
            if (res.popup_text) {
                this.spawnPopup(wp.x, wp.y - 10, res.popup_text, '#fef08a');
            }
        }
    }

    private async placeCaveTorch() {
        if (this.isTransitioning) return;
        const idx = this.gridY * this.roomW + this.gridX;
        if (this.grid[idx] !== 0) {
            this.showToast('🔥 Pindah ke lantai gua kosong untuk memasang Obor!', 2200);
            return;
        }
        const res = await TauriBridge.mineUseItem('torch');
        this.showToast(res.message, 2600);
        if (!res.success) return;

        SoundFX.playAction('place');
        this.grid[idx] = 15;
        this.revealAround(this.gridX, this.gridY, 5.5);
        this.redrawCave();
        this.redrawFog();
        const wp = this.cellToWorld(this.gridX, this.gridY);
        this.spawnPopup(wp.x, wp.y - 12, res.popup_text, '#fdba74');
    }

    private async dropMiningBomb() {
        if (this.isTransitioning) return;
        const res = await TauriBridge.mineUseItem('bomb');
        this.showToast(res.message, 2400);
        if (!res.success) return;

        SoundFX.playAction('place');
        const wp = this.cellToWorld(this.gridX, this.gridY);
        const gfx = this.add.graphics().setDepth(240);
        const halo = this.add
            .image(wp.x, wp.y, 'soft_light_halo')
            .setDisplaySize(90, 90)
            .setTint(0xf97316)
            .setAlpha(0.45)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(819);
        this.bombs.push({ gx: this.gridX, gy: this.gridY, timerMs: 1400, gfx, halo });
    }

    private async detonateBomb(b: ActiveBomb) {
        b.gfx.destroy();
        b.halo.destroy();
        const center = this.cellToWorld(b.gx, b.gy);
        SoundFX.playAction('complete');
        this.cameras.main.shake(220, 0.011);

        // Fiery explosion ring + sparks
        const ring = this.add.circle(center.x, center.y, 12, 0xfb923c, 0.7).setDepth(860);
        this.tweens.add({
            targets: ring,
            scale: 4.5,
            alpha: 0,
            duration: 340,
            onComplete: () => ring.destroy(),
        });
        this.spawnChips(center.x, center.y, 22, 0xf97316);
        this.spawnChips(center.x, center.y, 12, 0xfef08a);

        // Shatter all rocks/ores/crates/geodes in 3x3 radius!
        let brokenCount = 0;
        let ladderFound = false;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = b.gx + dx;
                const ny = b.gy + dy;
                if (nx <= 0 || nx >= this.roomW - 1 || ny <= 0 || ny >= this.roomH - 1) continue;
                const idx = ny * this.roomW + nx;
                const t = this.grid[idx];
                if ((t >= 2 && t <= 7) || t === 11 || t === 13) {
                    const res = await TauriBridge.mineBreakTile(this.depthLevel, t);
                    if (res.success) {
                        brokenCount++;
                        this.nodeHp.delete(idx);
                        this.nodeMaxHp.delete(idx);
                        this.grid[idx] = res.revealed_ladder ? 9 : 0;
                        if (res.revealed_ladder) ladderFound = true;
                    }
                }
            }
        }

        // Damage nearby cave monsters heavily!
        for (const m of [...this.monsters]) {
            if (Math.hypot(m.x - center.x, m.y - center.y) <= 78) {
                this.damageMonster(m, 35);
            }
        }

        this.revealAround(b.gx, b.gy, 6.0);
        this.redrawCave();
        this.redrawFog();
        this.showToast(
            ladderFound
                ? `💥 BOOM! ${brokenCount} bongkahan hancur & 🕳️ Tangga ke Lt.${this.depthLevel + 1} terbuka!`
                : `💥 BOOM! Bom meledakkan ${brokenCount} bongkahan mineral & batu di sekitarnya!`,
            3200
        );
    }

    private async eatCaveMushroom() {
        const res = await TauriBridge.mineCombatAction('eat_mushroom', this.depthLevel, 0);
        this.playerHp = res.player_hp;
        this.playerMaxHp = res.player_max_hp;
        this.updateHpBadge();
        this.showToast(res.message, 2600);
        if (res.success) {
            SoundFX.playAction('eat');
            this.spawnPopup(this.playerSprite.x, this.playerSprite.y - 32, res.popup_text, '#5eead4');
        }
    }

    private spawnChips(wx: number, wy: number, count: number, color: number) {
        for (let i = 0; i < count; i++) {
            const p = this.add.rectangle(wx, wy, 3, 3, color).setDepth(850);
            this.tweens.add({
                targets: p,
                x: wx + Phaser.Math.Between(-24, 24),
                y: wy + Phaser.Math.Between(-26, 18),
                alpha: 0,
                duration: 380 + Math.random() * 140,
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
            duration: 900,
            onComplete: () => pop.destroy(),
        });
    }

    private tryUseLadderUnderOrFacing() {
        const under = this.grid[this.gridY * this.roomW + this.gridX] ?? 0;
        const fc = this.getFacingCell();
        const facing = (fc.x >= 0 && fc.x < this.roomW && fc.y >= 0 && fc.y < this.roomH)
            ? (this.grid[fc.y * this.roomW + fc.x] ?? 0)
            : 0;
        if (under === 8 || facing === 8) this.climbUp();
        else if (under === 9 || facing === 9) this.descendNextFloor();
    }

    private jumpToDepth(targetDepth: number) {
        if (this.isTransitioning) return;
        SoundFX.playAction('mine');
        this.cameras.main.fadeOut(140, 0, 0, 0);
        this.time.delayedCall(150, async () => {
            await this.loadDepth(targetDepth);
            this.cameras.main.fadeIn(140, 0, 0, 0);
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
        this.cameras.main.fadeOut(160, 0, 0, 0);
        this.time.delayedCall(170, () => {
            this.scene.stop('MineScene');
            this.scene.resume('WorldScene');
            const ws = this.scene.get('WorldScene') as any;
            if (ws?.cameras?.main) ws.cameras.main.fadeIn(160, 0, 0, 0);
            if (ws?.gameUI) ws.gameUI.setVisible(true);
        });
    }

    private updateMonsters(delta: number, time: number) {
        const dt = delta / 1000;
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const px = this.playerSprite.x;
        const py = this.playerSprite.y - 12;

        if (this.playerInvulnMs > 0) {
            this.playerInvulnMs = Math.max(0, this.playerInvulnMs - delta);
            this.playerSprite.setAlpha(this.playerInvulnMs > 0 && Math.floor(time / 80) % 2 === 0 ? 0.45 : 1);
        }

        for (const m of this.monsters) {
            if (m.hitFlashMs > 0) m.hitFlashMs = Math.max(0, m.hitFlashMs - delta);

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
                // Chase player
                const spd = 44 * m.speed;
                vx = (dx / Math.max(1, dist)) * spd;
                vy = (dy / Math.max(1, dist)) * spd;
            } else {
                // Calm cave patrol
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
            const ngx = Math.floor((nx - ox) / this.TILE);
            const ngy = Math.floor((ny - oy) / this.TILE);
            if (ngx > 0 && ngx < this.roomW - 1 && ngy > 0 && ngy < this.roomH - 1) {
                const tile = this.grid[ngy * this.roomW + ngx];
                if (tile === 0 || tile === 8 || tile === 9 || tile === 15 || m.kind === 'cave_bat') {
                    m.x = nx;
                    m.y = ny;
                } else {
                    m.patrolAngle += Math.PI * 0.7;
                }
            }

            // Contact damage against player
            if (dist < 19 && this.playerInvulnMs <= 0 && !this.isTransitioning) {
                this.playerInvulnMs = 1150;
                this.cameras.main.shake(120, 0.006);
                TauriBridge.mineCombatAction('player_hit', this.depthLevel, m.damage).then((res) => {
                    this.playerHp = res.player_hp;
                    this.playerMaxHp = res.player_max_hp;
                    this.updateHpBadge();
                    if (res.message) this.showToast(res.message, 2800);
                    if (res.popup_text) this.spawnPopup(this.playerSprite.x, this.playerSprite.y - 34, res.popup_text, '#f87171');
                    if (res.fainted) {
                        this.time.delayedCall(600, () => this.exitToSurface());
                    }
                }).catch(() => {});
            }

            // Draw expressive pixel creature + mini HP bar
            m.gfx.clear();
            const bob = Math.sin(time * 0.009 + m.x * 0.1) * 2.5;
            const flash = m.hitFlashMs > 0;
            if (m.kind === 'cave_bat') {
                const wing = Math.sin(time * 0.022 + m.y) * 5;
                m.gfx.fillStyle(flash ? 0xffffff : 0x3b2f4a, 1);
                m.gfx.fillEllipse(m.x, m.y + bob, 14, 10);
                m.gfx.fillTriangle(m.x - 5, m.y + bob, m.x - 16, m.y - 4 + wing, m.x - 10, m.y + 6 + bob);
                m.gfx.fillTriangle(m.x + 5, m.y + bob, m.x + 16, m.y - 4 + wing, m.x + 10, m.y + 6 + bob);
                m.gfx.fillStyle(0xf87171, 1);
                m.gfx.fillCircle(m.x - 3, m.y - 1 + bob, 1.5);
                m.gfx.fillCircle(m.x + 3, m.y - 1 + bob, 1.5);
            } else {
                const bodyCol =
                    flash ? 0xffffff :
                    m.kind === 'magma_slime' ? 0xf97316 :
                    m.kind === 'frost_slime' ? 0x38bdf8 :
                    m.kind === 'shadow_slime' ? 0xa855f7 :
                    0x22c55e;
                m.gfx.fillStyle(0x000000, 0.35);
                m.gfx.fillEllipse(m.x, m.y + 7, 18, 7);
                m.gfx.fillStyle(bodyCol, 0.94);
                m.gfx.fillEllipse(m.x, m.y + bob * 0.6, 18, 14 - bob * 0.3);
                m.gfx.fillStyle(0xffffff, 0.35);
                m.gfx.fillEllipse(m.x - 4, m.y - 3 + bob * 0.6, 6, 3.5);
                m.gfx.fillStyle(0x0f172a, 1);
                m.gfx.fillCircle(m.x - 3.5, m.y + bob * 0.6, 1.6);
                m.gfx.fillCircle(m.x + 3.5, m.y + bob * 0.6, 1.6);
            }

            m.hpBar.clear();
            if (m.hp < m.maxHp) {
                const ratio = Math.max(0, m.hp / m.maxHp);
                m.hpBar.fillStyle(0x09090b, 0.85);
                m.hpBar.fillRect(m.x - 11, m.y - 15, 22, 4);
                m.hpBar.fillStyle(0xef4444, 1);
                m.hpBar.fillRect(m.x - 10, m.y - 14, 20 * ratio, 2);
            }
        }
    }

    private updateBombs(delta: number, time: number) {
        const toExplode: ActiveBomb[] = [];
        for (const b of this.bombs) {
            b.timerMs -= delta;
            const wp = this.cellToWorld(b.gx, b.gy);
            const blink = Math.floor(time / 110) % 2 === 0;
            b.gfx.clear();
            b.gfx.fillStyle(blink ? 0xef4444 : 0x1e293b, 1);
            b.gfx.fillCircle(wp.x, wp.y + 2, 7.5);
            b.gfx.lineStyle(1.5, 0xfef08a, 1);
            b.gfx.strokeCircle(wp.x, wp.y + 2, 7.5);
            b.gfx.fillStyle(0xfef08a, 1);
            b.gfx.fillCircle(wp.x + 4, wp.y - 6, blink ? 3 : 1.8);
            b.halo.setAlpha(blink ? 0.65 : 0.25);
            if (b.timerMs <= 0) toExplode.push(b);
        }
        if (toExplode.length > 0) {
            this.bombs = this.bombs.filter((b) => !toExplode.includes(b));
            for (const b of toExplode) {
                void this.detonateBomb(b);
            }
        }
    }

    update(time: number, delta: number) {
        // Soft breathing lantern flicker
        this.playerLantern.setAlpha(0.42 + Math.sin(time * 0.0055) * 0.05);

        // Animate floating cave spores / embers
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const dt = delta / 1000;
        for (const s of this.ambientSpores) {
            s.img.x += s.vx * dt;
            s.img.y += s.vy * dt;
            s.img.setAlpha(0.22 + (Math.sin(time * 0.003 + s.phase) + 1) * 0.22);
            if (s.img.x < ox) s.img.x = ox + this.roomW * this.TILE;
            if (s.img.x > ox + this.roomW * this.TILE) s.img.x = ox;
            if (s.img.y < oy) s.img.y = oy + this.roomH * this.TILE;
            if (s.img.y > oy + this.roomH * this.TILE) s.img.y = oy;
        }

        if (!this.isTransitioning) {
            this.updateMonsters(delta, time);
            this.updateBombs(delta, time);
        }

        if (this.isTransitioning || this.isMoving) return;
        if (this.moveCooldown > 0) {
            this.moveCooldown -= delta;
            return;
        }

        let dx = 0;
        let dy = 0;
        let dir: 'north' | 'south' | 'east' | 'west' | null = null;
        if (this.nativeHeldDirs.has('north') || this.moveKeys?.w?.isDown || this.moveKeys?.up?.isDown) {
            dy = -1;
            dir = 'north';
        } else if (this.nativeHeldDirs.has('south') || this.moveKeys?.s?.isDown || this.moveKeys?.down?.isDown) {
            dy = 1;
            dir = 'south';
        } else if (this.nativeHeldDirs.has('west') || this.moveKeys?.a?.isDown || this.moveKeys?.left?.isDown) {
            dx = -1;
            dir = 'west';
        } else if (this.nativeHeldDirs.has('east') || this.moveKeys?.d?.isDown || this.moveKeys?.right?.isDown) {
            dx = 1;
            dir = 'east';
        }
        if (!dir) return;

        this.facingDir = dir;
        const idleFrame = dir === 'south' ? 0 : dir === 'west' ? 4 : dir === 'east' ? 8 : 12;
        const walkFrame = idleFrame + 1;

        const nx = this.gridX + dx;
        const ny = this.gridY + dy;
        if (nx < 0 || nx >= this.roomW || ny < 0 || ny >= this.roomH) {
            this.playerSprite.setFrame(idleFrame);
            return;
        }
        const targetTile = this.grid[ny * this.roomW + nx] ?? 1;
        // Walkable: 0=floor, 8=ladder_up, 9=ladder_down, 15=torch
        if (targetTile !== 0 && targetTile !== 8 && targetTile !== 9 && targetTile !== 15) {
            this.playerSprite.setFrame(idleFrame);
            return;
        }

        this.gridX = nx;
        this.gridY = ny;
        this.isMoving = true;
        this.moveCooldown = 125;

        const tx = ox + nx * this.TILE + 16;
        const ty = oy + ny * this.TILE + 30;
        this.playerSprite.setFrame(walkFrame).setDepth(200 + ny);

        this.tweens.add({
            targets: this.playerSprite,
            x: tx,
            y: ty,
            duration: 120,
            onUpdate: () => {
                this.playerLantern.setPosition(this.playerSprite.x, this.playerSprite.y - 12);
            },
            onComplete: () => {
                this.isMoving = false;
                this.playerSprite.setFrame(idleFrame);
                this.revealAround(this.gridX, this.gridY, 5.5);
                this.redrawFog();
                this.drawHoverReticle();
                // Auto-prompt when standing directly on a ladder
                if (targetTile === 9) {
                    this.showToast(`🕳️ Tangga ke Lantai ${this.depthLevel + 1} — Tekan [F]/[G] atau Klik Kanan untuk turun!`, 2400);
                } else if (targetTile === 8) {
                    this.showToast(
                        this.depthLevel === 1
                            ? '🪜 Tangga ke Permukaan — Tekan [F]/[ESC] atau Klik Kanan untuk naik!'
                            : `🪜 Tangga ke Lantai ${this.depthLevel - 1} — Tekan [F] atau Klik Kanan untuk naik!`,
                        2400
                    );
                }
            },
        });
    }
}
