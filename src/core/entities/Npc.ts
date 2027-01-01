import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { attachHD2DEntity, HD2DEntityHandle } from '../rendering/HD2DSpritePipeline';
import { NpcState } from '../utils/TauriBridge';

/**
 * Npc — Animated Stardew-style villager OR farm/meadow animal
 * with smooth linear movement, walk cycles, Y-sorting, nameplates,
 * and floating speech bubble dialogue right above their head.
 */
export class Npc {
    private sprite: Phaser.GameObjects.Sprite;
    private nameLabel: Phaser.GameObjects.Text | null = null;
    private produceBadge: Phaser.GameObjects.Text | null = null;
    private umbrellaGfx: Phaser.GameObjects.Graphics | null = null;
    private umbrellaColor: number = 0xdc4a4a;
    private bubbleContainer: Phaser.GameObjects.Container | null = null;
    private bubbleTimer: Phaser.Time.TimerEvent | null = null;

    private scene: Phaser.Scene;
    private tileSize: number;
    private spriteKey: string;
    private isAnimal: boolean;
    private isHorse: boolean;
    private isChild: boolean;

    private targetGridX: number;
    private targetGridY: number;
    private currentDirection: string;
    private moveTween: Phaser.Tweens.Tween | null = null;
    private idleTimer: Phaser.Time.TimerEvent | null = null;
    private lastSpeechSeq: number = 0;
    private lastEmote: string = '';
    private readonly STEP_DURATION_MS = 380;
    private hd2dHandle: HD2DEntityHandle | null = null;

    constructor(scene: Phaser.Scene, state: NpcState, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.spriteKey = state.sprite_key || 'npc_maya';
        this.isAnimal =
            this.spriteKey.startsWith('animal_') ||
            this.spriteKey.startsWith('mob_') ||
            state.definition_id.includes('animal') ||
            state.definition_id.includes('mob');
        this.isHorse = this.spriteKey === 'animal_horse';
        this.isChild = !this.isAnimal && state.age_stage === 'child';
        this.targetGridX = state.x;
        this.targetGridY = state.y;
        this.currentDirection = state.direction || 'south';
        this.lastSpeechSeq = state.speech_seq || 0;
        this.lastEmote = state.mood_emote || '';
        const palette = [0xdc4a4a, 0x2b8a8a, 0xd99b26, 0x4b77be, 0x8e5ea2];
        let h = 0;
        for (let i = 0; i < state.entity_id.length; i++) h = (h + state.entity_id.charCodeAt(i)) % palette.length;
        this.umbrellaColor = palette[h];

        const px = state.x * tileSize + tileSize / 2;
        const py = state.y * tileSize + tileSize;

        this.sprite = scene.add.sprite(px, py, this.spriteKey, this.getIdleFrame(this.currentDirection));
        this.sprite.setOrigin(0.5, this.isAnimal ? 0.9 : 0.92);
        this.sprite.setDepth(DepthManager.getEntityDepth(state.y));
        if (!this.isAnimal && state.age_stage === 'child') {
            this.sprite.setScale(0.72);
        }

        if (this.isAnimal) {
            if (this.currentDirection === 'west' && !this.isHorse) {
                this.sprite.setFlipX(true);
            }
        } else {
            const labelOffsetY = state.age_stage === 'child' ? 35 : 46;
            this.nameLabel = scene.add.text(px, py - labelOffsetY, this.formatLabel(state), {
                fontSize: '14px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fff5e6',
                stroke: '#2a1c16',
                strokeThickness: 4,
                resolution: 4,
            }).setOrigin(0.5, 1).setScale(0.56);
            this.nameLabel.setDepth(DepthManager.getEntityDepth(state.y, 2));
        }

        // Pooled HD-2D contact AO + dynamic directional cast shadow for every villager & animal!
        const cWidth = this.isHorse ? 34 : this.spriteKey.includes('cow') || this.spriteKey.includes('deer') ? 26 : this.isAnimal ? 14 : 16;
        const cHeight = this.isHorse ? 9 : this.spriteKey.includes('cow') || this.spriteKey.includes('deer') ? 7 : 5;
        this.hd2dHandle = attachHD2DEntity(scene, this.sprite, {
            castShadow: true,
            contactShadow: true,
            contactWidth: cWidth,
            contactHeight: cHeight,
            shadowOffsetY: this.isAnimal ? -1 : -2,
        });

        this.ensureAnimations();
    }

