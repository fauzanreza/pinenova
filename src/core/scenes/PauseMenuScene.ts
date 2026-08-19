import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';

/**
 * PauseMenuScene — Overlay menu for saving, settings, and quitting.
 */
export class PauseMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PauseMenuScene' });
    }

    create() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        // Semi-transparent background overlay
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.7)
            .setOrigin(0, 0)
            .setInteractive(); // Block clicks to the scene below

        // Menu Box
        this.add.rectangle(cx, cy, 300, 420, 0x222222)
            .setOrigin(0.5)
            .setStrokeStyle(4, 0x444444);

        // Title
        this.add.text(cx, cy - 170, 'PAUSED', {
            fontSize: '32px',
            fontFamily: 'monospace',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const buttons = [
            { text: 'Resume', y: cy - 90, action: () => this.resumeGame() },
            { text: 'Save Game', y: cy - 30, action: () => this.saveGame() },
            { text: 'Settings', y: cy + 30, action: () => this.openSettings() },
            { text: 'Save & Quit', y: cy + 90, action: () => this.quitGame() },
            { text: 'Help', y: cy + 150, action: () => this.openHelp() },
        ];

        for (const btn of buttons) {
            const btnText = this.add.text(cx, btn.y, btn.text, {
                fontSize: '20px',
                fontFamily: 'monospace',
                color: '#dddddd',
                backgroundColor: '#333333',
                padding: { x: 20, y: 10 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

            btnText.on('pointerover', () => btnText.setStyle({ color: '#22cc44', backgroundColor: '#444444' }));
            btnText.on('pointerout', () => btnText.setStyle({ color: '#dddddd', backgroundColor: '#333333' }));
            btnText.on('pointerdown', btn.action);
        }

        // Also allow ESC to close the menu
        if (this.input.keyboard) {
            this.input.keyboard.on('keydown-ESC', () => this.resumeGame());
        }
    }

    private resumeGame() {
        this.scene.resume('WorldScene');
        this.scene.stop();
    }

    private async saveGame() {
        try {
            const msg = await TauriBridge.saveGame();
            const notification = this.add.text(400, 100, "Game Saved!", {
                fontSize: '24px', fontFamily: 'monospace', color: '#22ff22', backgroundColor: '#111111', padding: {x:10, y:10}
            }).setOrigin(0.5);
            this.time.delayedCall(2000, () => notification.destroy());
        } catch (err) {
            const notification = this.add.text(400, 100, "Failed to save!", {
                fontSize: '24px', fontFamily: 'monospace', color: '#ff2222', backgroundColor: '#111111', padding: {x:10, y:10}
            }).setOrigin(0.5);
            this.time.delayedCall(3000, () => notification.destroy());
            console.error("Failed to save:", err);
        }
    }

    private openSettings() {
        const notification = this.add.text(400, 100, "Settings menu coming soon!", {
            fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00', backgroundColor: '#111111', padding: {x:10, y:10}
        }).setOrigin(0.5);
        this.time.delayedCall(2000, () => notification.destroy());
    }

    private async quitGame() {
        try {
            await TauriBridge.saveGame();
            this.scene.stop('WorldScene');
            this.scene.start('MainMenuScene');
        } catch (err) {
            const notification = this.add.text(400, 100, "Failed to save before quitting: " + err, {
                fontSize: '24px', fontFamily: 'monospace', color: '#ff2222', backgroundColor: '#111111', padding: {x:10, y:10}
            }).setOrigin(0.5);
            this.time.delayedCall(3000, () => notification.destroy());
        }
    }

    private openHelp() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        // Help Overlay Background
        const helpBg = this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.9)
            .setOrigin(0, 0)
            .setInteractive(); // Blocks clicks to the pause menu

        // Help Box
        const helpBox = this.add.rectangle(cx, cy, 500, 400, 0x111111)
            .setOrigin(0.5)
            .setStrokeStyle(4, 0x22cc44);

        // Help Text
        const helpContent = `
=== PINENOVA HELP ===

[ CONTROLS ]
W/A/S/D or Arrow Keys : Move Character
E                     : Interact with objects
ESC                   : Pause Game / Menu

[ INFORMATION ]
- Time progresses automatically during the day.
- Changes you make in the world are saved per world.
- Use the Pause Menu to manually save your game.
- "Save & Quit" will safely return you to the menu.

Click [Close] to return.
        `;

        const text = this.add.text(cx, cy - 30, helpContent.trim(), {
            fontSize: '16px',
            fontFamily: 'monospace',
            color: '#ffffff',
            align: 'left',
            lineSpacing: 10
        }).setOrigin(0.5);

        // Close Button
        const closeBtn = this.add.text(cx, cy + 150, '[ Close ]', {
            fontSize: '20px',
            fontFamily: 'monospace',
            color: '#ff4444',
            backgroundColor: '#333333',
            padding: { x: 20, y: 10 }
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => {
            helpBg.destroy();
            helpBox.destroy();
            text.destroy();
            closeBtn.destroy();
        });
    }
}
