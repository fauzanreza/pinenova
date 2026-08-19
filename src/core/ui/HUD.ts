import * as Phaser from 'phaser';

/**
 * HUD — Heads-Up Display overlay.
 * Shows player coordinates, game time, and interaction hints.
 * Follows the UI principle: UI → Command → Rust → State → Event → UI update.
 * The HUD only READS state, never writes it.
 */
export class HUD {
    private coordsText: Phaser.GameObjects.Text;
    private timeText: Phaser.GameObjects.Text;
    private messageText: Phaser.GameObjects.Text;
    private messageTimer: number = 0;

    constructor(scene: Phaser.Scene) {
        const style = {
            fontSize: '14px',
            fontFamily: 'monospace',
            color: '#ffffff',
            backgroundColor: '#00000088',
            padding: { x: 8, y: 4 },
        };

        this.coordsText = scene.add.text(10, 10, '', style)
            .setScrollFactor(0)
            .setDepth(10000);

        this.timeText = scene.add.text(10, 36, '', style)
            .setScrollFactor(0)
            .setDepth(10000);

        this.messageText = scene.add.text(400, 560, '', {
            ...style,
            fontSize: '16px',
        })
            .setOrigin(0.5, 1)
            .setScrollFactor(0)
            .setDepth(10000)
            .setAlpha(0);
    }

    updateCoords(x: number, y: number, direction: string) {
        this.coordsText.setText(`Pos: (${x}, ${y})  Dir: ${direction}`);
    }

    updateTime(timeStr: string, day: number, period: string) {
        this.timeText.setText(`Day ${day}  ${timeStr}  [${period}]`);
    }

    showMessage(msg: string, duration: number = 2000) {
        this.messageText.setText(msg);
        this.messageText.setAlpha(1);
        this.messageTimer = duration;
    }

    update(delta: number) {
        if (this.messageTimer > 0) {
            this.messageTimer -= delta;
            if (this.messageTimer <= 0) {
                this.messageText.setAlpha(0);
            }
        }
    }
}