    getSprite(): Phaser.GameObjects.Sprite {
        return this.sprite;
    }

    /** Updates this NPC/animal's pooled deep-indigo cast shadow & contact AO (O(1)). */
    updateHD2D(hour: number, weather: string) {
        if (!this.hd2dHandle) return;
        const isNight = hour >= 19.2 || hour < 5.3;
        const isGolden = hour >= 16.0;
        const sunDelta = Phaser.Math.Clamp((hour - 12.2) / 6.2, -1, 1);
        const tint = isGolden ? 0x322048 : 0x1e2b42;
        const alpha = isNight || weather === 'storm' ? 0 : weather === 'rain' ? 0.17 : isGolden ? 0.35 : 0.30;
        const contactAlpha = isNight ? 0.23 : weather === 'rain' ? 0.27 : 0.39;
        this.hd2dHandle.update(sunDelta, alpha, tint, contactAlpha);
    }

    private ensureAnimations() {
        if (this.isHorse) {
            // 16-frame horse gait sheet: south 0-3, west 4-7, east 8-11, north 12-15 (same layout as the rideable mount!)
            const hdirs = ['south', 'west', 'east', 'north'];
            hdirs.forEach((dir, i) => {
                const key = `${this.spriteKey}_walk_${dir}`;
                if (!this.scene.anims.exists(key)) {
                    this.scene.anims.create({
                        key,
                        frames: this.scene.anims.generateFrameNumbers(this.spriteKey, { start: i * 4, end: i * 4 + 3 }),
                        frameRate: 9,
                        repeat: -1,
                    });
                }
            });
            return;
        }
        if (this.isAnimal) {
            const key = `${this.spriteKey}_walk`;
            if (!this.scene.anims.exists(key)) {
                this.scene.anims.create({
                    key,
                    frames: this.scene.anims.generateFrameNumbers(this.spriteKey, { start: 0, end: 3 }),
                    frameRate: 6,
                    repeat: -1,
                });
            }
            return;
        }

        const dirs: Array<{ dir: string; start: number; end: number }> = [
            { dir: 'south', start: 0, end: 3 },
            { dir: 'west', start: 4, end: 7 },
            { dir: 'east', start: 8, end: 11 },
            { dir: 'north', start: 12, end: 15 },
        ];

        for (const d of dirs) {
            const key = `${this.spriteKey}_walk_${d.dir}`;
            if (!this.scene.anims.exists(key)) {
                this.scene.anims.create({
                    key,
                    frames: this.scene.anims.generateFrameNumbers(this.spriteKey, {
                        start: d.start,
                        end: d.end,
                    }),
                    frameRate: 6,
                    repeat: -1,
                });
            }
        }
    }

    /** Displays a cozy floating speech bubble directly above this NPC/animal's head. */
    showSpeechBubble(rawMessage: string, durationMs: number = 4200) {
        this.clearSpeechBubble();

        // Strip leading "Name: " prefix since the bubble is already above their head
        const cleanText = rawMessage.replace(/^[^:]+:\s*/, '').replace(/^"(.*)"$/, '$1');

        const padX = 7;
        const padY = 5;
        // High-DPI resolution: 4 + 14px scaled 0.55 -> razor-sharp text even at 3x camera zoom!
        const textObj = this.scene.add.text(0, 0, cleanText, {
            fontSize: '14px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#2b180c',
            align: 'center',
            wordWrap: { width: 210, useAdvancedWrap: true },
            resolution: 4,
        }).setOrigin(0.5, 1).setScale(0.55);

        const bw = Math.max(40, textObj.displayWidth + padX * 2);
        const bh = textObj.displayHeight + padY * 2;
        const tailH = 5;

        const gfx = this.scene.add.graphics();
        // Bubble outline + warm cream fill
        gfx.fillStyle(0xfff8e7, 0.96);
        gfx.lineStyle(1.5, 0x3b2313, 1);
        gfx.fillRoundedRect(-bw / 2, -bh - tailH, bw, bh, 4);
        gfx.strokeRoundedRect(-bw / 2, -bh - tailH, bw, bh, 4);

        // Little pointer tail pointing down at NPC head
        gfx.fillStyle(0xfff8e7, 0.96);
        gfx.fillTriangle(-4, -tailH - 1, 4, -tailH - 1, 0, 0);
        gfx.lineStyle(1.5, 0x3b2313, 1);
        gfx.beginPath();
        gfx.moveTo(-4, -tailH);
        gfx.lineTo(0, 0);
        gfx.lineTo(4, -tailH);
        gfx.strokePath();

        textObj.setPosition(0, -tailH - padY);

        const offsetY = this.isAnimal ? 34 : 58;
        this.bubbleContainer = this.scene.add.container(
            this.sprite.x,
            this.sprite.y - offsetY,
            [gfx, textObj]
        );
        this.bubbleContainer.setDepth(9500);
        this.bubbleContainer.setScale(0.7);
        this.bubbleContainer.setAlpha(0);

        this.scene.tweens.add({
            targets: this.bubbleContainer,
            scale: 1,
            alpha: 1,
            duration: 140,
            ease: 'Back.easeOut',
        });

        this.bubbleTimer = this.scene.time.delayedCall(durationMs, () => {
            if (!this.bubbleContainer) return;
            const target = this.bubbleContainer;
            this.scene.tweens.add({
                targets: target,
                alpha: 0,
                duration: 250,
                onComplete: () => {
                    if (this.bubbleContainer === target) {
                        this.clearSpeechBubble();
                    }
                },
            });
        });
    }

