import * as Phaser from 'phaser';
import { SoundFX } from '../utils/SoundFX';
import { getSelectedSkinId } from '../ui/SkinMenuUI';

export type RomanceSceneKind = 'hug' | 'kiss' | 'deep_kiss' | 'woohoo' | 'romantic_dinner';

export interface RomanceSceneData {
    kind: RomanceSceneKind;
    partnerName: string;
    partnerSprite: string;
    returnScene?: 'WorldScene' | 'InteriorScene';
}

/**
 * RomanceScene — Distinct, charming The Sims × Stardew Valley animated mini-scenes
 * for every special interaction:
 * - 'hug'             : Warm sunlit embrace with gentle swaying & golden heart glow
 * - 'kiss'            : Tender twilight kiss under cherry blossoms with blush & floating hearts
 * - 'deep_kiss'       : Dramatic close-up romantic kiss [18+] with orbiting hearts & rose petals
 * - 'woohoo'          : Classic The Sims "WooHoo" candlelit bedroom scene [18+] — couple hops into bed,
 *                       blanket bounces rhythmically with rising hearts, sparkles & fireworks!
 * - 'romantic_dinner' : Candlelit starry dinner table [18+] with clinking glasses & musical heart notes
 */
export class RomanceScene extends Phaser.Scene {
    private kind: RomanceSceneKind = 'hug';
    private partnerName = 'Pasangan';
    private partnerSprite = 'npc_maya';
    private returnScene: 'WorldScene' | 'InteriorScene' = 'WorldScene';
    private exited = false;

    constructor() {
        super({ key: 'RomanceScene' });
    }

    init(data?: RomanceSceneData) {
        this.kind = data?.kind || 'hug';
        this.partnerName = data?.partnerName || 'Pasangan';
        this.partnerSprite = data?.partnerSprite || 'npc_maya';
        this.returnScene = data?.returnScene || 'WorldScene';
        this.exited = false;
    }

    create() {
        const w = this.scale.width;
        const h = this.scale.height;
        const cx = w / 2;
        const cy = h / 2;

        const selSkin = getSelectedSkinId();
        const playerKey = this.textures.exists(selSkin) ? selSkin : 'player_sprite';
        const partnerKey = this.textures.exists(this.partnerSprite) ? this.partnerSprite : 'npc_maya';

        // Exit helper (auto-exits after scene finishes, or instant skip on Click / Space / ESC)
        const finishScene = () => {
            if (this.exited) return;
            this.exited = true;
            this.cameras.main.fadeOut(260, 0, 0, 0);
            this.time.delayedCall(280, () => {
                this.scene.stop();
                this.scene.resume(this.returnScene);
            });
        };

        this.input.on('pointerdown', finishScene);
        this.input.keyboard?.on('keydown-SPACE', finishScene);
        this.input.keyboard?.on('keydown-ENTER', finishScene);
        this.input.keyboard?.on('keydown-ESC', finishScene);

        // Backdrop vignette
        this.add.rectangle(cx, cy, w, h, 0x0b0710, 0.92).setDepth(0);

        // Centered cinematic stage frame (540x360)
        const stageW = Math.min(w - 40, 560);
        const stageH = Math.min(h - 90, 360);
        const frameGfx = this.add.graphics().setDepth(2);
        const is18 = this.kind === 'woohoo' || this.kind === 'deep_kiss' || this.kind === 'romantic_dinner';
        frameGfx.lineStyle(4, is18 ? 0xef4444 : 0xffd35c, 1);
        frameGfx.strokeRoundedRect(cx - stageW / 2 - 4, cy - stageH / 2 - 4, stageW + 8, stageH + 8, 14);

        // Title & caption bars
        const titleMap: Record<RomanceSceneKind, string> = {
            hug: `🤗 PELUKAN HANGAT — Kamu & ${this.partnerName}`,
            kiss: `💋 CIUMAN MANIS — Kamu & ${this.partnerName}`,
            deep_kiss: `🔞 [18+] CIUMAN MESRA — Kamu & ${this.partnerName}`,
            woohoo: `🔞 [18+] MALAM ROMANTIS (WOOHOO!) — Kamu & ${this.partnerName}`,
            romantic_dinner: `🔞 [18+] KENCAN MALAM LILIN — Kamu & ${this.partnerName}`,
        };

        this.add.text(cx, cy - stageH / 2 - 28, titleMap[this.kind], {
            fontSize: '18px',
            fontFamily: '"Pixelify Sans", monospace',
            color: is18 ? '#fecaca' : '#ffe39b',
            fontStyle: 'bold',
            stroke: '#1c0b0b',
            strokeThickness: 3,
        }).setOrigin(0.5).setDepth(100);

        const captionEl = this.add.text(cx, cy + stageH / 2 + 24, 'Klik / Spasi untuk lanjut', {
            fontSize: '13px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe8c2',
        }).setOrigin(0.5).setDepth(100);

        this.cameras.main.fadeIn(260, 0, 0, 0);

        // Dispatch to the exact dedicated animation choreography!
        if (this.kind === 'hug') {
            this.playHugScene(cx, cy, stageW, stageH, playerKey, partnerKey, captionEl, finishScene);
        } else if (this.kind === 'kiss' || this.kind === 'deep_kiss') {
            this.playKissScene(cx, cy, stageW, stageH, playerKey, partnerKey, this.kind === 'deep_kiss', captionEl, finishScene);
        } else if (this.kind === 'woohoo') {
            this.playWoohooBedroomScene(cx, cy, stageW, stageH, playerKey, partnerKey, captionEl, finishScene);
        } else {
            this.playRomanticDinnerScene(cx, cy, stageW, stageH, playerKey, partnerKey, captionEl, finishScene);
        }
    }

