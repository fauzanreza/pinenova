import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { getSelectedSkinId } from '../ui/SkinMenuUI';

/**
 * Player entity — Stardew-style 4-direction animated character with
 * customizable Minecraft-style Skins, synchronized linear tweening,
 * and juicy in-world tool swing / eat / harvest animations.
 */
export class Player {
    private sprite: Phaser.GameObjects.Sprite;
    private skinKey: string;
    private tileSize: number;
    private scene: Phaser.Scene;
    private moveTween: Phaser.Tweens.Tween | null = null;
    private idleTimer: Phaser.Time.TimerEvent | null = null;
    private activeToolSprite: Phaser.GameObjects.Image | null = null;

    private targetGridX: number;
    private targetGridY: number;
    private currentDirection: string = 'south';
    private readonly STEP_DURATION_MS = 155;

    constructor(scene: Phaser.Scene, gridX: number, gridY: number, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.targetGridX = gridX;
        this.targetGridY = gridY;

        const chosen = getSelectedSkinId();
        this.skinKey = scene.textures.exists(chosen) ? chosen : 'player_sprite';

        const px = gridX * tileSize + tileSize / 2;
        const py = gridY * tileSize + tileSize;

        this.sprite = scene.add.sprite(px, py, this.skinKey, 0);
        this.sprite.setOrigin(0.5, 0.92);
        this.sprite.setDepth(DepthManager.getEntityDepth(gridY));

        this.ensureAnimations();
    }

    private ensureAnimations() {
        const defs: Array<{ key: string; start: number; end: number }> = [
            { key: `${this.skinKey}_walk_south`, start: 0, end: 3 },
            { key: `${this.skinKey}_walk_west`, start: 4, end: 7 },
            { key: `${this.skinKey}_walk_east`, start: 8, end: 11 },
            { key: `${this.skinKey}_walk_north`, start: 12, end: 15 },
        ];

        for (const def of defs) {
            if (!this.scene.anims.exists(def.key)) {
                this.scene.anims.create({
                    key: def.key,
                    frames: this.scene.anims.generateFrameNumbers(this.skinKey, {
                        start: def.start,
                        end: def.end,
                    }),
                    frameRate: 9,
                    repeat: -1,
                });
            }
        }
    }

    /**
     * Plays a Stardew-style work animation:
     * - Character lunges/bounces slightly toward the target
     * - Swings the actual equipped pixel-art tool in a smooth arc (or pops food icon when eating)
     */
    playWorkAnimation(itemId: string, actionKind: string) {
        // 1. Snappy character lunge / squash-and-stretch
        let lungeX = 0;
        let lungeY = 0;
        switch (this.currentDirection) {
            case 'north': lungeY = -4; break;
            case 'south': lungeY = 4; break;
            case 'east': lungeX = 4; break;
            case 'west': lungeX = -4; break;
        }

        if (!this.moveTween || !this.moveTween.isPlaying()) {
            const baseX = this.sprite.x;
            const baseY = this.sprite.y;
            this.scene.tweens.add({
                targets: this.sprite,
                x: baseX + lungeX,
                y: baseY + lungeY,
                scaleY: 0.92,
                scaleX: 1.07,
                duration: 80,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    this.sprite.setScale(1, 1);
                },
            });
        }

        // 2. Render swinging tool / eating food sprite in-world
        const texKey = `item_${itemId}`;
        if (!itemId || !this.scene.textures.exists(texKey)) return;

        if (this.activeToolSprite) {
            this.activeToolSprite.destroy();
            this.activeToolSprite = null;
        }

        if (actionKind === 'eat') {
            // Pop food up toward farmer's mouth & shrink away
            const food = this.scene.add.image(this.sprite.x, this.sprite.y - 26, texKey);
            food.setScale(0.65);
            food.setDepth(this.sprite.depth + 20);
            this.activeToolSprite = food;
            this.scene.tweens.add({
                targets: food,
                y: this.sprite.y - 36,
                scale: 0.2,
                alpha: 0,
                duration: 320,
                ease: 'Back.easeIn',
                onComplete: () => {
                    food.destroy();
                    if (this.activeToolSprite === food) this.activeToolSprite = null;
                },
            });
            return;
        }