    private clearSpeechBubble() {
        if (this.bubbleTimer) {
            this.bubbleTimer.remove(false);
            this.bubbleTimer = null;
        }
        if (this.bubbleContainer) {
            this.bubbleContainer.destroy(true);
            this.bubbleContainer = null;
        }
    }

    private syncAttachments() {
        const labelOffsetY = this.isChild ? 35 : 46;
        const bubbleOffsetY = this.isAnimal ? 34 : this.isChild ? 46 : 58;
        if (this.nameLabel) {
            this.nameLabel.setPosition(this.sprite.x, this.sprite.y - labelOffsetY - (this.umbrellaGfx?.visible ? 16 : 0));
        }
        if (this.umbrellaGfx) {
            const handSide = this.currentDirection === 'west' ? -1 : 1;
            const walkBob = this.moveTween?.isPlaying() ? Math.sin(this.scene.time.now * 0.014) * 1.4 : 0;
            this.umbrellaGfx.setPosition(this.sprite.x, this.sprite.y - (this.isChild ? 28 : 38) + walkBob);
            this.umbrellaGfx.setScale(handSide * (this.isChild ? 0.78 : 1.0), this.isChild ? 0.78 : 1.0);
            this.umbrellaGfx.setDepth(this.sprite.depth + 4);
        }
        if (this.produceBadge) {
            this.produceBadge.setPosition(this.sprite.x, this.sprite.y - 28);
        }
        if (this.bubbleContainer) {
            this.bubbleContainer.setPosition(this.sprite.x, this.sprite.y - bubbleOffsetY);
        }
    }