    /** 1. HUG SCENE: Sunlit cozy meadow, couple steps together into a swaying embrace with golden aura. */
    private playHugScene(
        cx: number, cy: number, sw: number, sh: number,
        playerKey: string, partnerKey: string,
        caption: Phaser.GameObjects.Text, finish: () => void
    ) {
        this.add.rectangle(cx, cy, sw, sh, 0x3b6e3c).setDepth(1);
        this.add.circle(cx, cy - 10, 95, 0xffe066, 0.16).setDepth(3);
        for (const [ox, oy] of [[-160, -70], [160, -70], [-140, 80], [140, 80]]) {
            if (this.textures.exists('flower_patch')) {
                this.add.image(cx + ox, cy + oy, 'flower_patch').setScale(1.6).setDepth(4);
            }
        }

        const p = this.add.sprite(cx - 80, cy + 25, playerKey, 8).setScale(2.3).setDepth(20);
        const n = this.add.sprite(cx + 80, cy + 25, partnerKey, 4).setScale(2.3).setDepth(20);

        caption.setText(`${this.partnerName}: "Pelukanmu hangat banget... ♥" (Klik / Spasi untuk lanjut)`);
        SoundFX.playAction('hug');

        // Walk into each other's arms!
        this.tweens.add({
            targets: p, x: cx - 14, duration: 550, ease: 'Sine.easeInOut',
            onComplete: () => {
                // Warm swaying embrace!
                this.tweens.add({
                    targets: [p, n],
                    angle: { from: -4, to: 4 },
                    duration: 420,
                    yoyo: true,
                    repeat: 3,
                    ease: 'Sine.easeInOut',
                });
                const glow = this.add.circle(cx, cy + 5, 36, 0xffd35c, 0.28).setDepth(15);
                this.tweens.add({ targets: glow, scale: 1.8, alpha: 0.08, duration: 900, yoyo: true, repeat: 1 });
                this.spawnFloatingBurst(cx, cy - 35, ['🤗', '💖', '❤️', '✨'], 16, 120);
            },
        });
        this.tweens.add({ targets: n, x: cx + 14, duration: 550, ease: 'Sine.easeInOut' });

        this.time.delayedCall(3400, finish);
    }

