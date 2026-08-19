import * as Phaser from 'phaser';
import { BootScene } from './core/scenes/BootScene';
import { MainMenuScene } from './core/scenes/MainMenuScene';
import { CreateWorldScene } from './core/scenes/CreateWorldScene';
import { PreloadScene } from './core/scenes/PreloadScene';
import { WorldScene } from './core/scenes/WorldScene';
import { PauseMenuScene } from './core/scenes/PauseMenuScene';

/**
 * Pinenova — Entry point.
 * Initializes Phaser with the Boot → MainMenu → CreateWorld → Preload → World scene flow.
 */
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#111111',
    scene: [BootScene, MainMenuScene, CreateWorldScene, PreloadScene, WorldScene, PauseMenuScene],
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
        },
    },
    render: {
        pixelArt: true,
        antialias: false,
    },
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: '100%',
        height: '100%',
    },
};

new Phaser.Game(config);