    private syncVillagerUmbrella(show: boolean) {
        if (this.isAnimal) return;
        if (!show) {
            if (this.umbrellaGfx && this.umbrellaGfx.visible) {
                this.umbrellaGfx.setVisible(false);
                this.syncAttachments();
            }
            return;
        }
        if (!this.umbrellaGfx) {
            const g = this.scene.add.graphics();
            // Arm + hand reaching slightly forward-right to grip the umbrella shaft at (9, 20)
            g.lineStyle(3.2, 0x3b2a22, 1);
            g.beginPath();
            g.moveTo(4, 21);
            g.lineTo(9, 19);
            g.strokePath();

            // Wooden umbrella shaft running from canopy center down to the NPC's hand + J-handle
            g.lineStyle(2.2, 0x4a2e18, 1);
            g.beginPath();
            g.moveTo(9, 22);
            g.lineTo(9, -6);
            g.lineTo(0, -10);
            g.strokePath();
            // Curved J-handle tip below hand
            g.lineStyle(2.0, 0x7c4a21, 1);
            g.beginPath();
            g.moveTo(9, 22);
            g.lineTo(11, 24);
            g.lineTo(13, 22);
            g.strokePath();
            // Visible hand gripping the umbrella handle
            g.fillStyle(0xf1c29b, 1);
            g.fillCircle(9, 19, 2.7);
            g.lineStyle(1, 0x4a2e18, 0.85);
            g.strokeCircle(9, 19, 2.7);

            // Large, generous pixel-art dome canopy covering head & shoulders
            // Soft underside shadow
            g.fillStyle(0x1b1118, 0.88);
            g.fillEllipse(1, -5, 40, 17);
            // Main vibrant dome
            g.fillStyle(this.umbrellaColor, 1);
            g.fillEllipse(1, -7, 38, 15);
            // Scalloped panel ribs
            g.lineStyle(1.1, 0x1e1312, 0.45);
            g.beginPath();
            g.moveTo(1, -15);
            g.lineTo(-9, -1);
            g.moveTo(1, -15);
            g.lineTo(1, 0);
            g.moveTo(1, -15);
            g.lineTo(11, -1);
            g.strokePath();
            // Bright sunlit highlight arc & metal finial ferrule at top
            g.fillStyle(0xffffff, 0.30);
            g.fillEllipse(-4, -10, 17, 5.5);
            g.fillStyle(0xfef3c7, 0.95);
            g.fillCircle(1, -15.5, 1.8);

            g.setPosition(this.sprite.x, this.sprite.y - (this.isChild ? 28 : 38));
            g.setDepth(this.sprite.depth + 4);
            this.umbrellaGfx = g;
            this.syncAttachments();
        } else if (!this.umbrellaGfx.visible) {
            this.umbrellaGfx.setVisible(true);
            this.syncAttachments();
        }
    }

    private syncAnimalProduceBadge(state: NpcState) {
        if (!this.isAnimal) return;
        let icon = '';
        if (state.produce_ready && !state.is_baby_animal && state.is_tamed) {
            if (this.spriteKey.includes('cow') || this.spriteKey.includes('goat')) icon = '🥛';
            else if (this.spriteKey.includes('sheep')) icon = '🧶';
            else if (this.spriteKey.includes('chicken') || this.spriteKey.includes('duck')) icon = '🥚';
        }
        if (!icon) {
            if (this.produceBadge) {
                this.produceBadge.setVisible(false);
            }
            return;
        }
        if (!this.produceBadge) {
            this.produceBadge = this.scene.add.text(this.sprite.x, this.sprite.y - 28, icon, {
                fontSize: '11px',
                fontFamily: '"Pixelify Sans", monospace',
                backgroundColor: '#2a1c16cc',
                padding: { x: 2, y: 1 },
                resolution: 4,
            }).setOrigin(0.5, 1).setScale(0.75);
            this.produceBadge.setDepth(DepthManager.getEntityDepth(state.y, 3));
        } else {
            if (this.produceBadge.text !== icon) this.produceBadge.setText(icon);
            this.produceBadge.setVisible(true);
            this.produceBadge.setDepth(DepthManager.getEntityDepth(state.y, 3));
        }
    }

    private formatLabel(state: NpcState): string {
        if (state.relationship_status === 'Pasangan') return `💍 ${state.name}`;
        if (state.relationship_status === 'Pacar') return `💕 ${state.name}`;
        if (state.relationship_status === 'Anak') return `👶 ${state.name}`;
        return state.name;
    }

