import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';
import { getUiScale, setUiScale } from '../ui/GameUI';
import {
    getMobileControlScale,
    getMobileControlStyle,
    isMobileDevice,
    setMobileControlScale,
    toggleMobileControlStyle,
} from '../utils/Platform';
import { SoundFX } from '../utils/SoundFX';
import { getCurrentWindow } from '@tauri-apps/api/window';

/**
 * PauseMenuScene — Overlay menu for saving, settings, and quitting.
 */
export class PauseMenuScene extends Phaser.Scene {
    private rootContainer!: Phaser.GameObjects.Container;
    private isSubMenuOpen = false;

    constructor() {
        super({ key: 'PauseMenuScene' });
    }

    create() {
        SoundFX.attachPhaserMenuSounds(this);
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        this.rootContainer = this.add.container(cx, cy);
        this.applyPauseFit(this.cameras.main.width, this.cameras.main.height);

        // Semi-transparent background overlay (fills the entire screen, so we don't put it in container)
        const bg = this.add.rectangle(0, 0, this.cameras.main.width * 2, this.cameras.main.height * 2, 0x000000, 0.7)
            .setOrigin(0.5)
            .setInteractive();
        this.rootContainer.add(bg);

        // Menu Box
        const box = this.add.rectangle(0, 0, 300, 420, 0x222222)
            .setOrigin(0.5)
            .setStrokeStyle(4, 0x444444);
        this.rootContainer.add(box);

        // Title
        const title = this.add.text(0, -170, 'PAUSED', {
            fontSize: '32px', fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);
        this.rootContainer.add(title);

        const buttons = [
            { text: 'Resume', y: -90, action: () => this.resumeGame() },
            { text: 'Save Game', y: -30, action: () => this.saveGame() },
            { text: 'Settings', y: 30, action: () => this.openSettings() },
            { text: 'Save & Quit', y: 90, action: () => this.quitGame() },
            { text: 'Help', y: 150, action: () => this.openHelp() },
        ];

        for (const btn of buttons) {
            const btnText = this.add.text(0, btn.y, btn.text, {
                fontSize: '20px', fontFamily: 'monospace', color: '#dddddd', backgroundColor: '#333333', padding: { x: 20, y: 10 }
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

            btnText.on('pointerover', () => btnText.setStyle({ color: '#22cc44', backgroundColor: '#444444' }));
            btnText.on('pointerout', () => btnText.setStyle({ color: '#dddddd', backgroundColor: '#333333' }));
            btnText.on('pointerdown', () => {
                if (!this.isSubMenuOpen) btn.action();
            });
            this.rootContainer.add(btnText);
        }

        // Also allow ESC to close the menu
        if (this.input.keyboard) {
            this.input.keyboard.on('keydown-ESC', () => {
                if (!this.isSubMenuOpen) this.resumeGame();
            });
        }

        this.scale.on('resize', this.handleResize, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', this.handleResize, this);
        });
    }

    private applyPauseFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (h - 16) / 720, (w - 24) / 560);
        this.rootContainer.setScale(Math.max(0.42, fit));
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
            this.applyPauseFit(gameSize.width, gameSize.height);
        }
    }

    private resumeGame() {
        this.scene.resume('WorldScene');
        this.scene.stop();
    }

    private async saveGame() {
        try {
            await TauriBridge.saveGame();
            const notification = this.add.text(0, -250, "Game Saved!", {
                fontSize: '24px', fontFamily: 'monospace', color: '#22ff22', backgroundColor: '#111111', padding: {x:10, y:10}
            }).setOrigin(0.5);
            this.rootContainer.add(notification);
            this.time.delayedCall(2000, () => notification.destroy());
        } catch (err) {
            console.error(err);
        }
    }

    private async openSettings() {
        this.isSubMenuOpen = true;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const bg = this.add.rectangle(0, 0, 400, 300, 0x111111)
            .setOrigin(0.5).setStrokeStyle(4, 0xcc8822).setInteractive();
        
        const title = this.add.text(0, -100, 'SETTINGS', {
            fontSize: '24px', fontFamily: 'monospace', color: '#ffffff'
        }).setOrigin(0.5);

        let isFullscreen = false;
        try {
            isFullscreen = await getCurrentWindow().isFullscreen();
        } catch (e) {
            console.warn(e);
        }

        const fsBtnText = `Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`;
        const fsBtn = this.add.text(0, -40, fsBtnText, {
            fontSize: '20px', fontFamily: 'monospace', color: '#dddddd', backgroundColor: '#333333', padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        fsBtn.on('pointerdown', async () => {
            try {
                isFullscreen = !isFullscreen;
                await getCurrentWindow().setFullscreen(isFullscreen);
                fsBtn.setText(`Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`);
            } catch (e) {
                fsBtn.setText("Fullscreen: Unsupported");
                console.error(e);
            }
        });

        // Zoom Controls
        const zoomLabel = this.add.text(0, 20, 'Camera Zoom', {
            fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        let currentZoom = this.registry.get('cameraZoom') || (isMobileDevice() ? 1.5 : 2.0);
        const zoomText = this.add.text(0, 50, `${Math.round(currentZoom * 100)}%`, {
            fontSize: '20px', fontFamily: 'monospace', color: '#44ff44', backgroundColor: '#222222', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        // Slider track and handle
        const trackWidth = 200;
        const sliderTrack = this.add.rectangle(0, 85, trackWidth, 8, 0x555555).setOrigin(0.5);
        
        const getHandleX = (zoom: number) => {
            const pct = (zoom - 1.0) / 4.0; // range 1.0 to 5.0
            return (-trackWidth / 2) + (pct * trackWidth);
        };
        const sliderHandle = this.add.circle(getHandleX(currentZoom), 85, 12, 0xffaa00)
            .setInteractive({ draggable: true, useHandCursor: true });

        const updateZoom = (newZoom: number) => {
            currentZoom = Phaser.Math.Clamp(newZoom, 1.0, 5.0);
            this.registry.set('cameraZoom', currentZoom);
            zoomText.setText(`${Math.round(currentZoom * 100)}%`);
            sliderHandle.x = getHandleX(currentZoom);
            
            // Apply instantly to WorldScene if it exists
            const worldScene = this.scene.get('WorldScene');
            if (worldScene && worldScene.cameras.main) {
                worldScene.cameras.main.setZoom(currentZoom);
            }
        };

        // Drag event
        sliderHandle.on('drag', (_pointer: any, dragX: number) => {
            const cx = Phaser.Math.Clamp(dragX, -trackWidth / 2, trackWidth / 2);
            sliderHandle.x = cx;
            const percentage = (cx + (trackWidth / 2)) / trackWidth;
            updateZoom(1.0 + (percentage * 4.0));
        });

        // Click to type manually
        zoomText.on('pointerdown', () => {
            const val = prompt("Enter zoom percentage (100 - 500):", Math.round(currentZoom * 100).toString());
            if (val) {
                const parsed = parseInt(val);
                if (!isNaN(parsed)) updateZoom(parsed / 100);
            }
        });

        // --- Render Distance Controls ---
        const rdLabel = this.add.text(0, 110, 'Render Distance (Chunks)', {
            fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        let currentRD = this.registry.get('renderDistance') || 16; // default 16 chunks
        const rdText = this.add.text(0, 140, `${currentRD}`, {
            fontSize: '20px', fontFamily: 'monospace', color: '#44ff44', backgroundColor: '#222222', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const rdTrack = this.add.rectangle(0, 175, trackWidth, 8, 0x555555).setOrigin(0.5);
        
        const getRDHandleX = (rd: number) => {
            const pct = (rd - 8) / 248; // range 8 to 256
            return (-trackWidth / 2) + (pct * trackWidth);
        };
        const rdHandle = this.add.circle(getRDHandleX(currentRD), 175, 12, 0x44aaff)
            .setInteractive({ draggable: true, useHandCursor: true });

        const updateRD = (newRD: number) => {
            currentRD = Phaser.Math.Clamp(Math.round(newRD / 8) * 8, 8, 256); // snap to multiples of 8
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

        // --- GUI / UI Scale Controls (85% - 160%) ---
        const guiLabel = this.add.text(0, 205, 'GUI / Ukuran UI', {
            fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);
        const guiValText = this.add.text(0, 235, `${Math.round(getUiScale() * 100)}%`, {
            fontSize: '20px', fontFamily: 'monospace', color: '#ffd35c', backgroundColor: '#222222', padding: { x: 10, y: 4 }
        }).setOrigin(0.5);
        const guiMinus = this.add.text(-80, 235, ' [ - ] ', {
            fontSize: '20px', fontFamily: 'monospace', color: '#fff', backgroundColor: '#553322', padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const guiPlus = this.add.text(80, 235, ' [ + ] ', {
            fontSize: '20px', fontFamily: 'monospace', color: '#fff', backgroundColor: '#226633', padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        guiMinus.on('pointerdown', () => {
            setUiScale(getUiScale() - 0.1);
            guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
        });
        guiPlus.on('pointerdown', () => {
            setUiScale(getUiScale() + 0.1);
            guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
        });

        const mobCtrlLabel = () =>
            `Kontrol HP: ${getMobileControlStyle() === 'joystick' ? '🕹️ Joystick' : '✚ Panah (D-Pad)'}`;
        const mobCtrlBtn = this.add.text(0, 276, mobCtrlLabel(), {
            fontSize: '15px', fontFamily: 'monospace', color: '#fde68a', backgroundColor: '#5c3a21', padding: { x: 12, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        mobCtrlBtn.on('pointerdown', () => {
            toggleMobileControlStyle();
            mobCtrlBtn.setText(mobCtrlLabel());
        });

        const padScaleLabel = this.add.text(0, 314, 'Ukuran Kontrol HP:', {
            fontSize: '15px', fontFamily: 'monospace', color: '#cccccc'
        }).setOrigin(0.5);
        const padScaleVal = this.add.text(0, 344, `${Math.round(getMobileControlScale() * 100)}%`, {
            fontSize: '18px', fontFamily: 'monospace', color: '#ffd35c', backgroundColor: '#222222', padding: { x: 10, y: 4 }
        }).setOrigin(0.5);
        const padMinus = this.add.text(-80, 344, ' [ - ] ', {
            fontSize: '18px', fontFamily: 'monospace', color: '#fff', backgroundColor: '#553322', padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const padPlus = this.add.text(80, 344, ' [ + ] ', {
            fontSize: '18px', fontFamily: 'monospace', color: '#fff', backgroundColor: '#226633', padding: { x: 6, y: 4 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        padMinus.on('pointerdown', () => {
            const next = setMobileControlScale(getMobileControlScale() - 0.1);
            padScaleVal.setText(`${Math.round(next * 100)}%`);
        });
        padPlus.on('pointerdown', () => {
            const next = setMobileControlScale(getMobileControlScale() + 0.1);
            padScaleVal.setText(`${Math.round(next * 100)}%`);
        });

        const closeBtn = this.add.text(0, 392, '[ Back ]', {
            fontSize: '20px', fontFamily: 'monospace', color: '#ff4444', backgroundColor: '#333333', padding: { x: 20, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => {
            overlay.destroy();
            this.isSubMenuOpen = false;
        });

        // Expand background cleanly (rootContainer auto-fits on Android!)
        bg.setSize(420, 680);
        bg.setY(40);
        title.setY(-265);
        fsBtn.setY(-195);
        zoomLabel.setY(-135);
        zoomText.setY(-105);
        sliderTrack.setY(-70);
        sliderHandle.setY(-70);
        rdLabel.setY(-5);
        rdText.setY(25);
        rdTrack.setY(60);
        rdHandle.setY(60);
        guiLabel.setY(125);
        guiValText.setY(160);
        guiMinus.setY(160);
        guiPlus.setY(160);
        mobCtrlBtn.setY(218);
        padScaleLabel.setY(258);
        padScaleVal.setY(288);
        padMinus.setY(288);
        padPlus.setY(288);
        closeBtn.setY(344);

        overlay.add([bg, title, fsBtn, zoomLabel, zoomText, sliderTrack, sliderHandle, rdLabel, rdText, rdTrack, rdHandle, guiLabel, guiValText, guiMinus, guiPlus, mobCtrlBtn, padScaleLabel, padScaleVal, padMinus, padPlus, closeBtn]);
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

[ KONTROL ALA MINECRAFT ]
WASD / Panah     : Jalan
1-9 / Scroll     : Pilih Alat / Makanan
Klik Kiri / Spasi: Pakai Alat (Tebang/Tambang/Cangkul/Tanam)
Klik Kanan / F   : Ngobrol / Beri Hadiah NPC / Elus Hewan / Makan
E / Tombol •••   : Buka Tas, Crafting & Sosial/Keluarga
ESC              : Pause / Tutup Menu

[ TIPS ]
- Beri hadiah favorit ke warga untuk +1 Hati penuh!
- 5 Hati = Pacaran, 8 Hati + Bunga/Selai = Menikah & Punya Anak.
- Semua Tas, Hubungan, Keluarga & Lahan tersimpan saat Save!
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
