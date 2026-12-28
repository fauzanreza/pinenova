import * as Phaser from 'phaser';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

/**
 * InteriorScene — Stardew Valley / Pokémon / Harvest Moon style house interior!
 * Surrounded by a clean black void (#08080c) with warm wooden interior room,
 * bed (sleep until morning!), fireplace, bookshelf, wooden table, and exit mat.
 */
export class InteriorScene extends Phaser.Scene {
    private playerSprite!: Phaser.GameObjects.Sprite;
    private skinKey: string = 'skin_farmer';
    private houseName: string = 'Rumah Warga';

    private readonly TILE = 32;
    private readonly ROOM_W = 10;
    private readonly ROOM_H = 8;

    private gridX = 5;
    private gridY = 6;
    private facing = 'north';
    private moveCooldown = 0;
    private isMoving = false;
    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private interactKey!: Phaser.Input.Keyboard.Key;

    private hintBox!: HTMLDivElement;
    private toastBox!: HTMLDivElement;
    private toastTimer: number | null = null;
    private isExiting = false;

    constructor() {
        super({ key: 'InteriorScene' });
    }

    init(data: { houseName?: string }) {
        this.houseName = data?.houseName || 'Rumah Warga';
        this.gridX = 5;
        this.gridY = 6;
        this.facing = 'north';
        this.isMoving = false;
        this.isExiting = false;
    }