    /** Plays a cute floating emote icon + rising heart/sparkle particles + happy bounce on this NPC! */
    playEmoteReaction(emote: string) {
        if (!emote) return;
        const iconMap: Record<string, string> = {
            heart: '❤️',
            blush: '😳💕',
            hug: '🤗💖',
            kiss: '💋❤️',
            sparkle: '✨',
            happy: '😊',
            wave: '👋',
        };
        const icon = iconMap[emote] || '♥';
        const px = this.sprite.x;
        const py = this.sprite.y - (this.isAnimal ? 28 : 42);

        // Cute happy bounce on NPC sprite
        if (!this.moveTween || !this.moveTween.isPlaying()) {
            const baseY = this.sprite.y;
            this.scene.tweens.add({
                targets: this.sprite,
                y: baseY - 4,
                duration: 110,
                yoyo: true,
                ease: 'Quad.easeOut',
            });
        }

        // Floating emote badge
        const badge = this.scene.add.text(px, py, icon, {
            fontSize: '12px',
            fontFamily: '"Pixelify Sans", monospace',
        }).setOrigin(0.5, 1).setDepth(9650);

        this.scene.tweens.add({
            targets: badge,
            y: py - 18,
            alpha: 0,
            duration: 1350,
            ease: 'Cubic.easeOut',
            onComplete: () => badge.destroy(),
        });

        // Romantic / joyful particle burst
        const isRomantic = emote === 'kiss' || emote === 'hug' || emote === 'heart' || emote === 'blush';
        const count = emote === 'kiss' ? 12 : isRomantic ? 8 : 4;
        const symbols = emote === 'kiss' ? ['♥', '💋', '💕'] : isRomantic ? ['♥', '💕', '✨'] : ['✨', '♪'];
        const colors = isRomantic ? ['#ff4d88', '#ff85b3', '#ffd1e3', '#ff3366'] : ['#ffe066', '#99f6e4', '#fde047'];

        for (let i = 0; i < count; i++) {
            const p = this.scene.add.text(
                px + Phaser.Math.Between(-8, 8),
                py + Phaser.Math.Between(-4, 6),
                symbols[i % symbols.length],
                {
                    fontSize: `${Phaser.Math.Between(7, 10)}px`,
                    color: colors[i % colors.length],
                }
            ).setOrigin(0.5).setDepth(9640);

            this.scene.tweens.add({
                targets: p,
                x: p.x + Phaser.Math.Between(-18, 18),
                y: p.y - Phaser.Math.Between(16, 34),
                alpha: 0,
                duration: Phaser.Math.Between(750, 1250),
                ease: 'Quad.easeOut',
                onComplete: () => p.destroy(),
            });
        }
    }

    getWorldPosition(): { x: number; y: number } {
        return { x: this.sprite.x, y: this.sprite.y };
    }

