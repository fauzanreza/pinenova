import * as Phaser from 'phaser';

/**
 * BootScene — First scene loaded by Phaser.
 * Displays a loading indicator and transitions to PreloadScene.
 */
export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    create() {
        this.add.text(400, 280, 'PINENOVA', {
            fontSize: '32px',
            fontFamily: 'monospace',
            color: '#22cc44',
        }).setOrigin(0.5);

        this.add.text(400, 320, 'Loading...', {
            fontSize: '16px',
            fontFamily: 'monospace',
            color: '#aaaaaa',
        }).setOrigin(0.5);

        // Transition after a brief moment
        this.time.delayedCall(500, () => {
            this.scene.start('MainMenuScene');
        });
    }
}
