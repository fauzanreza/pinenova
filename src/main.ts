import * as Phaser from 'phaser';
import { BootScene } from './core/scenes/BootScene';
import { SplashScene } from './core/scenes/SplashScene';
import { MainMenuScene } from './core/scenes/MainMenuScene';
import { CreateWorldScene } from './core/scenes/CreateWorldScene';
import { LoadWorldScene } from './core/scenes/LoadWorldScene';
import { PreloadScene } from './core/scenes/PreloadScene';
import { IntroScene } from './core/scenes/IntroScene';
import { WorldScene } from './core/scenes/WorldScene';
import { InteriorScene } from './core/scenes/InteriorScene';
import { MineScene } from './core/scenes/MineScene';
import { WeddingScene } from './core/scenes/WeddingScene';
import { RomanceScene } from './core/scenes/RomanceScene';
import { PauseMenuScene } from './core/scenes/PauseMenuScene';
import { HD2DPostFXPipeline } from './core/rendering/HD2DPostFXPipeline';
import { HD2DSpritePipeline } from './core/rendering/HD2DSpritePipeline';
import { CursorManager } from './core/ui/CursorManager';
import { SoundFX } from './core/utils/SoundFX';

CursorManager.init();
SoundFX.installGlobalUISounds();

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
    scene: [BootScene, SplashScene, MainMenuScene, LoadWorldScene, CreateWorldScene, PreloadScene, IntroScene, WorldScene, InteriorScene, MineScene, WeddingScene, RomanceScene, PauseMenuScene],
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
    pipeline: { HD2DPostFX: HD2DPostFXPipeline, HD2DSprite: HD2DSpritePipeline } as any,
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: '100%',
        height: '100%',
    },
};

document.fonts.ready.then(() => {
    new Phaser.Game(config);
});
