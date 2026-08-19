import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';

/**
 * Player entity. A Phaser presentation object that renders
 * the player character. This class NEVER modifies authoritative
 * state — it only reads from TauriBridge updates.
 *
 * Visual: Placeholder green rectangle (32x32).
 * Will be replaced with sprite when assets are added.
 */
export class Player {
    private sprite: Phaser.GameObjects.Sprite;
    private directionIndicator: Phaser.GameObjects.Triangle;
    private tileSize: number;
    private scene: Phaser.Scene;
    private moveTween: Phaser.Tweens.Tween | null = null;
    private currentDirection: string = 'south';

    constructor(scene: Phaser.Scene, gridX: number, gridY: number, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        const px = gridX * tileSize + tileSize / 2;
        const py = gridY * tileSize + tileSize / 2;

        // Player body sprite
        this.sprite = scene.add.sprite(px, py, 'player_sprite');
        this.sprite.setDepth(DepthManager.getEntityDepth(gridY));
        
        // Scale to fit approximately 1 block wide (tileSize)
        const scale = tileSize / this.sprite.width;
        // Make it slightly larger than exactly 1 block to look proportional (e.g. 1.2x)
        // or just exactly 1 block. Let's use exactly 1 block width, or 1.25x for better visual presence.
        this.sprite.setScale(scale * 1.2); 
        this.sprite.setOrigin(0.5, 0.8); // Set origin lower so feet align with the grid center

        // Create animations if they don't exist
        if (!scene.anims.exists('walk_down')) {
            scene.anims.create({
                key: 'walk_down',
                frames: scene.anims.generateFrameNumbers('player_sprite', { start: 0, end: 4 }),
                frameRate: 10,
                repeat: -1
            });
            scene.anims.create({
                key: 'walk_right',
                // Swapped right and left based on user feedback
                frames: scene.anims.generateFrameNumbers('player_sprite', { start: 15, end: 19 }),
                frameRate: 10,
                repeat: -1
            });
            scene.anims.create({
                key: 'walk_up',
                frames: scene.anims.generateFrameNumbers('player_sprite', { start: 10, end: 14 }),
                frameRate: 10,
                repeat: -1
            });
            scene.anims.create({
                key: 'walk_left',
                // Swapped right and left based on user feedback
                frames: scene.anims.generateFrameNumbers('player_sprite', { start: 5, end: 9 }),
                frameRate: 10,
                repeat: -1
            });
        }

        // Direction indicator (small triangle showing facing)
        this.directionIndicator = scene.add.triangle(px, py - 12, 0, 8, 4, 0, 8, 8, 0xffffff);
        this.directionIndicator.setDepth(DepthManager.getEntityDepth(gridY, 0.5));
    }

    updateFromState(gridX: number, gridY: number, direction: string) {
        const targetPx = gridX * this.tileSize + this.tileSize / 2;
        const targetPy = gridY * this.tileSize + this.tileSize / 2;

        this.currentDirection = direction;

        // Determine if player moved
        const isMoving = Math.abs(this.sprite.x - targetPx) > 1 || Math.abs(this.sprite.y - targetPy) > 1;

        // Determine animation key
        let dx = 0, dy = 0;
        let animKey = 'walk_down';

        switch (direction) {
            case 'north': dy = -14; animKey = 'walk_up'; break;
            case 'south': dy = 14; animKey = 'walk_down'; break;
            case 'east': dx = 14; animKey = 'walk_right'; break;
            case 'west': dx = -14; animKey = 'walk_left'; break;
        }

        if (isMoving) {
            // Check if it's a teleport (distance > 2 tiles)
            const dist = Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, targetPx, targetPy);
            if (dist > this.tileSize * 2) {
                // Teleport directly
                this.sprite.setPosition(targetPx, targetPy);
                this.sprite.setDepth(DepthManager.getEntityDepth(gridY));
                this.sprite.stop();
            } else {
                // Smooth walk tween
                if (this.moveTween) this.moveTween.stop();
                this.sprite.play(animKey, true);
                
                this.moveTween = this.scene.tweens.add({
                    targets: this.sprite,
                    x: targetPx,
                    y: targetPy,
                    duration: 150, // Match this roughly with MOVE_DELAY in WorldScene
                    onUpdate: () => {
                        // Update depth dynamically as it moves
                        const currentGridY = Math.floor(this.sprite.y / this.tileSize);
                        this.sprite.setDepth(DepthManager.getEntityDepth(currentGridY));
                        
                        this.directionIndicator.setPosition(this.sprite.x + dx, this.sprite.y + dy);
                        this.directionIndicator.setDepth(DepthManager.getEntityDepth(currentGridY, 0.5));
                    },
                    onComplete: () => {
                        this.sprite.stop();
                        this.sprite.setFrame(this.getIdleFrame(this.currentDirection));
                    }
                });
            }
        } else {
            // Not moving, just update direction
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(this.currentDirection));
            this.directionIndicator.setPosition(this.sprite.x + dx, this.sprite.y + dy);
        }
    }

    private getIdleFrame(direction: string): number {
        switch (direction) {
            case 'north': return 10;
            case 'south': return 0;
            case 'east': return 15;
            case 'west': return 5;
            default: return 0;
        }
    }

    getSprite(): Phaser.GameObjects.Sprite {
        return this.sprite;
    }
}
