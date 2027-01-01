import * as Phaser from 'phaser';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { ModMenuUI } from '../ui/ModMenuUI';
import { SkinMenuUI } from '../ui/SkinMenuUI';
import { getUiScale, setUiScale } from '../ui/GameUI';
import { TauriBridge } from '../utils/TauriBridge';
import { getMobileControlStyle, isMobileDevice, toggleMobileControlStyle } from '../utils/Platform';
import { SoundFX } from '../utils/SoundFX';
import bgImg from '../../assets/backgrounds/background.jpeg';
import tittleImg from '../../assets/decorations/tittle_main.png';
import menuMusicFile from '../../assets/audio/music/Where_the_Wildflowers_Bend.mp3';

export class MainMenuScene extends Phaser.Scene {
    // UI state
    private isOverlayActive = false;

    private rootContainer!: Phaser.GameObjects.Container;
    private bgImage!: Phaser.GameObjects.Image;
    private menuMusic!: Phaser.Sound.BaseSound;

    constructor() {
        super({ key: 'MainMenuScene' });
    }

    private createButton(x: number, y: number, text: string, bgColor: number, textColor: string, width: number, height: number, fontSize: string, onClick: () => void): Phaser.GameObjects.Container {
        const btnContainer = this.add.container(x, y);
        
        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(bgColor, 1.0);
        bgGraphics.fillRoundedRect(-width/2, -height/2, width, height, height * 0.25); // 25% border radius
        
        const bgInput = this.add.rectangle(0, 0, width, height, 0x000000, 0).setInteractive({ useHandCursor: true });
        bgInput.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            ptr.event.stopPropagation();
            onClick();
        });
        
        bgInput.on('pointerover', () => { bgGraphics.alpha = 0.8; });
        bgInput.on('pointerout', () => { bgGraphics.alpha = 1.0; });

        const btnText = this.add.text(0, 0, text, {
            fontSize, fontFamily: '"Pixelify Sans", monospace', color: textColor, fontStyle: 'bold'
        }).setOrigin(0.5);

        btnContainer.add([bgGraphics, bgInput, btnText]);
        return btnContainer;
    }

    preload() {
        this.load.image('menu_bg', bgImg);
        this.load.image('tittle_img', tittleImg);
        this.load.audio('menu_bgm', menuMusicFile);
    }

    async create() {
        SoundFX.attachPhaserMenuSounds(this);
        const existingSound = this.sound.get('menu_bgm');
        if (!existingSound) {
            this.menuMusic = this.sound.add('menu_bgm', { loop: true, volume: 0.36 });
        } else {
            this.menuMusic = existingSound;
        }

        if (!this.menuMusic.isPlaying) {
            this.menuMusic.play();
        }

        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        this.bgImage = this.add.image(cx, cy, 'menu_bg');
        const scaleX = this.cameras.main.width / this.bgImage.width;
        const scaleY = this.cameras.main.height / this.bgImage.height;
        const scale = Math.max(scaleX, scaleY);
        this.bgImage.setScale(scale).setScrollFactor(0);
        this.bgImage.setTint(0xcccccc); // Brighter tint

        this.rootContainer = this.add.container(cx, cy);
        this.applyMenuFit(this.cameras.main.width, this.cameras.main.height);

        const title = this.add.image(0, -215, 'tittle_img');
        // Scale title image if it's too large
        if (title.width > 460) {
            title.setScale(460 / title.width);
        }

        this.rootContainer.add([title]);

        this.scale.on('resize', this.handleResize, this);

        this.createMainMenu();
    }

    private applyMenuFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (h - 20) / 630, (w - 24) / 720);
        this.rootContainer.setScale(Math.max(0.45, fit));
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
            this.applyMenuFit(gameSize.width, gameSize.height);
        }
        if (this.bgImage) {
            this.bgImage.setPosition(gameSize.width / 2, gameSize.height / 2);
            const scaleX = gameSize.width / this.bgImage.width;
            const scaleY = gameSize.height / this.bgImage.height;
            const scale = Math.max(scaleX, scaleY);
            this.bgImage.setScale(scale);
        }
    }

    private createMainMenu() {
        const menuContainer = this.add.container(0, -50);
        this.rootContainer.add(menuContainer);

        let y = -15;
        const spacing = 60;

        const newWorldBtn = this.createButton(0, y, 'Create New World', 0x8f6f4a, '#fff5e6', 360, 48, '26px', () => {
            if (this.isOverlayActive) return;
            if (this.menuMusic) {
                this.menuMusic.stop();
                this.sound.removeByKey('menu_bgm');
            }
            this.scene.start('CreateWorldScene');
        });

        y += spacing;
        const loadWorldBtn = this.createButton(0, y, 'Load Available World', 0x8f6f4a, '#fff5e6', 360, 48, '26px', () => {
            if (this.isOverlayActive) return;
            this.scene.start('LoadWorldScene');
        });

        y += spacing;
        const modsBtn = this.createButton(-95, y, 'Mods & Add-Ons', 0x5da844, '#fff5e6', 175, 48, '20px', () => {
            if (this.isOverlayActive) return;
            this.isOverlayActive = true;
            new ModMenuUI(() => {
                this.isOverlayActive = false;
            });
        });

        const skinsBtn = this.createButton(95, y, 'Skins', 0x5282b8, '#fff5e6', 175, 48, '22px', () => {
            if (this.isOverlayActive) return;
            this.isOverlayActive = true;
            new SkinMenuUI(() => {
                this.isOverlayActive = false;
            });
        });

        y += spacing;
        const settingsBtn = this.createButton(0, y, 'Settings', 0x8f6f4a, '#fff5e6', 360, 48, '26px', () => {
            if (this.isOverlayActive) return;
            this.openSettings();
        });

        y += spacing;
        const helpBtn = this.createButton(0, y, 'Help', 0x8f6f4a, '#fff5e6', 360, 48, '26px', () => {
            if (this.isOverlayActive) return;
            this.showHelpOverlay();
        });

        y += spacing;
        const exitBtn = this.createButton(0, y, 'Exit Game', 0x8f6f4a, '#fff5e6', 360, 50, '28px', async () => {
            if (this.isOverlayActive) return;
            try {
                await TauriBridge.exitApp();
            } catch {
                try {
                    await getCurrentWindow().close();
                } catch (e) {
                    console.error("Failed to exit:", e);
                }
            }
        });

        menuContainer.add([newWorldBtn, loadWorldBtn, modsBtn, skinsBtn, settingsBtn, helpBtn, exitBtn]);
    }

    private async openSettings() {
        this.isOverlayActive = true;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(0x111111, 0.9);
        bgGraphics.fillRoundedRect(-225, -260, 450, 520, 25);
        
        // Invisible input catcher
        const bg = this.add.rectangle(0, 0, 450, 520, 0x000000, 0).setInteractive();
        
        const title = this.add.text(0, -180, 'SETTINGS', {
            fontSize: '32px', fontFamily: '"Pixelify Sans", monospace', color: '#ffffff'
        }).setOrigin(0.5);

        let isFullscreen = false;
        if (!isMobileDevice()) {
            try {
                isFullscreen = await getCurrentWindow().isFullscreen();
            } catch (e) {
                console.warn(e);
            }
        }

        const mobLabel = () => `Kontrol HP: ${getMobileControlStyle() === 'joystick' ? '🕹️ Joystick' : '✚ Panah'}`;
        const fsBtn = isMobileDevice()
            ? this.createButton(0, -100, mobLabel(), 0x1e293b, '#7dd3fc', 320, 50, '20px', () => {
                  toggleMobileControlStyle();
                  (fsBtn.list[2] as Phaser.GameObjects.Text).setText(mobLabel());
              })
            : this.createButton(0, -100, `Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`, 0xdddddd, '#222222', 300, 50, '24px', async () => {
                  try {
                      isFullscreen = !isFullscreen;
                      await getCurrentWindow().setFullscreen(isFullscreen);
                      (fsBtn.list[2] as Phaser.GameObjects.Text).setText(`Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`);
                  } catch (e) {
                      (fsBtn.list[2] as Phaser.GameObjects.Text).setText("Fullscreen: Unsupported");
                      console.error(e);
                  }
              });

        // Zoom Controls
        const zoomLabel = this.add.text(0, -30, 'Camera Zoom', {
            fontSize: '24px', fontFamily: '"Pixelify Sans", monospace', color: '#cccccc'
        }).setOrigin(0.5);

        let currentZoom = this.registry.get('cameraZoom') || (isMobileDevice() ? 1.5 : 2.0);
        const zoomText = this.add.text(0, 10, `${Math.round(currentZoom * 100)}%`, {
            fontSize: '24px', fontFamily: '"Pixelify Sans", monospace', color: '#44ff44', backgroundColor: '#222222', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const trackWidth = 200;
        const sliderTrack = this.add.rectangle(0, 45, trackWidth, 8, 0x555555).setOrigin(0.5);
        
        const getHandleX = (zoom: number) => {
            const pct = (zoom - 1.0) / 4.0; // range 1.0 to 5.0
            return (-trackWidth / 2) + (pct * trackWidth);
        };
        const sliderHandle = this.add.circle(getHandleX(currentZoom), 45, 12, 0xffaa00)
            .setInteractive({ draggable: true, useHandCursor: true });

        const updateZoom = (newZoom: number) => {
            currentZoom = Phaser.Math.Clamp(newZoom, 1.0, 5.0);
            this.registry.set('cameraZoom', currentZoom);
            zoomText.setText(`${Math.round(currentZoom * 100)}%`);
            sliderHandle.x = getHandleX(currentZoom);
        };

        sliderHandle.on('drag', (_pointer: any, dragX: number) => {
            const cx = Phaser.Math.Clamp(dragX, -trackWidth / 2, trackWidth / 2);
            sliderHandle.x = cx;
            const percentage = (cx + (trackWidth / 2)) / trackWidth;
            updateZoom(1.0 + (percentage * 4.0));
        });

        zoomText.on('pointerdown', () => {
            const val = prompt("Enter zoom percentage (100 - 500):", Math.round(currentZoom * 100).toString());
            if (val) {
                const parsed = parseInt(val);
                if (!isNaN(parsed)) updateZoom(parsed / 100);
            }
        });

        // Render Distance Controls
        const rdLabel = this.add.text(0, 100, 'Render Distance (Chunks)', {
            fontSize: '24px', fontFamily: '"Pixelify Sans", monospace', color: '#cccccc'
        }).setOrigin(0.5);

        let currentRD = this.registry.get('renderDistance') || 16;
        const rdText = this.add.text(0, 140, `${currentRD}`, {
            fontSize: '24px', fontFamily: '"Pixelify Sans", monospace', color: '#44ff44', backgroundColor: '#222222', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const rdTrack = this.add.rectangle(0, 175, trackWidth, 8, 0x555555).setOrigin(0.5);
        
        const getRDHandleX = (rd: number) => {
            const pct = (rd - 8) / 248; // range 8 to 256
            return (-trackWidth / 2) + (pct * trackWidth);
        };
        const rdHandle = this.add.circle(getRDHandleX(currentRD), 175, 12, 0x44aaff)
            .setInteractive({ draggable: true, useHandCursor: true });

        const updateRD = (newRD: number) => {
            currentRD = Phaser.Math.Clamp(Math.round(newRD / 8) * 8, 8, 256);
            this.registry.set('renderDistance', currentRD);
            rdText.setText(`${currentRD}`);
            rdHandle.x = getRDHandleX(currentRD);
        };

        rdHandle.on('drag', (_pointer: any, dragX: number) => {
            const cx = Phaser.Math.Clamp(dragX, -trackWidth / 2, trackWidth / 2);
            rdHandle.x = cx;
            const percentage = (cx + (trackWidth / 2)) / trackWidth;
            updateRD(8 + (percentage * 248));
        });

        rdText.on('pointerdown', () => {
            const val = prompt("Enter render distance (8 - 256, multiples of 8):", currentRD.toString());
            if (val) {
                const parsed = parseInt(val);
                if (!isNaN(parsed)) updateRD(parsed);
            }
        });

        // GUI Scale Controls (85% - 160%, default 120% for crisp readability!)
        const guiLabel = this.add.text(0, 200, 'GUI / Ukuran UI:', {
            fontSize: '20px', fontFamily: '"Pixelify Sans", monospace', color: '#cccccc'
        }).setOrigin(0.5);
        const guiValText = this.add.text(0, 232, `${Math.round(getUiScale() * 100)}%`, {
            fontSize: '22px', fontFamily: '"Pixelify Sans", monospace', color: '#ffd35c', backgroundColor: '#222222', padding: { x: 12, y: 4 }
        }).setOrigin(0.5);
        const guiMinus = this.createButton(-95, 232, ' - ', 0x6b4c35, '#fff', 48, 36, '22px', () => {
            setUiScale(getUiScale() - 0.1);
            guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
        });
        const guiPlus = this.createButton(95, 232, ' + ', 0x3d7a2b, '#fff', 48, 36, '22px', () => {
            setUiScale(getUiScale() + 0.1);
            guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
        });

        const closeBtn = this.createButton(0, 285, '[ Back ]', 0x8f6f4a, '#fff5e6', 200, 46, '22px', () => {
            overlay.destroy();
            this.isOverlayActive = false;
        });

        overlay.add([bgGraphics, bg, title, fsBtn, zoomLabel, zoomText, sliderTrack, sliderHandle, rdLabel, rdText, rdTrack, rdHandle, guiLabel, guiValText, guiMinus, guiPlus, closeBtn]);
    }

    private showHelpOverlay() {
        this.isOverlayActive = true;
        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);
        
        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(0x222222, 0.95);
        bgGraphics.fillRoundedRect(-250, -150, 500, 300, 25);

        const bg = this.add.rectangle(0, 0, 500, 300, 0x000000, 0).setInteractive();
        const title = this.add.text(0, -100, "HELP / ABOUT", {fontSize: '32px', color: '#44ff44', fontFamily: '"Pixelify Sans", monospace'}).setOrigin(0.5);
        
        const helpText = this.add.text(0, 0, "Pinenova Engine\n\nWASD - Move Camera\nScroll - Zoom\n\nMore features coming soon!", {
            fontSize: '24px', color: '#ffffff', fontFamily: '"Pixelify Sans", monospace', align: 'center'
        }).setOrigin(0.5);

        const closeBtn = this.createButton(0, 100, "CLOSE", 0x8f6f4a, '#fff5e6', 140, 50, '24px', () => {
            overlay.destroy();
            this.isOverlayActive = false;
        });

        overlay.add([bgGraphics, bg, title, helpText, closeBtn]);
    }
}