    create() {
        this.cameras.main.setBackgroundColor('#08080c');
        this.cameras.main.fadeIn(220, 0, 0, 0);

        const chosen = getSelectedSkinId();
        this.skinKey = this.textures.exists(chosen) ? chosen : 'player_sprite';

        const roomPxW = this.ROOM_W * this.TILE;
        const roomPxH = this.ROOM_H * this.TILE;
        const ox = -roomPxW / 2;
        const oy = -roomPxH / 2;

        // 1. Cozy Wooden Floor + Top Timber Wall
        for (let y = 0; y < this.ROOM_H; y++) {
            for (let x = 0; x < this.ROOM_W; x++) {
                const px = ox + x * this.TILE;
                const py = oy + y * this.TILE;
                const key = y === 0 ? 'terrain_wall' : 'terrain_floor';
                this.add.image(px, py, key).setOrigin(0, 0).setDepth(-100);
            }
        }

        // Room dark border frame
        const border = this.add.graphics();
        border.lineStyle(4, 0x2b180c, 1);
        border.strokeRect(ox - 2, oy - 2, roomPxW + 4, roomPxH + 4);
        border.setDepth(500);

        // Cozy red rug in center
        const rug = this.add.rectangle(ox + 5 * this.TILE, oy + 4.3 * this.TILE, 96, 56, 0x9c3238, 0.9);
        rug.setStrokeStyle(3, 0xe8c468);
        rug.setDepth(-50);

        // Welcome mat exit door at (5, 7)
        const exitMat = this.add.rectangle(ox + 5 * this.TILE + 16, oy + 7 * this.TILE + 22, 30, 14, 0xd49a52);
        exitMat.setStrokeStyle(2, 0x4b2d18);
        exitMat.setDepth(-40);

        // 2. Interior Furniture (Bed at (1,1..2), Fireplace at (4..5,1), Bookshelf at (8,1), Table at (7..8,4))
        this.add.image(ox + 1.5 * this.TILE, oy + 2.4 * this.TILE, 'interior_bed').setOrigin(0.5, 1).setDepth(20);
        this.add.image(ox + 5 * this.TILE, oy + 1.8 * this.TILE, 'interior_fireplace').setOrigin(0.5, 1).setDepth(20);
        this.add.image(ox + 8.3 * this.TILE, oy + 1.8 * this.TILE, 'interior_bookshelf').setOrigin(0.5, 1).setDepth(20);
        this.add.image(ox + 7.5 * this.TILE, oy + 4.8 * this.TILE, 'interior_table').setOrigin(0.5, 1).setDepth(40);

        // House title floating quietly above room
        this.add.text(0, oy - 16, `🏠 ${this.houseName}`, {
            fontSize: '11px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe39b',
            stroke: '#000000',
            strokeThickness: 2,
        }).setOrigin(0.5, 1).setDepth(600);

        // 3. Player inside the room
        this.playerSprite = this.add.sprite(
            ox + this.gridX * this.TILE + 16,
            oy + this.gridY * this.TILE + 32,
            this.skinKey,
            12
        ).setOrigin(0.5, 0.92).setDepth(this.gridY * 10);

        // Camera centered on the cozy room with crisp pixel zoom
        this.cameras.main.centerOn(0, 0);
        this.cameras.main.setZoom(2.6);
        this.cameras.main.roundPixels = true;

        // 4. DOM Bottom-Right Context Hints & Toast
        this.createDomHints();

        // 5. Controls
        this.input.mouse?.disableContextMenu();
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            if (pointer.rightButtonDown()) this.handleInteract();
        });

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
            this.interactKey = this.input.keyboard.addKey(kc.F);
            this.input.keyboard.on('keydown-E', () => this.handleInteract());
            this.input.keyboard.on('keydown-ESC', () => this.exitToOverworld());
        }

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
            this.hintBox?.remove();
            this.toastBox?.remove();
        });

        this.updateContextHint();
    }

    private createDomHints() {
        this.hintBox = document.createElement('div');
        this.hintBox.style.cssText = `
            position:fixed; bottom:18px; right:18px; z-index:700;
            background:linear-gradient(180deg,#5c3a21 0%,#442916 100%);
            border:3px solid #2b180c; box-shadow:inset 0 0 0 2px #8c5a34,0 4px 12px rgba(0,0,0,0.55);
            border-radius:6px; padding:8px 12px; font-family:"Pixelify Sans",monospace;
            color:#fff6e5; font-size:13px; pointer-events:none;
        `;
        document.body.appendChild(this.hintBox);

        this.toastBox = document.createElement('div');
        this.toastBox.style.cssText = `
            position:fixed; bottom:90px; left:50%; transform:translateX(-50%); z-index:700;
            background:linear-gradient(180deg,#5c3a21 0%,#442916 100%);
            border:3px solid #2b180c; border-radius:6px; padding:8px 16px;
            font-family:"Pixelify Sans",monospace; color:#ffe6a8; font-size:14px;
            opacity:0; transition:opacity 0.2s ease; pointer-events:none;
        `;
        document.body.appendChild(this.toastBox);
    }

    private showToast(msg: string, ms = 3200) {
        this.toastBox.textContent = msg;
        this.toastBox.style.opacity = '1';
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
            this.toastBox.style.opacity = '0';
        }, ms);
    }

    private isBlocked(gx: number, gy: number): boolean {
        if (gx < 1 || gx >= this.ROOM_W - 1 || gy < 1 || gy >= this.ROOM_H) return true;
        // Furniture footprints: bed (1,1..2), fireplace (4..5,1), bookshelf (8,1), table (7..8,4)
        if (gx === 1 && (gy === 1 || gy === 2)) return true;
        if ((gx === 4 || gx === 5) && gy === 1) return true;
        if (gx === 8 && gy === 1) return true;
        if ((gx === 7 || gx === 8) && gy === 4) return true;
        return false;
    }

    private updateContextHint() {
        const lines: string[] = [];
        const nearBed = this.gridX <= 2 && this.gridY <= 3;
        const nearFireplace = this.gridX >= 3 && this.gridX <= 6 && this.gridY <= 2;
        const nearShelf = this.gridX >= 7 && this.gridY <= 2;
        const nearExit = this.gridX === 5 && this.gridY >= 6;

        if (nearBed) lines.push('🛏️ [Klik Kanan / F] Tidur sampai Pagi (+100% Nyawa & Cuaca Baru)');
        if (nearFireplace) lines.push('🔥 [Klik Kanan / F] Hangatkan diri di Perapian');
        if (nearShelf) lines.push('📚 [Klik Kanan / F] Baca Buku Resep Desa');
        if (nearExit) lines.push('🚪 [Jalan ke Keset / ESC] Keluar ke Desa');
        if (lines.length === 0) lines.push('🏠 [WASD] Jalan • [ESC] Keluar ke Desa');

        this.hintBox.innerHTML = lines.join('<br/>');
    }

    private async handleInteract() {
        if (this.isExiting) return;
        if (this.gridX <= 2 && this.gridY <= 3) {
            try {
                const res = await TauriBridge.sleepUntilMorning();
                SoundFX.playAction('eat');
                this.cameras.main.fadeOut(280, 0, 0, 0);
                this.time.delayedCall(320, () => {
                    this.cameras.main.fadeIn(350, 0, 0, 0);
                    this.showToast(res.message, 4600);
                });
            } catch (err) {
                console.error(err);
            }
            return;
        }
        if (this.gridX >= 3 && this.gridX <= 6 && this.gridY <= 2) {
            this.showToast('🔥 Perapian terasa hangat dan nyaman sekali!');
            return;
        }
        if (this.gridX >= 7 && this.gridY <= 2) {
            this.showToast('📚 "Tips Desa: Hujan otomatis menyiram semua tanaman, dan hadiah favorit memberi +1 Hati penuh!"', 4500);
            return;
        }
        if (this.gridX === 5 && this.gridY >= 6) {
            this.exitToOverworld();
        }
    }

    private exitToOverworld() {
        if (this.isExiting) return;
        this.isExiting = true;
        this.cameras.main.fadeOut(180, 0, 0, 0);
        this.time.delayedCall(190, () => {
            this.scene.resume('WorldScene');
            this.scene.stop();
        });
    }

    update(_time: number, delta: number) {
        if (this.isExiting || !this.moveKeys) return;

        if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
            this.handleInteract();
        }

        this.moveCooldown = Math.max(0, this.moveCooldown - delta);
        if (this.moveCooldown > 0 || this.isMoving) return;

        let dx = 0;
        let dy = 0;
        let dir = '';
        if (this.moveKeys.w.isDown || this.moveKeys.up.isDown) { dy = -1; dir = 'north'; }
        else if (this.moveKeys.s.isDown || this.moveKeys.down.isDown) { dy = 1; dir = 'south'; }
        else if (this.moveKeys.a.isDown || this.moveKeys.left.isDown) { dx = -1; dir = 'west'; }
        else if (this.moveKeys.d.isDown || this.moveKeys.right.isDown) { dx = 1; dir = 'east'; }

        if (!dir) return;

        this.facing = dir;
        const nx = this.gridX + dx;
        const ny = this.gridY + dy;

        // Stepping onto exit mat (5, 7) walks smoothly back out to the overworld!
        if (nx === 5 && ny === 7) {
            this.exitToOverworld();
            return;
        }

        const idleFrame = dir === 'south' ? 0 : dir === 'west' ? 4 : dir === 'east' ? 8 : 12;
        if (this.isBlocked(nx, ny)) {
            this.playerSprite.setFrame(idleFrame);
            this.moveCooldown = 120;
            this.updateContextHint();
            return;
        }

        this.gridX = nx;
        this.gridY = ny;
        this.isMoving = true;
        this.moveCooldown = 155;

        const ox = -(this.ROOM_W * this.TILE) / 2;
        const oy = -(this.ROOM_H * this.TILE) / 2;
        const animKey = `${this.skinKey}_walk_${dir}`;
        if (this.anims.exists(animKey)) {
            this.playerSprite.play(animKey, true);
        }

        this.tweens.add({
            targets: this.playerSprite,
            x: ox + nx * this.TILE + 16,
            y: oy + ny * this.TILE + 32,
            duration: 155,
            ease: 'Linear',
            onComplete: () => {
                this.isMoving = false;
                this.playerSprite.setDepth(this.gridY * 10);
                this.playerSprite.stop();
                this.playerSprite.setFrame(idleFrame);
                this.updateContextHint();
            },
        });
    }
}
