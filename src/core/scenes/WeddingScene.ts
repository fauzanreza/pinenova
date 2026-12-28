import * as Phaser from 'phaser';
import { SoundFX } from '../utils/SoundFX';
import { getSelectedSkinId } from '../ui/SkinMenuUI';

interface WeddingData {
    partnerName: string;
    partnerSprite: string;
}

/**
 * WeddingScene — Heartwarming Stardew-style Animated Wedding Ceremony!
 * Triggered whenever the player marries a villager (in both Survival & Creative modes).
 * Features a flower-arch garden altar, red carpet aisle, cheering village guests,
 * aisle walk, ring exchange, wedding kiss, and a festive sakura + hearts fireworks shower!
 */
export class WeddingScene extends Phaser.Scene {
    private partnerName = 'Pasangan';
    private partnerSprite = 'npc_maya';
    private canExit = false;

    constructor() {
        super({ key: 'WeddingScene' });
    }

    init(data?: WeddingData) {
        this.partnerName = data?.partnerName || 'Pasangan';
        this.partnerSprite = data?.partnerSprite || 'npc_maya';
        this.canExit = false;
    }

    create() {
        const w = this.scale.width;
        const h = this.scale.height;
        const cx = w / 2;
        const cy = h / 2;

        // Warm romantic twilight sky + lush garden meadow
        this.add.rectangle(cx, cy, w, h, 0x1e2c1d).setDepth(0);

        const tileSize = 32;
        const cols = Math.ceil(w / tileSize) + 2;
        const rows = Math.ceil(h / tileSize) + 2;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const key = (r + c) % 3 === 0 ? 'terrain_grass_1' : 'terrain_grass_0';
                if (this.textures.exists(key)) {
                    this.add.image(c * tileSize, r * tileSize, key).setOrigin(0, 0).setDepth(1);
                }
            }
        }

        // Red & gold wedding aisle carpet leading up to the Flower Arch Altar
        const altarY = cy - 55;
        const aisleBottomY = cy + 165;
        const gfx = this.add.graphics().setDepth(10);

        // Golden border + crimson carpet
        gfx.fillStyle(0xf5c542, 1);
        gfx.fillRoundedRect(cx - 50, altarY - 26, 100, aisleBottomY - altarY + 46, 10);
        gfx.fillStyle(0xb82838, 1);
        gfx.fillRoundedRect(cx - 44, altarY - 20, 88, aisleBottomY - altarY + 34, 8);

        // Flower Arch Altar behind the couple
        gfx.lineStyle(10, 0x6b3e1f, 1);
        gfx.strokeCircle(cx, altarY - 8, 66);
        gfx.lineStyle(6, 0xff9ec4, 1);
        gfx.strokeCircle(cx, altarY - 8, 68);

        // Decorative blossoms & trees framing the ceremony
        const flowerOffsets = [
            [-75, -18], [75, -18], [-64, -52], [64, -52], [0, -76], [-36, -68], [36, -68],
            [-68, 30], [68, 30], [-68, 85], [68, 85], [-68, 140], [68, 140],
        ];
        for (const [ox, oy] of flowerOffsets) {
            if (this.textures.exists('flower_patch')) {
                this.add.image(cx + ox, altarY + oy, 'flower_patch').setScale(1.3).setDepth(15);
            }
        }
        for (const [tx, ty] of [[-190, -70], [190, -70], [-210, 80], [210, 80]]) {
            if (this.textures.exists('tree_cherry')) {
                this.add.image(cx + tx, altarY + ty, 'tree_cherry').setScale(1.5).setDepth(14);
            }
        }

        // Officiant (Kakek Oren) at the Altar
        const officiantKey = this.textures.exists('npc_oren') ? 'npc_oren' : 'npc_maya';
        const officiant = this.add.sprite(cx, altarY - 26, officiantKey, 0).setScale(1.5).setDepth(25);

        // Village Guests cheering on both sides of the red carpet!
        const guestSprites = ['npc_maya', 'npc_bram', 'npc_oren', 'skin_adventurer', 'skin_florist', 'skin_knight'];
        const guests: Phaser.GameObjects.Sprite[] = [];
        const guestPositions = [
            [cx - 115, altarY + 35, 8], [cx - 115, altarY + 95, 8], [cx - 115, altarY + 150, 8],
            [cx + 115, altarY + 35, 4], [cx + 115, altarY + 95, 4], [cx + 115, altarY + 150, 4],
        ];
        guestPositions.forEach(([gx, gy, frame], i) => {
            const gKey = guestSprites[i % guestSprites.length];
            const finalKey = this.textures.exists(gKey) ? gKey : 'npc_maya';
            const g = this.add.sprite(gx, gy, finalKey, frame).setScale(1.4).setDepth(22);
            guests.push(g);
        });

        // Player & Partner sprites starting at bottom of aisle
        const selSkin = getSelectedSkinId();
        const playerKey = this.textures.exists(selSkin) ? selSkin : 'player_sprite';
        const partnerKey = this.textures.exists(this.partnerSprite) ? this.partnerSprite : 'npc_maya';

        const playerSprite = this.add.sprite(cx - 24, aisleBottomY, playerKey, 12).setScale(1.55).setDepth(30);
        const partnerSprite = this.add.sprite(cx + 24, aisleBottomY, partnerKey, 12).setScale(1.55).setDepth(30);

        // Title & Subtitle Story Banner at top
        const bannerBg = this.add.rectangle(cx, 54, Math.min(w - 40, 680), 76, 0x2b160c, 0.88)
            .setStrokeStyle(3, 0xffd35c)
            .setDepth(100);
        const titleText = this.add.text(cx, 40, `💍 UPACARA PERNIKAHAN PINENOVA 💍`, {
            fontSize: '22px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe39b',
            fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(101);
        const subText = this.add.text(cx, 68, `Kamu & ${this.partnerName} berjalan menuju altar bunga...`, {
            fontSize: '15px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffd1e3',
        }).setOrigin(0.5).setDepth(101);

        const skipHint = this.add.text(cx, h - 28, 'Tekan SPASI atau KLIK untuk melanjutkan setelah upacara selesai', {
            fontSize: '13px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe8c2',
            backgroundColor: '#2b160c',
            padding: { x: 12, y: 5 },
        }).setOrigin(0.5).setDepth(102).setAlpha(0.75);

        // Play Wedding Bell Fanfare!
        SoundFX.playAction('wedding');
        this.cameras.main.fadeIn(400, 255, 240, 245);

        // Continuous gentle sakura petals drifting across the wedding garden
        this.time.addEvent({
            delay: 140,
            loop: true,
            callback: () => {
                const px = Phaser.Math.Between(20, w - 20);
                const petal = this.add.text(px, -10, Phaser.Math.Between(0, 1) ? '🌸' : '✨', {
                    fontSize: `${Phaser.Math.Between(12, 18)}px`,
                }).setDepth(90);
                this.tweens.add({
                    targets: petal,
                    x: px + Phaser.Math.Between(-70, 70),
                    y: h + 20,
                    alpha: 0.2,
                    duration: Phaser.Math.Between(2800, 4200),
                    onComplete: () => petal.destroy(),
                });
            },
        });

        // STEP 1: Walk down the red carpet together (0s -> 2.4s)
        this.tweens.add({
            targets: [playerSprite, partnerSprite],
            y: altarY + 24,
            duration: 2400,
            ease: 'Sine.easeInOut',
            onComplete: () => {
                // Face each other at the altar!
                playerSprite.setFrame(8);  // east
                partnerSprite.setFrame(4); // west
                subText.setText(`Kakek Oren: "Dengan ini, aku nyatakan Kamu & ${this.partnerName} resmi menjadi pasangan sah!"`);

                // Officiant happy bounce
                this.tweens.add({ targets: officiant, y: officiant.y - 6, duration: 220, yoyo: true, repeat: 1 });

                // STEP 2: Ring exchange & Wedding Kiss (after 1.6s)
                this.time.delayedCall(1600, () => {
                    titleText.setText(`💖 SELAMAT MENEMPUH HIDUP BARU! 💖`);
                    subText.setText(`Kamu & ${this.partnerName} saling bertukar cincin 💍 & berciuman penuh cinta 💋`);
                    SoundFX.playAction('kiss');

                    // Lean in for wedding kiss!
                    this.tweens.add({ targets: playerSprite, x: cx - 10, duration: 320, yoyo: true, ease: 'Sine.easeInOut' });
                    this.tweens.add({ targets: partnerSprite, x: cx + 10, duration: 320, yoyo: true, ease: 'Sine.easeInOut' });

                    // Cheering guests jump joyfully!
                    for (const g of guests) {
                        this.tweens.add({
                            targets: g,
                            y: g.y - 10,
                            duration: 240,
                            yoyo: true,
                            repeat: 4,
                            delay: Phaser.Math.Between(0, 180),
                        });
                    }

                    // Massive Wedding Hearts & Ring Fireworks Burst!
                    const burstIcons = ['💍', '❤️', '💋', '💕', '💖', '🌸', '✨'];
                    for (let i = 0; i < 36; i++) {
                        const icon = this.add.text(cx, altarY + 4, burstIcons[i % burstIcons.length], {
                            fontSize: `${Phaser.Math.Between(16, 26)}px`,
                        }).setOrigin(0.5).setDepth(95);
                        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
                        const dist = Phaser.Math.Between(60, 240);
                        this.tweens.add({
                            targets: icon,
                            x: cx + Math.cos(angle) * dist,
                            y: altarY + Math.sin(angle) * dist - 30,
                            alpha: 0,
                            duration: Phaser.Math.Between(1400, 2400),
                            ease: 'Cubic.easeOut',
                            onComplete: () => icon.destroy(),
                        });
                    }

                    // Enable exit & auto-return after 4.2s
                    this.canExit = true;
                    skipHint.setText('✨ Klik di mana saja atau tekan SPASI untuk kembali ke Desa ✨');
                    skipHint.setAlpha(1);
                    bannerBg.setStrokeStyle(3, 0xff77aa);
                });
            },
        });

        const exitCeremony = () => {
            if (!this.canExit) return;
            this.canExit = false;
            this.cameras.main.fadeOut(320, 0, 0, 0);
            this.time.delayedCall(340, () => {
                this.scene.stop();
                this.scene.resume('WorldScene');
            });
        };

        this.input.on('pointerdown', exitCeremony);
        this.input.keyboard?.on('keydown-SPACE', exitCeremony);
        this.input.keyboard?.on('keydown-ENTER', exitCeremony);
        this.input.keyboard?.on('keydown-ESC', exitCeremony);
    }
}