    updateFromState(state: NpcState) {
        // Trigger spontaneous AI speech bubbles & emote reactions from Rust!
        const seq = state.speech_seq || 0;
        if (seq > this.lastSpeechSeq && state.speech_bubble) {
            this.lastSpeechSeq = seq;
            this.showSpeechBubble(state.speech_bubble, 4400);
            if (state.mood_emote) {
                this.playEmoteReaction(state.mood_emote);
            }
        } else if (state.mood_emote && state.mood_emote !== this.lastEmote) {
            this.playEmoteReaction(state.mood_emote);
        }
        this.lastEmote = state.mood_emote || '';

        if (!this.isAnimal) {
            this.isChild = state.age_stage === 'child';
            const targetScale = this.isChild ? 0.72 : 1.0;
            if (this.sprite.scaleX !== targetScale) {
                this.sprite.setScale(targetScale);
                this.syncAttachments();
            }
            if (this.nameLabel) {
                const want = this.formatLabel(state);
                if (this.nameLabel.text !== want) this.nameLabel.setText(want);
            }
        }

        const gridChanged = state.x !== this.targetGridX || state.y !== this.targetGridY;
        const dirChanged = state.direction !== this.currentDirection;
        this.currentDirection = state.direction;

        // When holding hands with the player, WorldScene positions us snugly side-by-side so hands physically touch!
        if (state.following_player && !this.isAnimal) {
            this.targetGridX = state.x;
            this.targetGridY = state.y;
            if (this.moveTween) {
                this.moveTween.stop();
                this.moveTween = null;
            }
            return;
        }

        if (this.isAnimal) {
            this.syncAnimalProduceBadge(state);
            const isBird = state.sprite_key === 'animal_bird';
            const isFlying = isBird && state.eco_state === 'flying';

            // 4 Distinct vibrant bird species tints (Bluebird, Red Robin, Golden Canary, Snow Dove)
            if (isBird && !this.sprite.isTinted) {
                let h = 0;
                for (let i = 0; i < state.entity_id.length; i++) h = (h * 31 + state.entity_id.charCodeAt(i)) | 0;
                const variant = Math.abs(h) % 4;
                if (variant === 1) this.sprite.setTint(0xff9b8a);      // Red-breast Robin
                else if (variant === 2) this.sprite.setTint(0xffe67a); // Golden Canary
                else if (variant === 3) this.sprite.setTint(0xf4f8ff); // Village White Dove
            }

            const targetScale = state.is_baby_animal ? 0.68 : isFlying ? 0.86 : 1.0;
            if (Math.abs(this.sprite.scaleX - targetScale) > 0.01) {
                this.sprite.setScale(targetScale);
                this.syncAttachments();
            }
            if (this.isHorse) this.sprite.setFlipX(false);
            else if (state.direction === 'west') this.sprite.setFlipX(true);
            else if (state.direction === 'east') this.sprite.setFlipX(false);

            // Lift flying birds smoothly high into the sky (over house roofs & trees!)
            if (isBird) {
                const wantLift = isFlying ? -68 : 0;
                const curLift = (this.sprite.getData('birdLift') as number) || 0;
                const nextLift = curLift + (wantLift - curLift) * 0.14;
                this.sprite.setData('birdLift', nextLift);
                if (isFlying) {
                    this.sprite.setDepth(9400);
                    this.sprite.anims.timeScale = 1.9;
                } else {
                    this.sprite.anims.timeScale = 1.0;
                }
            }

            // Living Wildlife Micro-Expressions: sleep Zzz, alert '?', gentle graze bob, glowing wisp pulse!
            if (state.eco_state === 'sleep' && Math.random() < 0.025) {
                const z = this.scene.add.text(this.sprite.x + 5, this.sprite.y - 24, 'z', {
                    fontSize: '8px',
                    color: '#bfdbfe',
                    fontFamily: '"Pixelify Sans", monospace',
                }).setDepth(9500);
                this.scene.tweens.add({ targets: z, x: z.x + 8, y: z.y - 16, alpha: 0, duration: 1200, onComplete: () => z.destroy() });
            } else if (state.eco_state === 'alert' && Math.random() < 0.04) {
                const q = this.scene.add.text(this.sprite.x, this.sprite.y - 26, '?', {
                    fontSize: '9px',
                    color: '#fde047',
                    fontStyle: 'bold',
                }).setOrigin(0.5).setDepth(9500);
                this.scene.tweens.add({ targets: q, y: q.y - 10, alpha: 0, duration: 700, onComplete: () => q.destroy() });
            } else if (state.eco_state === 'guide' && Math.random() < 0.08) {
                const spk = this.scene.add.circle(this.sprite.x + Phaser.Math.Between(-5, 5), this.sprite.y - 12, 1.4, 0x7dd3fc, 0.9).setDepth(9050);
                this.scene.tweens.add({ targets: spk, y: spk.y - 14, alpha: 0, duration: 800, onComplete: () => spk.destroy() });
            } else if (state.eco_state === 'play_rain' && Math.random() < 0.05) {
                const drop = this.scene.add.circle(this.sprite.x + Phaser.Math.Between(-6, 6), this.sprite.y - 4, 1.4, 0x93c5fd, 0.9).setDepth(9050);
                this.scene.tweens.add({ targets: drop, y: drop.y - 10, alpha: 0, duration: 550, onComplete: () => drop.destroy() });
            }
        } else {
            // Real persistent pixel-art umbrella when raining (for outdoorsy villagers), while others hurry home indoors!
            this.syncVillagerUmbrella(state.eco_state === 'umbrella');
            if ((state.job || '').toLowerCase().includes('pandai besi') && state.state === 'idle' && state.eco_state !== 'umbrella' && Math.random() < 0.025) {
                const spark = this.scene.add.circle(this.sprite.x + Phaser.Math.Between(-6, 6), this.sprite.y - 14, 1.3, 0xfb923c, 0.95).setDepth(9050);
                this.scene.tweens.add({ targets: spark, x: spark.x + Phaser.Math.Between(-10, 10), y: spark.y - 12, alpha: 0, duration: 500, onComplete: () => spark.destroy() });
            }
        }

        if (!gridChanged) {
            if (dirChanged && (!this.moveTween || !this.moveTween.isPlaying())) {
                this.sprite.stop();
                this.sprite.setFrame(this.getIdleFrame(state.direction));
            }
            return;
        }

        const prevX = this.targetGridX;
        const prevY = this.targetGridY;
        this.targetGridX = state.x;
        this.targetGridY = state.y;

        const birdLift = (this.sprite.getData('birdLift') as number) || 0;
        const targetPx = state.x * this.tileSize + this.tileSize / 2;
        const targetPy = state.y * this.tileSize + this.tileSize + birdLift;

        if (this.idleTimer) {
            this.idleTimer.remove(false);
            this.idleTimer = null;
        }

        const dist = Math.abs(state.x - prevX) + Math.abs(state.y - prevY);
        if (dist > 2) {
            if (this.moveTween) {
                this.moveTween.stop();
                this.moveTween = null;
            }
            this.sprite.setPosition(targetPx, targetPy);
            this.sprite.setDepth(DepthManager.getEntityDepth(state.y));
            this.syncAttachments();
            if (this.nameLabel) {
                this.nameLabel.setDepth(DepthManager.getEntityDepth(state.y, 2));
            }
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(state.direction));
            return;
        }

