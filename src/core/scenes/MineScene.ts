import * as Phaser from 'phaser';
import { LivingAtmosphere } from '../rendering/LivingAtmosphere';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { MineFloorData, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

/**
 * MineScene — O(1) Infinite-Depth Underground Cave & Mining Scene!
 * - Every floor (Lantai 1 .. ∞) is generated deterministically in O(1) from `(world_seed, depth)`
 *   with zero memory retention for unvisited floors.
 * - Soft radial-gradient lantern lighting around the player + glowing crystal veins!
 * - Mine Stone, Coal, Iron, Gold (L5+), Diamond (L10+), Aether Crystal (L20+) & Cave Chests.
 */
export class MineScene extends Phaser.Scene {
    private readonly TILE = 32;
    private depthLevel = 1;
    private floor: MineFloorData | null = null;
    private grid: number[] = [];
    private roomW = 16;
    private roomH = 12;

    private gridX = 2;
    private gridY = 3;
    private facingDir: 'north' | 'south' | 'east' | 'west' = 'south';
    private skinKey = 'skin_farmer';

    private playerSprite!: Phaser.GameObjects.Sprite;
    private playerLantern!: Phaser.GameObjects.Image;
    private darkVeil!: Phaser.GameObjects.Rectangle;
    private tileGfx!: Phaser.GameObjects.Graphics;
    private crystalHalos: Phaser.GameObjects.Image[] = [];
    private titleText!: Phaser.GameObjects.Text;

    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private nativeHeldDirs: Set<string> = new Set();
    private moveCooldown = 0;
    private isMoving = false;
    private isTransitioning = false;

    private barEl: HTMLDivElement | null = null;
    private toastEl: HTMLDivElement | null = null;
    private toastTimer: number | null = null;

    constructor() {
        super({ key: 'MineScene' });
    }

    init(data?: { depth?: number }) {
        this.depthLevel = Math.max(1, data?.depth || 1);
        this.isMoving = false;
        this.isTransitioning = false;
        this.moveCooldown = 0;
        this.nativeHeldDirs.clear();
    }

    async create() {
        this.cameras.main.setBackgroundColor('#08070c');
        const sel = getSelectedSkinId();
        this.skinKey = this.textures.exists(sel) ? sel : 'player_sprite';
        LivingAtmosphere.ensureSoftHaloTexture(this);

        this.tileGfx = this.add.graphics().setDepth(10);

        this.playerSprite = this.add
            .sprite(0, 0, this.skinKey, 0)
            .setOrigin(0.5, 0.92)
            .setDepth(200);

        // Ambient underground darkness + soft radial player lantern!
        this.darkVeil = this.add
            .rectangle(0, 0, 2400, 1800, 0x060712, 0.42)
            .setOrigin(0.5)
            .setDepth(800);

        this.playerLantern = this.add
            .image(0, 0, 'soft_light_halo')
            .setDisplaySize(230, 230)
            .setTint(0xffcf87)
            .setAlpha(0.52)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(820);

        this.titleText = this.add
            .text(0, -(this.roomH * this.TILE) / 2 - 14, '', {
                fontSize: '12px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                stroke: '#000000',
                strokeThickness: 3,
                resolution: 3,
            })
            .setOrigin(0.5, 1)
            .setDepth(900);

        this.cameras.main.centerOn(0, 0);
        this.cameras.main.setZoom(2.15);
        this.cameras.main.roundPixels = true;

        this.createMineHud();
        this.setupControls();

        await this.loadDepth(this.depthLevel);
    }

    private setupControls() {
        this.input.mouse?.disableContextMenu();
        this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            const t = ptr.event?.target as HTMLElement | null;
            if (t && t.closest && (t.closest('#pinenova-hud') || t.closest('#pn-mine-bar'))) return;
            if (ptr.rightButtonDown()) {
                this.tryUseLadderUnderOrFacing();
            } else {
                this.mineFacingTile();
            }
        });

        // Native window keydown/keyup fallback so WASD & Arrows never freeze!
        const mapDir = (key: string): string | null => {
            const k = key.toLowerCase();
            if (k === 'w' || k === 'arrowup') return 'north';
            if (k === 's' || k === 'arrowdown') return 'south';
            if (k === 'd' || k === 'arrowright') return 'east';
            if (k === 'a' || k === 'arrowleft') return 'west';
            return null;
        };
        const onKD = (e: KeyboardEvent) => {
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
            this.input.keyboard.on('keydown-SPACE', () => this.mineFacingTile());
            this.input.keyboard.on('keydown-F', () => this.tryUseLadderUnderOrFacing());
            this.input.keyboard.on('keydown-P', () => this.tryUseLadderUnderOrFacing());
            this.input.keyboard.on('keydown-G', () => this.descendNextFloor());
            this.input.keyboard.on('keydown-U', () => this.exitToSurface());
            this.input.keyboard.on('keydown-ESC', () => this.exitToSurface());
        }

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            window.removeEventListener('keydown', onKD);
            window.removeEventListener('keyup', onKU);
            window.removeEventListener('blur', onBlur);
            if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
            this.barEl?.remove();
            this.toastEl?.remove();
        });
    }

    private createMineHud() {
        this.barEl = document.createElement('div');
        this.barEl.id = 'pn-mine-bar';
        this.barEl.style.cssText = `
            position:fixed; top:14px; left:50%; transform:translateX(-50%); z-index:740;
            background:linear-gradient(180deg,#2a2136 0%,#171221 100%);
            border:3px solid #cbd5e1; border-radius:8px; padding:7px 14px;
            font-family:"Pixelify Sans",monospace; color:#f8fafc;
            display:flex; align-items:center; gap:10px; box-shadow:0 6px 20px rgba(0,0,0,0.65);
        `;
        const mkBtn = (label: string, bg: string, fn: () => void) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.style.cssText = `background:${bg};border:2px solid #0f172a;color:#fff;font-family:"Pixelify Sans",monospace;font-size:12px;font-weight:700;padding:4px 10px;border-radius:5px;cursor:pointer;`;
            b.addEventListener('click', () => {
                b.blur();
                fn();
            });
            return b;
        };
        const info = document.createElement('span');
        info.id = 'pn-mine-info';
        info.style.fontSize = '13px';
        info.textContent = `⛏️ Lantai ${this.depthLevel}`;
        this.barEl.appendChild(info);
        this.barEl.appendChild(mkBtn('🕳️ Turun Lantai [G]', '#0284c7', () => this.descendNextFloor()));
        this.barEl.appendChild(mkBtn('🪜 Naik ke Permukaan [ESC]', '#b45309', () => this.exitToSurface()));
        document.body.appendChild(this.barEl);

        this.toastEl = document.createElement('div');
        this.toastEl.style.cssText = `
            position:fixed; bottom:96px; left:50%; transform:translateX(-50%); z-index:745;
            background:rgba(15,23,42,0.92); border:2px solid #38bdf8; border-radius:7px;
            padding:6px 14px; font-family:"Pixelify Sans",monospace; font-size:13px;
            color:#e0f2fe; pointer-events:none; display:none;
        `;
        document.body.appendChild(this.toastEl);
    }

    private showToast(msg: string, ms = 3000) {
        if (!this.toastEl) return;
        this.toastEl.textContent = msg;
        this.toastEl.style.display = 'block';
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
            if (this.toastEl) this.toastEl.style.display = 'none';
        }, ms);
    }

    private async loadDepth(depth: number) {
        this.isTransitioning = true;
        this.depthLevel = Math.max(1, depth);
        const data = await TauriBridge.getMineFloor(this.depthLevel);
        this.floor = data;
        this.roomW = data.width;
        this.roomH = data.height;
        this.grid = [...data.grid];
        this.gridX = data.spawn_x;
        this.gridY = data.spawn_y;
        this.facingDir = 'south';

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const px = ox + this.gridX * this.TILE + 16;
        const py = oy + this.gridY * this.TILE + 30;
        this.playerSprite.setPosition(px, py).setFrame(0).setDepth(200 + this.gridY);
        this.playerLantern.setPosition(px, py - 12);

        this.titleText.setText(`⛏️ Gua Tambang — Lantai ${data.depth} • ${data.zone_name}  (Klik Kiri/Spasi: Tambang • [G]/🕳️: Turun • [ESC]: Keluar)`);
        const infoEl = this.barEl?.querySelector('#pn-mine-info');
        if (infoEl) infoEl.textContent = `⛏️ Lantai ${data.depth} • ${data.zone_name}`;

        // Deeper caves get subtly richer mysterious darkness
        const veilAlpha = Math.min(0.58, 0.36 + this.depthLevel * 0.01);
        this.darkVeil.setAlpha(veilAlpha);

        this.redrawCave();
        this.isTransitioning = false;
    }

    private redrawCave() {
        this.tileGfx.clear();
        for (const h of this.crystalHalos) h.destroy();
        this.crystalHalos = [];

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;

        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const t = this.grid[y * this.roomW + x] ?? 0;
                const tx = ox + x * this.TILE;
                const ty = oy + y * this.TILE;

                // Cave stone floor
                const checker = (x + y) % 2 === 0 ? 0x262330 : 0x221f2b;
                this.tileGfx.fillStyle(checker, 1);
                this.tileGfx.fillRect(tx, ty, this.TILE, this.TILE);

                if (t === 1) {
                    // Solid cave wall
                    this.tileGfx.fillStyle(0x14121a, 1);
                    this.tileGfx.fillRect(tx, ty, this.TILE, this.TILE);
                    this.tileGfx.fillStyle(0x353144, 1);
                    this.tileGfx.fillRect(tx + 2, ty + 2, this.TILE - 4, this.TILE - 8);
                } else if (t >= 2 && t <= 7) {
                    // Breakable rock / mineral ore node!
                    this.tileGfx.fillStyle(0x4b5563, 1);
                    this.tileGfx.fillRoundedRect(tx + 4, ty + 6, 24, 21, 5);
                    this.tileGfx.fillStyle(0x6b7280, 1);
                    this.tileGfx.fillRoundedRect(tx + 6, ty + 7, 19, 15, 4);

                    if (t > 2) {
                        const oreColor =
                            t === 3 ? 0x111827 : // Coal
                            t === 4 ? 0xd97706 : // Iron/Copper-flecked ore
                            t === 5 ? 0xfacc15 : // Gold
                            t === 6 ? 0x38bdf8 : // Diamond
                            0xc084fc;            // Aether Crystal
                        this.tileGfx.fillStyle(oreColor, 1);
                        this.tileGfx.fillRect(tx + 9, ty + 10, 5, 5);
                        this.tileGfx.fillRect(tx + 17, ty + 14, 5, 5);
                        this.tileGfx.fillRect(tx + 12, ty + 18, 4, 4);

                        if (t >= 5) {
                            const glow = this.add
                                .image(tx + 16, ty + 16, 'soft_light_halo')
                                .setDisplaySize(68, 68)
                                .setTint(oreColor)
                                .setAlpha(0.28)
                                .setBlendMode(Phaser.BlendModes.ADD)
                                .setDepth(815);
                            this.crystalHalos.push(glow);
                        }
                    }
                } else if (t === 8) {
                    // Ladder Up
                    this.tileGfx.fillStyle(0x78350f, 1);
                    this.tileGfx.fillRect(tx + 8, ty + 4, 3, 24);
                    this.tileGfx.fillRect(tx + 21, ty + 4, 3, 24);
                    this.tileGfx.fillStyle(0xd97706, 1);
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
                    // Cave Treasure Chest
                    this.tileGfx.fillStyle(0x92400e, 1);
                    this.tileGfx.fillRoundedRect(tx + 6, ty + 9, 20, 16, 3);
                    this.tileGfx.fillStyle(0xfacc15, 1);
                    this.tileGfx.fillRect(tx + 6, ty + 15, 20, 2);
                    this.tileGfx.fillRect(tx + 14, ty + 14, 4, 5);
                }
            }
        }
    }

    private getFacingCell(): { x: number; y: number } {
        const d =
            this.facingDir === 'north' ? [0, -1] :
            this.facingDir === 'south' ? [0, 1] :
            this.facingDir === 'east' ? [1, 0] : [-1, 0];
        return { x: this.gridX + d[0], y: this.gridY + d[1] };
    }

    private async mineFacingTile() {
        if (this.isTransitioning) return;
        const { x, y } = this.getFacingCell();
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
        if ((t >= 2 && t <= 7) || t === 10) {
            const res = await TauriBridge.mineBreakTile(this.depthLevel, t);
            this.showToast(res.message, 3200);
            if (!res.success) return;

            SoundFX.playAction(t === 10 ? 'complete' : 'mine');
            this.grid[idx] = res.revealed_ladder ? 9 : 0;
            this.redrawCave();

            // Juicy rock/crystal shatter particles + floating popup!
            const ox = -(this.roomW * this.TILE) / 2 + x * this.TILE + 16;
            const oy = -(this.roomH * this.TILE) / 2 + y * this.TILE + 16;
            for (let i = 0; i < 10; i++) {
                const p = this.add.rectangle(ox, oy, 3, 3, t >= 6 ? 0x38bdf8 : t === 5 ? 0xfacc15 : 0x9ca3af).setDepth(850);
                this.tweens.add({
                    targets: p,
                    x: ox + Phaser.Math.Between(-20, 20),
                    y: oy + Phaser.Math.Between(-22, 16),
                    alpha: 0,
                    duration: 420,
                    onComplete: () => p.destroy(),
                });
            }
            if (res.popup_text) {
                const pop = this.add.text(ox, oy - 8, res.popup_text, {
                    fontSize: '11px',
                    fontFamily: '"Pixelify Sans", monospace',
                    color: '#fef08a',
                    stroke: '#000000',
                    strokeThickness: 3,
                    resolution: 3,
                }).setOrigin(0.5).setDepth(920);
                this.tweens.add({
                    targets: pop,
                    y: oy - 30,
                    alpha: 0,
                    duration: 950,
                    onComplete: () => pop.destroy(),
                });
            }
        }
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

    private descendNextFloor() {
        if (this.isTransitioning) return;
        SoundFX.playAction('mine');
        this.cameras.main.fadeOut(150, 0, 0, 0);
        this.time.delayedCall(160, async () => {
            await this.loadDepth(this.depthLevel + 1);
            this.cameras.main.fadeIn(150, 0, 0, 0);
            this.showToast(`🕳️ Turun ke Gua Tambang Lantai ${this.depthLevel} (${this.floor?.zone_name})!`, 2800);
        });
    }

    private climbUp() {
        if (this.depthLevel > 1) {
            SoundFX.playAction('place');
            this.cameras.main.fadeOut(150, 0, 0, 0);
            this.time.delayedCall(160, async () => {
                await this.loadDepth(this.depthLevel - 1);
                this.cameras.main.fadeIn(150, 0, 0, 0);
            });
        } else {
            this.exitToSurface();
        }
    }

    private exitToSurface() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        SoundFX.playAction('place');
        this.cameras.main.fadeOut(180, 0, 0, 0);
        this.time.delayedCall(190, () => {
            this.scene.resume('WorldScene');
            this.scene.stop();
        });
    }

    update(_time: number, delta: number) {
        if (this.isTransitioning || !this.moveKeys || !this.floor) return;

        this.moveCooldown = Math.max(0, this.moveCooldown - delta);
        if (this.moveCooldown > 0 || this.isMoving) return;

        let dx = 0;
        let dy = 0;
        let dir: 'north' | 'south' | 'east' | 'west' | null = null;
        if (this.moveKeys.w.isDown || this.moveKeys.up.isDown || this.nativeHeldDirs.has('north')) { dy = -1; dir = 'north'; }
        else if (this.moveKeys.s.isDown || this.moveKeys.down.isDown || this.nativeHeldDirs.has('south')) { dy = 1; dir = 'south'; }
        else if (this.moveKeys.a.isDown || this.moveKeys.left.isDown || this.nativeHeldDirs.has('west')) { dx = -1; dir = 'west'; }
        else if (this.moveKeys.d.isDown || this.moveKeys.right.isDown || this.nativeHeldDirs.has('east')) { dx = 1; dir = 'east'; }

        if (!dir) return;
        this.facingDir = dir;
        const idleFrame = dir === 'south' ? 0 : dir === 'west' ? 4 : dir === 'east' ? 8 : 12;

        const nx = this.gridX + dx;
        const ny = this.gridY + dy;
        if (nx < 0 || nx >= this.roomW || ny < 0 || ny >= this.roomH) return;

        const targetTile = this.grid[ny * this.roomW + nx] ?? 1;
        // Solid walls (1), rocks/ores (2..7), and chests (10) block walking (must mine them first!)
        if (targetTile === 1 || (targetTile >= 2 && targetTile <= 7) || targetTile === 10) {
            this.playerSprite.setFrame(idleFrame);
            this.moveCooldown = 110;
            return;
        }

        this.gridX = nx;
        this.gridY = ny;
        this.isMoving = true;
        this.moveCooldown = 150;

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const tx = ox + nx * this.TILE + 16;
        const ty = oy + ny * this.TILE + 30;

        const animKey = `${this.skinKey}_walk_${dir}`;
        if (this.anims.exists(animKey)) {
            this.playerSprite.play(animKey, true);
        }

        this.tweens.add({
            targets: this.playerSprite,
            x: tx,
            y: ty,
            duration: 145,
            ease: 'Linear',
            onUpdate: () => {
                this.playerLantern.setPosition(this.playerSprite.x, this.playerSprite.y - 12);
            },
            onComplete: () => {
                this.isMoving = false;
                this.playerSprite.stop();
                this.playerSprite.setFrame(idleFrame);
                this.playerSprite.setDepth(200 + this.gridY);
                this.playerLantern.setPosition(this.playerSprite.x, this.playerSprite.y - 12);

                // Stepping onto Ladder Down automatically descends to next floor!
                if (targetTile === 9) {
                    this.descendNextFloor();
                }
            },
        });
    }
}
