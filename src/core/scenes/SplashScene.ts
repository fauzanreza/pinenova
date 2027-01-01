import * as Phaser from 'phaser';
import { SoundFX } from '../utils/SoundFX';

/**
 * SplashScene — Clean white-background animated studio intro ("Zan's Studio")
 * inspired by Stardew Valley's ConcernedApe splash before entering MainMenuScene.
 * Skippable at any time with a tap, click, or keypress.
 */
export class SplashScene extends Phaser.Scene {
    private rootContainer!: Phaser.GameObjects.Container;
    private hasTransitioned = false;

    constructor() {
        super({ key: 'SplashScene' });
    }

    create() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;

        // Crisp pure white studio canvas
        this.cameras.main.setBackgroundColor('#ffffff');

        // Build crisp handcrafted pixel-art "Zan's Studio" pine-crest emblem texture once
        this.ensureEmblemTexture();

        this.rootContainer = this.add.container(w / 2, h / 2);
        this.applyFit(w, h);

        // Pixel-art emblem sprite
        const emblem = this.add.image(0, -48, 'zans_studio_emblem').setScale(0.1).setAlpha(0);

        // Little golden pixel sparkle that twinkles on the emblem corner
        const sparkle = this.add.graphics();
        sparkle.fillStyle(0xf5b942, 1);
        sparkle.fillRect(-2, -10, 4, 20);
        sparkle.fillRect(-10, -2, 20, 4);
        sparkle.fillStyle(0xfff4c2, 1);
        sparkle.fillRect(-2, -2, 4, 4);
        sparkle.setPosition(48, -90).setScale(0).setAlpha(0);

        // Studio Title ("Zan's Studio")
        const title = this.add
            .text(0, 46, "Zan's Studio", {
                fontSize: '42px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#2b241d',
                fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setAlpha(0);

        // Subtle warm subtitle
        const subtitle = this.add
            .text(0, 86, 'HANDCRAFTED WORLDS', {
                fontSize: '13px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#8c7a65',
                letterSpacing: 4,
            })
            .setOrigin(0.5)
            .setAlpha(0);

        this.rootContainer.add([emblem, sparkle, title, subtitle]);

        // Play warm 16-bit music-box studio chime
        SoundFX.playStudioJingle();

        // 1) Emblem pops in with playful Stardew-like spring bounce
        this.tweens.add({
            targets: emblem,
            scale: 4.5,
            alpha: 1,
            duration: 520,
            ease: 'Back.easeOut',
        });

        // 2) Title & subtitle glide up softly
        this.tweens.add({
            targets: title,
            y: 38,
            alpha: 1,
            delay: 320,
            duration: 460,
            ease: 'Cubic.easeOut',
        });
        this.tweens.add({
            targets: subtitle,
            y: 78,
            alpha: 1,
            delay: 520,
            duration: 420,
            ease: 'Cubic.easeOut',
        });

        // 3) Playful twinkle star pop on the crest
        this.tweens.add({
            targets: sparkle,
            scale: 1.0,
            alpha: 1,
            angle: 45,
            delay: 720,
            duration: 240,
            ease: 'Back.easeOut',
            yoyo: true,
            hold: 160,
        });

        // 4) Gentle settle nod on emblem
        this.tweens.add({
            targets: emblem,
            angle: { from: -3, to: 3 },
            delay: 640,
            duration: 220,
            yoyo: true,
            ease: 'Sine.easeInOut',
        });

        // 5) Fade out cleanly into MainMenuScene
        this.time.delayedCall(2250, () => this.finishSplash());

        // Allow skipping on any tap, click, or keypress
        this.input.once('pointerdown', () => this.finishSplash());
        this.input.keyboard?.once('keydown', () => this.finishSplash());

        this.scale.on('resize', this.handleResize, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', this.handleResize, this);
        });
    }

    private ensureEmblemTexture() {
        if (this.textures.exists('zans_studio_emblem')) return;

        // 24x24 charming pixel-art pine-crest & golden acorn-star badge
        const tex = this.textures.createCanvas('zans_studio_emblem', 24, 24);
        if (!tex) return;
        const ctx = tex.getContext();
        ctx.imageSmoothingEnabled = false;

        const px = (x: number, y: number, w: number, h: number, color: string) => {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, w, h);
        };

        // Warm cream circular badge shadow & outline
        px(6, 2, 12, 20, '#3d2817');
        px(4, 4, 16, 16, '#3d2817');
        px(2, 6, 20, 12, '#3d2817');

        // Soft warm ivory inner medallion
        px(6, 3, 12, 18, '#fbf4e4');
        px(4, 5, 16, 14, '#fbf4e4');
        px(3, 7, 18, 10, '#fbf4e4');

        // Golden inner rim accents
        px(7, 3, 10, 1, '#e6b85c');
        px(7, 20, 10, 1, '#d49a42');

        // Cozy layered pixel pine tree in center
        px(11, 5, 2, 2, '#2d7a47');
        px(9, 7, 6, 2, '#379455');
        px(10, 7, 2, 1, '#58b873'); // sunlit tip
        px(8, 9, 8, 2, '#2d7a47');
        px(7, 11, 10, 2, '#379455');
        px(9, 11, 2, 1, '#58b873');
        px(6, 13, 12, 2, '#25633a');
        px(7, 15, 10, 1, '#1d4f2e');

        // Pine trunk
        px(10, 16, 4, 3, '#7c4d29');
        px(11, 16, 1, 3, '#9e683c');

        // Tiny golden star crown on top
        px(11, 4, 2, 1, '#f5c242');

        tex.refresh();
    }

    private finishSplash() {
        if (this.hasTransitioned) return;
        this.hasTransitioned = true;
        this.cameras.main.fadeOut(420, 255, 255, 255);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('MainMenuScene');
        });
    }

    private applyFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (w - 32) / 420, (h - 32) / 280);
        this.rootContainer.setScale(Math.max(0.55, fit));
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
            this.applyFit(gameSize.width, gameSize.height);
        }
    }
}