    /** 2 & 3. KISS / DEEP KISS SCENE: Starry sakura twilight, tender close-up kiss with blush & orbiting hearts! */
    private playKissScene(
        cx: number, cy: number, sw: number, sh: number,
        playerKey: string, partnerKey: string, isDeep: boolean,
        caption: Phaser.GameObjects.Text, finish: () => void
    ) {
        this.add.rectangle(cx, cy, sw, sh, isDeep ? 0x240b1e : 0x1a1c3b).setDepth(1);
        // Twinkling stars
        for (let i = 0; i < 24; i++) {
            const st = this.add.circle(
                cx + Phaser.Math.Between(-sw / 2 + 12, sw / 2 - 12),
                cy + Phaser.Math.Between(-sh / 2 + 12, sh / 2 - 40),
                Phaser.Math.Between(1, 2),
                0xfff5cc,
                0.8
            ).setDepth(3);
            this.tweens.add({ targets: st, alpha: 0.2, duration: Phaser.Math.Between(500, 1200), yoyo: true, repeat: -1 });
        }
        if (this.textures.exists('tree_cherry')) {
            this.add.image(cx - 170, cy + 10, 'tree_cherry').setScale(1.8).setDepth(5);
            this.add.image(cx + 170, cy + 10, 'tree_cherry').setScale(1.8).setDepth(5);
        }

        const scale = isDeep ? 2.8 : 2.4;
        const p = this.add.sprite(cx - 75, cy + 35, playerKey, 8).setScale(scale).setDepth(20);
        const n = this.add.sprite(cx + 75, cy + 35, partnerKey, 4).setScale(scale).setDepth(20);

        caption.setText(
            isDeep
                ? `${this.partnerName}: "Mmm~ ciumanmu bikin aku meleleh, sayang 💋♥♥"`
                : `${this.partnerName}: "Hehe... muah~ 💕"`
        );

        // Step nose-to-nose and lean into kiss!
        this.tweens.add({
            targets: p, x: cx - 18, duration: 650, ease: 'Sine.easeInOut',
            onComplete: () => {
                SoundFX.playAction('kiss');
                // Cute romantic tilt!
                this.tweens.add({ targets: p, angle: 7, x: cx - 12, duration: 400, yoyo: true, repeat: isDeep ? 2 : 1 });
                this.tweens.add({ targets: n, angle: -7, x: cx + 12, duration: 400, yoyo: true, repeat: isDeep ? 2 : 1 });

                // Rosy blush aura + huge heart & kiss burst!
                const aura = this.add.circle(cx, cy + 10, 48, isDeep ? 0xff2266 : 0xff77aa, 0.30).setDepth(15);
                this.tweens.add({ targets: aura, scale: 1.9, alpha: 0.05, duration: 1100, yoyo: true, repeat: 1 });

                this.spawnFloatingBurst(
                    cx, cy - 42,
                    isDeep ? ['💋', '❤️', '🔥', '💕', '🌹'] : ['💋', '💕', '❤️', '🌸'],
                    isDeep ? 26 : 16,
                    isDeep ? 170 : 120
                );
            },
        });
        this.tweens.add({ targets: n, x: cx + 18, duration: 650, ease: 'Sine.easeInOut' });

        this.time.delayedCall(isDeep ? 4200 : 3400, finish);
    }

