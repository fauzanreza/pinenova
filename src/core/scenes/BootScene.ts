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
        this.cameras.main.setBackgroundColor('#ffffff');
        this.scene.start('SplashScene');
    }
}