        if (this.moveTween) {
            this.moveTween.stop();
        }

        const animKey = this.isAnimal && !this.isHorse
            ? `${this.spriteKey}_walk`
            : `${this.spriteKey}_walk_${state.direction}`;
        this.sprite.play(animKey, true);

        this.moveTween = this.scene.tweens.add({
            targets: this.sprite,
            x: targetPx,
            y: targetPy,
            duration: this.STEP_DURATION_MS,
            ease: 'Linear',
            onUpdate: () => {
                const currentGridY = (this.sprite.y - this.tileSize) / this.tileSize;
                this.sprite.setDepth(DepthManager.getEntityDepth(currentGridY));
                this.syncAttachments();
                if (this.nameLabel) {
                    this.nameLabel.setDepth(DepthManager.getEntityDepth(currentGridY, 2));
                }
            },
            onComplete: () => {
                this.moveTween = null;
                this.sprite.setDepth(DepthManager.getEntityDepth(this.targetGridY));
                this.syncAttachments();
                if (this.nameLabel) {
                    this.nameLabel.setDepth(DepthManager.getEntityDepth(this.targetGridY, 2));
                }
                this.idleTimer = this.scene.time.delayedCall(120, () => {
                    if (!this.moveTween || !this.moveTween.isPlaying()) {
                        this.sprite.stop();
                        this.sprite.setFrame(this.getIdleFrame(this.currentDirection));
                    }
                    this.idleTimer = null;
                });
            },
        });
    }

    /** Positions this companion snugly side-by-side with the player so their hands physically touch (no rope!). */
    syncHandHoldingPosition(
        playerX: number,
        playerY: number,
        playerDir: string,
        sideIdx: number,
        playerMoving: boolean
    ) {
        if (this.isAnimal) return;
        const sideSign = sideIdx % 2 === 0 ? 1 : -1;
        let ox = 15 * sideSign;
        let oy = 1;
        if (playerDir === 'east') {
            ox = -10;
            oy = 6 * sideSign;
        } else if (playerDir === 'west') {
            ox = 10;
            oy = 6 * sideSign;
        }

        const tx = playerX + ox;
        const ty = playerY + oy;
        const dx = tx - this.sprite.x;
        const dy = ty - this.sprite.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 96) {
            this.sprite.setPosition(tx, ty);
        } else {
            this.sprite.x += dx * 0.26;
            this.sprite.y += dy * 0.26;
        }

        const movingNow = playerMoving || dist > 2.5;
        const animKey = `${this.spriteKey}_walk_${playerDir}`;
        if (movingNow && this.scene.anims.exists(animKey)) {
            if (!this.sprite.anims.isPlaying || this.sprite.anims.currentAnim?.key !== animKey) {
                this.sprite.play(animKey, true);
            }
        } else {
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(playerDir));
        }

        const currentGridY = (this.sprite.y - this.tileSize) / this.tileSize;
        this.sprite.setDepth(DepthManager.getEntityDepth(currentGridY));
        this.syncAttachments();
        if (this.nameLabel) {
            this.nameLabel.setDepth(DepthManager.getEntityDepth(currentGridY, 2));
        }
    }

    private getIdleFrame(direction: string): number {
        if (this.isAnimal && !this.isHorse) return 0;
        switch (direction) {
            case 'south': return 0;
            case 'west': return 4;
            case 'east': return 8;
            case 'north': return 12;
            default: return 0;
        }
    }

    destroy() {
        if (this.moveTween) this.moveTween.stop();
        if (this.idleTimer) this.idleTimer.remove(false);
        this.clearSpeechBubble();
        this.hd2dHandle?.destroy();
        this.hd2dHandle = null;
        this.sprite.destroy();
        if (this.nameLabel) this.nameLabel.destroy();
        if (this.produceBadge) this.produceBadge.destroy();
        if (this.umbrellaGfx) this.umbrellaGfx.destroy();
    }
}