    /** 4. CLASSIC THE SIMS "WOOHOO" BEDROOM SCENE [18+]: Couple hops into bed, blanket bounces with fireworks & hearts! */
    private playWoohooBedroomScene(
        cx: number, cy: number, sw: number, sh: number,
        playerKey: string, partnerKey: string,
        caption: Phaser.GameObjects.Text, finish: () => void
    ) {
        // Warm cozy candlelit bedroom wood floor & walls
        this.add.rectangle(cx, cy, sw, sh, 0x3a1e18).setDepth(1);
        this.add.rectangle(cx, cy - sh / 2 + 45, sw, 90, 0x261214).setDepth(2);

        // Glowing fireplace & bookshelves
        if (this.textures.exists('interior_fireplace')) {
            this.add.image(cx - 175, cy - 60, 'interior_fireplace').setScale(1.8).setDepth(6);
            const fireGlow = this.add.circle(cx - 175, cy - 40, 68, 0xff7733, 0.22).setDepth(7);
            this.tweens.add({ targets: fireGlow, alpha: 0.12, scale: 1.12, duration: 350, yoyo: true, repeat: -1 });
        }
        if (this.textures.exists('interior_bookshelf')) {
            this.add.image(cx + 175, cy - 60, 'interior_bookshelf').setScale(1.8).setDepth(6);
        }

        // Big romantic bedroom bed right in the center!
        const bedContainer = this.add.container(cx, cy + 12).setDepth(18);
        const bedGfx = this.add.graphics();
        // Wooden frame
        bedGfx.fillStyle(0x5c3317, 1);
        bedGfx.fillRoundedRect(-76, -46, 152, 98, 10);
        // Pillows
        bedGfx.fillStyle(0xfff5f5, 1);
        bedGfx.fillRoundedRect(-62, -36, 54, 24, 6);
        bedGfx.fillRoundedRect(8, -36, 54, 24, 6);
        // Crimson satin blanket
        bedGfx.fillStyle(0xc81e3c, 1);
        bedGfx.fillRoundedRect(-68, -10, 136, 54, 8);
        bedGfx.lineStyle(3, 0xf5c542, 1);
        bedGfx.strokeRoundedRect(-68, -10, 136, 54, 8);
        bedContainer.add(bedGfx);

        // Couple walks up to the bed from left & right!
        const p = this.add.sprite(cx - 135, cy + 55, playerKey, 8).setScale(2.1).setDepth(22);
        const n = this.add.sprite(cx + 135, cy + 55, partnerKey, 4).setScale(2.1).setDepth(22);

        caption.setText(`Kamu & ${this.partnerName} menuju kamar romantis yang hangat... 🕯️`);

        // Step 1: Walk to bed and hop under the blanket!
        this.tweens.add({ targets: p, x: cx - 26, y: cy + 6, duration: 750, ease: 'Sine.easeInOut' });
        this.tweens.add({
            targets: n, x: cx + 26, y: cy + 6, duration: 750, ease: 'Sine.easeInOut',
            onComplete: () => {
                // Hop under blanket (fade sprites smoothly under cover!)
                this.tweens.add({ targets: [p, n], alpha: 0, y: cy + 16, duration: 240 });
                caption.setText(`🔥❤️ Malam penuh cinta! (The Sims WooHoo Style!) ❤️🔥`);

                // Iconic Sims bouncing bed & rhythmic heart/firework bursts!
                this.tweens.add({
                    targets: bedContainer,
                    scaleX: { from: 1.0, to: 1.09 },
                    scaleY: { from: 1.0, to: 0.92 },
                    y: { from: cy + 12, to: cy + 5 },
                    duration: 210,
                    yoyo: true,
                    repeat: 11,
                    ease: 'Sine.easeInOut',
                });

                // 3 waves of romantic heart fireworks + chimes!
                for (let wave = 0; wave < 3; wave++) {
                    this.time.delayedCall(wave * 850, () => {
                        SoundFX.playAction(wave === 2 ? 'wedding' : 'kiss');
                        this.spawnFloatingBurst(
                            cx, cy - 20,
                            ['❤️', '🔥', '💋', '💕', '💖', '✨'],
                            18,
                            165
                        );
                    });
                }

                // Step 3: Peaceful rosy afterglow!
                this.time.delayedCall(2750, () => {
                    this.tweens.add({ targets: [p, n], alpha: 1, y: cy - 8, duration: 350 });
                    p.setFrame(0);
                    n.setFrame(0);
                    caption.setText(`${this.partnerName}: "Malam yang luar biasa indah bersamamu, sayang... ♥♥♥" (Nyawa & Lapar 100%)`);
                });
            },
        });

        this.time.delayedCall(5200, finish);
    }

