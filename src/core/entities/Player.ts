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
    private sprite: Phaser.GameObjects.Rectangle;
    private directionIndicator: Phaser.GameObjects.Triangle;
    private tileSize: number;

    constructor(scene: Phaser.Scene, gridX: number, gridY: number, tileSize: number) {
        this.tileSize = tileSize;
        const px = gridX * tileSize + tileSize / 2;
        const py = gridY * tileSize + tileSize / 2;

        // Player body
        this.sprite = scene.add.rectangle(px, py, tileSize - 4, tileSize - 4, 0x22cc44);
        this.sprite.setDepth(DepthManager.getEntityDepth(gridY));

        // Direction indicator (small triangle showing facing)
        this.directionIndicator = scene.add.triangle(px, py - 12, 0, 8, 4, 0, 8, 8, 0xffffff);
        this.directionIndicator.setDepth(DepthManager.getEntityDepth(gridY, 0.5));
    }

    updateFromState(gridX: number, gridY: number, direction: string) {
        const px = gridX * this.tileSize + this.tileSize / 2;
        const py = gridY * this.tileSize + this.tileSize / 2;

        this.sprite.setPosition(px, py);
        this.sprite.setDepth(DepthManager.getEntityDepth(gridY));

        // Update direction indicator
        let dx = 0, dy = 0;
        switch (direction) {
            case 'north': dy = -14; break;
            case 'south': dy = 14; break;
            case 'east': dx = 14; break;
            case 'west': dx = -14; break;
        }
        this.directionIndicator.setPosition(px + dx, py + dy);
        this.directionIndicator.setDepth(DepthManager.getEntityDepth(gridY, 0.5));
    }

    getSprite(): Phaser.GameObjects.Rectangle {
        return this.sprite;
    }
}
