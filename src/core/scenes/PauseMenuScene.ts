import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';
import { getUiScale, setUiScale } from '../ui/GameUI';
import { CozyMenuUI } from '../ui/CozyMenuUI';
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
 * PauseMenuScene — Handcrafted Pinenova Cedar & Parchment overlay menu for saving, settings, help, and quitting.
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

        // Fullscreen dim backdrop
        const dimBg = this.add
            .rectangle(cx, cy, this.cameras.main.width * 3, this.cameras.main.height * 3, 0x120a05, 0.68)
            .setOrigin(0.5)
            .setInteractive();

        this.rootContainer = this.add.container(cx, cy);
        this.applyPauseFit(this.cameras.main.width, this.cameras.main.height);

        // Handcrafted Cedar-Wood Pause Plaque
        const panel = CozyMenuUI.createWoodPanel(this, 0, 0, 360, 444, { style: 'walnut', radius: 16 });
        const header = CozyMenuUI.createSectionHeader(this, 0, -172, 'PAUSED', 240, '26px');
        this.rootContainer.add([panel, header]);

        const buttons: Array<{ text: string; y: number; variant: 'pine' | 'amber' | 'wood' | 'slate' | 'crimson'; action: () => void }> = [
            { text: 'Resume', y: -96, variant: 'pine', action: () => this.resumeGame() },
            { text: 'Save Game', y: -34, variant: 'amber', action: () => this.saveGame() },
            { text: 'Settings', y: 28, variant: 'wood', action: () => this.openSettings() },
            { text: 'Help', y: 90, variant: 'slate', action: () => this.openHelp() },
            { text: 'Save & Quit', y: 152, variant: 'crimson', action: () => this.quitGame() },
        ];

        for (const btn of buttons) {
            const b = CozyMenuUI.createButton(this, 0, btn.y, btn.text, {
                width: 284,
                height: 46,
                fontSize: '21px',
                variant: btn.variant,
                onClick: () => {
                    if (!this.isSubMenuOpen) btn.action();
                },
            });
            this.rootContainer.add(b.container);
        }

        // Allow ESC to resume
        if (this.input.keyboard) {
            this.input.keyboard.on('keydown-ESC', () => {
                if (!this.isSubMenuOpen) this.resumeGame();
            });
        }

        const onResize = (gameSize: Phaser.Structs.Size) => {
            dimBg.setPosition(gameSize.width / 2, gameSize.height / 2);
            dimBg.setSize(gameSize.width * 3, gameSize.height * 3);
            this.handleResize(gameSize);
        };
        this.scale.on('resize', onResize, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', onResize, this);
        });
    }

    private applyPauseFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (h - 16) / 680, (w - 24) / 560);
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
            const toast = CozyMenuUI.createSectionHeader(this, 0, -252, 'Game Saved!', 220, '20px');
            this.rootContainer.add(toast);
            this.tweens.add({
                targets: toast,
                y: -264,
                alpha: 0,
                delay: 1300,
                duration: 450,
                onComplete: () => toast.destroy(),
            });
        } catch (err) {
            console.error(err);
        }
    }

    private async openSettings() {
        this.isSubMenuOpen = true;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const mobile = isMobileDevice();
        const panelH = mobile ? 640 : 560;
        const panel = CozyMenuUI.createWoodPanel(this, 0, 10, 460, panelH, { style: 'walnut', radius: 16 });
        const blocker = this.add.rectangle(0, 10, 460, panelH, 0x000000, 0).setInteractive();
        const header = CozyMenuUI.createSectionHeader(this, 0, -panelH / 2 + 44, 'SETTINGS', 250, '24px');

        let isFullscreen = false;
        if (!mobile) {
            try {
                isFullscreen = await getCurrentWindow().isFullscreen();
            } catch (e) {
                console.warn(e);
            }
        }

        const topY = -panelH / 2 + 104;
        const topBtn = !mobile
            ? CozyMenuUI.createButton(this, 0, topY, `Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`, {
                  width: 310,
                  height: 40,
                  fontSize: '19px',
                  variant: 'amber',
                  onClick: async () => {
                      try {
                          isFullscreen = !isFullscreen;
                          await getCurrentWindow().setFullscreen(isFullscreen);
                          topBtn.setLabel(`Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`);
                      } catch (e) {
                          topBtn.setLabel('Fullscreen: Unsupported');
                          console.error(e);
                      }
                  },
              })
            : CozyMenuUI.createButton(
                  this,
                  0,
                  topY,
                  `Kontrol HP: ${getMobileControlStyle() === 'joystick' ? 'Joystick' : 'Panah (D-Pad)'}`,
                  {
                      width: 330,
                      height: 40,
                      fontSize: '17px',
                      variant: 'slate',
                      onClick: () => {
                          toggleMobileControlStyle();
                          topBtn.setLabel(
                              `Kontrol HP: ${getMobileControlStyle() === 'joystick' ? 'Joystick' : 'Panah (D-Pad)'}`
                          );
                      },
                  }
              );

        // Camera Zoom
        const zoomY = topY + 54;
        const zoomLabel = this.add
            .text(0, zoomY, 'Camera Zoom', {
                fontSize: '17px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);

        let currentZoom = this.registry.get('cameraZoom') || (mobile ? 1.5 : 2.0);
        const zoomText = this.add
            .text(0, zoomY + 26, `${Math.round(currentZoom * 100)}%`, {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 12, y: 3 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const trackWidth = 220;
        const sliderTrack = this.add.rectangle(0, zoomY + 54, trackWidth, 8, 0x261409).setStrokeStyle(1.5, 0xc99a5b);
        const getHandleX = (zoom: number) => -trackWidth / 2 + ((zoom - 1.0) / 4.0) * trackWidth;
        const sliderHandle = this.add
            .circle(getHandleX(currentZoom), zoomY + 54, 11, 0xf5c242)
            .setStrokeStyle(2, 0x2b1608)
            .setInteractive({ draggable: true, useHandCursor: true });

        const updateZoom = (newZoom: number) => {
            currentZoom = Phaser.Math.Clamp(newZoom, 1.0, 5.0);
            this.registry.set('cameraZoom', currentZoom);
            zoomText.setText(`${Math.round(currentZoom * 100)}%`);
            sliderHandle.x = getHandleX(currentZoom);

            const worldScene = this.scene.get('WorldScene');
            if (worldScene && worldScene.cameras.main) {
                worldScene.cameras.main.setZoom(currentZoom);
            }
        };

        sliderHandle.on('drag', (_pointer: any, dragX: number) => {
            const cx = Phaser.Math.Clamp(dragX, -trackWidth / 2, trackWidth / 2);
            sliderHandle.x = cx;
            updateZoom(1.0 + ((cx + trackWidth / 2) / trackWidth) * 4.0);
        });
        zoomText.on('pointerdown', () => {
            const val = prompt('Enter zoom percentage (100 - 500):', Math.round(currentZoom * 100).toString());
            if (val) {
                const parsed = parseInt(val);
                if (!isNaN(parsed)) updateZoom(parsed / 100);
            }
        });

        // Render Distance
        const rdY = zoomY + 90;
        const rdLabel = this.add
            .text(0, rdY, 'Render Distance (Chunks)', {
                fontSize: '17px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);

        let currentRD = this.registry.get('renderDistance') || 16;
        const rdText = this.add
            .text(0, rdY + 26, `${currentRD}`, {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 12, y: 3 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const rdTrack = this.add.rectangle(0, rdY + 54, trackWidth, 8, 0x261409).setStrokeStyle(1.5, 0xc99a5b);
        const getRDHandleX = (rd: number) => -trackWidth / 2 + ((rd - 8) / 248) * trackWidth;
        const rdHandle = this.add
            .circle(getRDHandleX(currentRD), rdY + 54, 11, 0x7dd3fc)
            .setStrokeStyle(2, 0x1e293b)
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
            updateRD(8 + ((cx + trackWidth / 2) / trackWidth) * 248);
        });
        rdText.on('pointerdown', () => {
            const val = prompt('Enter render distance (8 - 256, multiples of 8):', currentRD.toString());
            if (val) {
                const parsed = parseInt(val);
                if (!isNaN(parsed)) updateRD(parsed);
            }
        });

        // GUI Scale
        const guiY = rdY + 90;
        const guiLabel = this.add
            .text(0, guiY, 'GUI / Ukuran UI', {
                fontSize: '17px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);
        const guiValText = this.add
            .text(0, guiY + 30, `${Math.round(getUiScale() * 100)}%`, {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 14, y: 4 },
            })
            .setOrigin(0.5);
        const guiMinus = CozyMenuUI.createButton(this, -90, guiY + 30, '-', {
            width: 44,
            height: 32,
            fontSize: '19px',
            variant: 'wood',
            onClick: () => {
                setUiScale(getUiScale() - 0.1);
                guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
            },
        });
        const guiPlus = CozyMenuUI.createButton(this, 90, guiY + 30, '+', {
            width: 44,
            height: 32,
            fontSize: '19px',
            variant: 'pine',
            onClick: () => {
                setUiScale(getUiScale() + 0.1);
                guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
            },
        });

        const children: Phaser.GameObjects.GameObject[] = [
            panel,
            blocker,
            header,
            topBtn.container,
            zoomLabel,
            zoomText,
            sliderTrack,
            sliderHandle,
            rdLabel,
            rdText,
            rdTrack,
            rdHandle,
            guiLabel,
            guiValText,
            guiMinus.container,
            guiPlus.container,
        ];

        // Mobile Controller Size Slider (visible on Mobile, and also available if user tests touch!)
        if (mobile) {
            const padY = guiY + 72;
            const padScaleLabel = this.add
                .text(0, padY, 'Ukuran Kontrol HP', {
                    fontSize: '17px',
                    fontFamily: '"Pixelify Sans", monospace',
                    color: '#f5e6cc',
                })
                .setOrigin(0.5);
            const padScaleVal = this.add
                .text(0, padY + 30, `${Math.round(getMobileControlScale() * 100)}%`, {
                    fontSize: '18px',
                    fontFamily: '"Pixelify Sans", monospace',
                    color: '#fde68a',
                    backgroundColor: '#261409',
                    padding: { x: 14, y: 4 },
                })
                .setOrigin(0.5);
            const padMinus = CozyMenuUI.createButton(this, -90, padY + 30, '-', {
                width: 44,
                height: 32,
                fontSize: '19px',
                variant: 'wood',
                onClick: () => {
                    const next = setMobileControlScale(getMobileControlScale() - 0.1);
                    padScaleVal.setText(`${Math.round(next * 100)}%`);
                },
            });
            const padPlus = CozyMenuUI.createButton(this, 90, padY + 30, '+', {
                width: 44,
                height: 32,
                fontSize: '19px',
                variant: 'pine',
                onClick: () => {
                    const next = setMobileControlScale(getMobileControlScale() + 0.1);
                    padScaleVal.setText(`${Math.round(next * 100)}%`);
                },
            });
            children.push(padScaleLabel, padScaleVal, padMinus.container, padPlus.container);
        }

        const closeBtn = CozyMenuUI.createButton(this, 0, panelH / 2 - 28, 'Back', {
            width: 190,
            height: 42,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                overlay.destroy();
                this.isSubMenuOpen = false;
            },
        });
        children.push(closeBtn.container);

        overlay.add(children);
    }

    private async quitGame() {
        try {
            await TauriBridge.saveGame();
            this.scene.stop('WorldScene');
            this.scene.start('MainMenuScene');
        } catch (err) {
            const toast = CozyMenuUI.createSectionHeader(this, 0, -252, 'Save Failed!', 240, '18px');
            this.rootContainer.add(toast);
            console.error('Failed to save before quitting:', err);
            this.time.delayedCall(2600, () => toast.destroy());
        }
    }

    private openHelp() {
        this.isSubMenuOpen = true;
        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const panel = CozyMenuUI.createWoodPanel(this, 0, 0, 520, 420, { style: 'parchment', radius: 16 });
        const blocker = this.add.rectangle(0, 0, 520, 420, 0x000000, 0).setInteractive();
        const header = CozyMenuUI.createSectionHeader(this, 0, -166, 'PINENOVA GUIDE', 290, '22px');

        const helpContent = isMobileDevice()
            ? [
                  'Joystick / Panah  : Jalan & Eksplorasi',
                  'Ketuk Objek / NPC : Ngobrol, Petik & Naik Kuda',
                  'Ikon Beliung      : Tebang, Tambang & Bertani',
                  'Ikon Dialog       : Interaksi / Naik-Turun Kuda',
                  'Baris Atas        : Pause, Tas, Peta & Kuda',
                  '',
                  'TIPS: Atur ukuran & gaya kontrol di Settings!',
              ].join('\n')
            : [
                  'WASD / Panah     : Jalan',
                  '1–9 / Scroll     : Pilih Alat / Makanan',
                  'Klik Kiri / Spasi: Pakai Alat (Tebang/Tambang/Tanam)',
                  'Klik Kanan / F   : Ngobrol / Hadiah / Elus / Makan',
                  'E / Tombol •••   : Tas, Crafting & Sosial/Keluarga',
                  'ESC              : Pause / Tutup Menu',
                  '',
                  'TIPS: 5 Hati = Pacaran, 8 Hati = Menikah & Punya Anak!',
              ].join('\n');

        const text = this.add
            .text(0, -6, helpContent, {
                fontSize: '16px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#3b2210',
                align: 'left',
                lineSpacing: 8,
            })
            .setOrigin(0.5);

        const closeBtn = CozyMenuUI.createButton(this, 0, 158, 'Close', {
            width: 170,
            height: 42,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                overlay.destroy();
                this.isSubMenuOpen = false;
            },
        });

        overlay.add([panel, blocker, header, text, closeBtn.container]);
    }
}