    /** 5. ROMANTIC CANDLELIT DINNER SCENE [18+]: Starry dining table, flickering candle, clinking glasses! */
    private playRomanticDinnerScene(
        cx: number, cy: number, sw: number, sh: number,
        playerKey: string, partnerKey: string,
        caption: Phaser.GameObjects.Text, finish: () => void
    ) {
        this.add.rectangle(cx, cy, sw, sh, 0x1a1026).setDepth(1);
        for (let i = 0; i < 20; i++) {
            this.add.circle(
                cx + Phaser.Math.Between(-sw / 2 + 12, sw / 2 - 12),
                cy + Phaser.Math.Between(-sh / 2 + 12, cy - 30),
                1.5, 0xffe8a3, 0.8
            ).setDepth(2);
        }

        // Candlelit table
        const tbl = this.add.graphics().setDepth(15);
        tbl.fillStyle(0x6b3e1f, 1);
        tbl.fillRoundedRect(cx - 56, cy - 4, 112, 54, 8);
        tbl.fillStyle(0xfff1f2, 1);
        tbl.fillRoundedRect(cx - 48, cy + 2, 96, 40, 6);

        // Flickering candle flame in the middle
        const flame = this.add.text(cx, cy + 14, '🕯️', { fontSize: '26px' }).setOrigin(0.5).setDepth(22);
        const glow = this.add.circle(cx, cy + 12, 72, 0xffaa44, 0.22).setDepth(14);
        this.tweens.add({ targets: glow, alpha: 0.12, scale: 1.1, duration: 320, yoyo: true, repeat: -1 });
        this.tweens.add({ targets: flame, scaleY: 1.08, duration: 240, yoyo: true, repeat: -1 });

        const p = this.add.sprite(cx - 88, cy + 18, playerKey, 8).setScale(2.3).setDepth(20);
        const n = this.add.sprite(cx + 88, cy + 18, partnerKey, 4).setScale(2.3).setDepth(20);

        caption.setText(`${this.partnerName}: "Cheers untuk cinta kita berdua, sayang! 🍷♥"`);
        SoundFX.playAction('dating');

        // Toast animation!
        this.time.delayedCall(600, () => {
            const toastIcon = this.add.text(cx, cy - 26, '🥂', { fontSize: '30px' }).setOrigin(0.5).setDepth(30);
            this.tweens.add({ targets: toastIcon, y: cy - 36, scale: 1.25, duration: 360, yoyo: true, repeat: 1 });
            this.tweens.add({ targets: [p, n], y: cy + 12, duration: 320, yoyo: true, repeat: 2 });
            this.spawnFloatingBurst(cx, cy - 30, ['🍷', '❤️', '♪', '✨', '💕'], 20, 145);
        });

        this.time.delayedCall(4000, finish);
    }

    /** Spawns a joyful radial burst of floating emoji/heart particles. */
    private spawnFloatingBurst(x: number, y: number, icons: string[], count: number, spread: number) {
        for (let i = 0; i < count; i++) {
            const t = this.add.text(
                x + Phaser.Math.Between(-18, 18),
                y + Phaser.Math.Between(-10, 10),
                icons[i % icons.length],
                { fontSize: `${Phaser.Math.Between(14, 24)}px` }
            ).setOrigin(0.5).setDepth(90);

            const angle = Phaser.Math.FloatBetween(-Math.PI, 0);
            const dist = Phaser.Math.Between(Math.floor(spread * 0.4), spread);
            this.tweens.add({
                targets: t,
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist - 24,
                alpha: 0,
                duration: Phaser.Math.Between(1100, 1900),
                ease: 'Cubic.easeOut',
                onComplete: () => t.destroy(),
            });
        }
    }
}