        // Tool swing arc positioned in front of the character
        let offsetX = 0;
        let offsetY = -18;
        let startAngle = -65;
        let endAngle = 55;
        let flipX = false;

        switch (this.currentDirection) {
            case 'east':
                offsetX = 12;
                offsetY = -18;
                startAngle = -55;
                endAngle = 70;
                break;
            case 'west':
                offsetX = -12;
                offsetY = -18;
                startAngle = 55;
                endAngle = -70;
                flipX = true;
                break;
            case 'south':
                offsetX = 6;
                offsetY = -12;
                startAngle = -30;
                endAngle = 95;
                break;
            case 'north':
                offsetX = 6;
                offsetY = -28;
                startAngle = -110;
                endAngle = 15;
                break;
        }

        const tool = this.scene.add.image(this.sprite.x + offsetX, this.sprite.y + offsetY, texKey);
        tool.setOrigin(0.25, 0.85);
        tool.setScale(0.85);
        tool.setFlipX(flipX);
        tool.setAngle(startAngle);
        tool.setDepth(this.currentDirection === 'north' ? this.sprite.depth - 1 : this.sprite.depth + 20);
        this.activeToolSprite = tool;

        this.scene.tweens.add({
            targets: tool,
            angle: endAngle,
            duration: 180,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.scene.tweens.add({
                    targets: tool,
                    alpha: 0,
                    duration: 80,
                    onComplete: () => {
                        tool.destroy();
                        if (this.activeToolSprite === tool) this.activeToolSprite = null;
                    },
                });
            },
        });
    }

    updateFromState(gridX: number, gridY: number, direction: string) {
        const gridChanged = gridX !== this.targetGridX || gridY !== this.targetGridY;
        const dirChanged = direction !== this.currentDirection;

        this.currentDirection = direction;

        if (!gridChanged) {
            if (dirChanged && (!this.moveTween || !this.moveTween.isPlaying())) {
                this.sprite.stop();
                this.sprite.setFrame(this.getIdleFrame(direction));
            }
            return;
        }

        const prevGridX = this.targetGridX;
        const prevGridY = this.targetGridY;
        this.targetGridX = gridX;
        this.targetGridY = gridY;

        const targetPx = gridX * this.tileSize + this.tileSize / 2;
        const targetPy = gridY * this.tileSize + this.tileSize;

        if (this.idleTimer) {
            this.idleTimer.remove(false);
            this.idleTimer = null;
        }

        const tileDist = Math.abs(gridX - prevGridX) + Math.abs(gridY - prevGridY);
        if (tileDist > 2) {
            if (this.moveTween) {
                this.moveTween.stop();
                this.moveTween = null;
            }
            this.sprite.setPosition(targetPx, targetPy);
            this.sprite.setDepth(DepthManager.getEntityDepth(gridY));
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(direction));
            return;
        }

        if (this.moveTween) {
            this.moveTween.stop();
        }

        const animKey = this.getWalkAnimKey(direction);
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
            },
            onComplete: () => {
                this.moveTween = null;
                this.sprite.setDepth(DepthManager.getEntityDepth(this.targetGridY));
                this.idleTimer = this.scene.time.delayedCall(75, () => {
                    if (!this.moveTween || !this.moveTween.isPlaying()) {
                        this.sprite.stop();
                        this.sprite.setFrame(this.getIdleFrame(this.currentDirection));
                    }
                    this.idleTimer = null;
                });
            },
        });
    }

    private getWalkAnimKey(direction: string): string {
        switch (direction) {
            case 'north': return `${this.skinKey}_walk_north`;
            case 'south': return `${this.skinKey}_walk_south`;
            case 'east': return `${this.skinKey}_walk_east`;
            case 'west': return `${this.skinKey}_walk_west`;
            default: return `${this.skinKey}_walk_south`;
        }
    }

    private getIdleFrame(direction: string): number {
        switch (direction) {
            case 'south': return 0;
            case 'west': return 4;
            case 'east': return 8;
            case 'north': return 12;
            default: return 0;
        }
    }

    getSprite(): Phaser.GameObjects.Sprite {
        return this.sprite;
    }
}
