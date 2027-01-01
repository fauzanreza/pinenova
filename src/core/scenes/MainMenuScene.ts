import * as Phaser from 'phaser';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { ModMenuUI } from '../ui/ModMenuUI';
import { SkinMenuUI } from '../ui/SkinMenuUI';
import { getUiScale, setUiScale } from '../ui/GameUI';
import { CozyMenuUI } from '../ui/CozyMenuUI';
import { TauriBridge } from '../utils/TauriBridge';
import {
    getMobileControlScale,
    getMobileControlStyle,
    isMobileDevice,
    setMobileControlScale,
    toggleMobileControlStyle,
} from '../utils/Platform';
import { SoundFX } from '../utils/SoundFX';
import bgImg from '../../assets/backgrounds/background.jpeg';
import tittleImg from '../../assets/decorations/tittle_main.png';
import menuMusicFile from '../../assets/audio/music/Where_the_Wildflowers_Bend.mp3';

interface MenuCloud {
    sprite: Phaser.GameObjects.Image;
    speed: number;
    yFrac: number;
}

interface MenuBird {
    sprite: Phaser.GameObjects.Image;
    speed: number;
    baseYFrac: number;
    phase: number;
    flapTimer: number;
    wingUp: boolean;
}

interface MenuMote {
    sprite: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    phase: number;
}

export class MainMenuScene extends Phaser.Scene {
    private isOverlayActive = false;

    private rootContainer!: Phaser.GameObjects.Container;
    private bgImage!: Phaser.GameObjects.Image;
    private menuMusic!: Phaser.Sound.BaseSound;
    private versionText!: Phaser.GameObjects.Text;

    // Living atmospheric sky & valley animations (O(1) fixed pool)
    private clouds: MenuCloud[] = [];
    private birds: MenuBird[] = [];
    private motes: MenuMote[] = [];

    constructor() {
        super({ key: 'MainMenuScene' });
    }

    preload() {
        this.load.image('menu_bg', bgImg);
        this.load.image('tittle_img', tittleImg);
        this.load.audio('menu_bgm', menuMusicFile);
    }

    async create() {
        this.clouds = [];
        this.birds = [];
        this.motes = [];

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

        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const cx = w / 2;
        const cy = h / 2;

        // Smooth warm fade-in from Zan's Studio splash screen
        this.cameras.main.fadeIn(460, 255, 255, 255);

        // Scenic valley & mountain backdrop
        this.bgImage = this.add.image(cx, cy, 'menu_bg').setScrollFactor(0);
        this.fitBackground(w, h);
        this.bgImage.setTint(0xf2eadf);

        // Subtle warm sunlit gradient veil at top & bottom for crisp contrast
        this.ensureAtmosphereTextures();
        this.spawnLivingAtmosphere(w, h);

        this.rootContainer = this.add.container(cx, cy).setDepth(20);
        this.applyMenuFit(w, h);

        // Preserve original Pinenova logo with a serene gentle floating breath
        const title = this.add.image(0, -212, 'tittle_img');
        if (title.width > 450) {
            title.setScale(450 / title.width);
        }
        this.tweens.add({
            targets: title,
            y: -206,
            duration: 2400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        this.rootContainer.add([title]);

        // Subtle studio & version badge at bottom-right
        this.versionText = this.add
            .text(w - 14, h - 10, "v1.2.1  •  Zan's Studio", {
                fontSize: '12px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fff5e0',
                shadow: { offsetX: 0, offsetY: 1, color: '#1b0f06', blur: 0, fill: true },
            })
            .setOrigin(1, 1)
            .setAlpha(0.78)
            .setDepth(25);

        this.scale.on('resize', this.handleResize, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', this.handleResize, this);
        });

        this.createMainMenu();
    }

    update(_time: number, delta: number) {
        const dt = Math.min(delta, 50) / 1000;
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;

        // Drift clouds smoothly across the upper mountain sky
        for (const c of this.clouds) {
            c.sprite.x += c.speed * dt;
            if (c.sprite.x - c.sprite.displayWidth * 0.5 > w + 40) {
                c.sprite.x = -c.sprite.displayWidth * 0.5 - 30;
                c.sprite.y = h * c.yFrac;
            }
        }

        // Glide & flap distant valley birds
        for (const b of this.birds) {
            b.sprite.x += b.speed * dt;
            b.phase += dt * 2.4;
            b.sprite.y = h * b.baseYFrac + Math.sin(b.phase) * 7;
            b.flapTimer += dt;
            if (b.flapTimer >= 0.24) {
                b.flapTimer = 0;
                b.wingUp = !b.wingUp;
                b.sprite.setTexture(b.wingUp ? 'menu_bird_up' : 'menu_bird_down');
            }
            if (b.sprite.x > w + 40) {
                b.sprite.x = -40 - Math.random() * 140;
                b.baseYFrac = 0.08 + Math.random() * 0.24;
            }
        }

        // Gently float warm sunlit pollen / firefly motes
        for (const m of this.motes) {
            m.phase += dt * 1.6;
            m.sprite.x += (m.vx + Math.sin(m.phase) * 6) * dt;
            m.sprite.y += m.vy * dt;
            m.sprite.setAlpha(0.28 + 0.34 * (0.5 + 0.5 * Math.sin(m.phase * 1.5)));
            if (m.sprite.y < -12) {
                m.sprite.y = h + 12;
                m.sprite.x = Math.random() * w;
            }
            if (m.sprite.x > w + 12) m.sprite.x = -12;
            if (m.sprite.x < -12) m.sprite.x = w + 12;
        }
    }

    private ensureAtmosphereTextures() {
        // Fluffy handcrafted pixel cloud
        if (!this.textures.exists('menu_cloud')) {
            const tex = this.textures.createCanvas('menu_cloud', 64, 24);
            if (tex) {
                const ctx = tex.getContext();
                ctx.imageSmoothingEnabled = false;
                const fill = (x: number, y: number, w: number, h: number, c: string) => {
                    ctx.fillStyle = c;
                    ctx.fillRect(x, y, w, h);
                };
                // Soft warm shadow base
                fill(6, 15, 52, 6, 'rgba(215, 224, 238, 0.78)');
                fill(10, 19, 44, 3, 'rgba(195, 208, 228, 0.65)');
                // Main bright sunlit puffs
                fill(12, 8, 16, 10, 'rgba(255, 253, 248, 0.92)');
                fill(24, 4, 18, 14, 'rgba(255, 254, 250, 0.95)');
                fill(38, 9, 16, 9, 'rgba(255, 252, 244, 0.90)');
                fill(6, 12, 50, 6, 'rgba(255, 253, 248, 0.92)');
                // Crisp top highlight
                fill(26, 4, 12, 2, 'rgba(255, 255, 255, 0.98)');
                fill(14, 8, 10, 2, 'rgba(255, 255, 255, 0.94)');
                tex.refresh();
            }
        }

        // Crisp 2-frame distant pixel bird
        if (!this.textures.exists('menu_bird_up')) {
            const t1 = this.textures.createCanvas('menu_bird_up', 12, 8);
            if (t1) {
                const ctx = t1.getContext();
                ctx.fillStyle = '#2d3748';
                ctx.fillRect(1, 2, 2, 2);
                ctx.fillRect(3, 3, 2, 2);
                ctx.fillRect(5, 4, 2, 2);
                ctx.fillRect(7, 3, 2, 2);
                ctx.fillRect(9, 2, 2, 2);
                t1.refresh();
            }
        }
        if (!this.textures.exists('menu_bird_down')) {
            const t2 = this.textures.createCanvas('menu_bird_down', 12, 8);
            if (t2) {
                const ctx = t2.getContext();
                ctx.fillStyle = '#2d3748';
                ctx.fillRect(1, 5, 2, 2);
                ctx.fillRect(3, 4, 2, 2);
                ctx.fillRect(5, 3, 2, 2);
                ctx.fillRect(7, 4, 2, 2);
                ctx.fillRect(9, 5, 2, 2);
                t2.refresh();
            }
        }
    }

    private spawnLivingAtmosphere(w: number, h: number) {
        // Normalize cloud & bird visual scale identically across Desktop & Android aspect ratios!
        const vpScale = Math.max(0.75, Math.min(1.65, h / 600));

        // 5 drifting clouds across the mountain peaks
        const cloudDefs = [
            { xFrac: 0.12, yFrac: 0.10, scale: 2.3, alpha: 0.56, speed: 9 },
            { xFrac: 0.45, yFrac: 0.16, scale: 1.8, alpha: 0.48, speed: 6.5 },
            { xFrac: 0.78, yFrac: 0.08, scale: 2.7, alpha: 0.54, speed: 11 },
            { xFrac: 0.28, yFrac: 0.24, scale: 1.5, alpha: 0.40, speed: 5.5 },
            { xFrac: 0.92, yFrac: 0.20, scale: 2.1, alpha: 0.46, speed: 8 },
        ];
        for (const cd of cloudDefs) {
            const sp = this.add
                .image(w * cd.xFrac, h * cd.yFrac, 'menu_cloud')
                .setScale(cd.scale * vpScale)
                .setAlpha(cd.alpha)
                .setDepth(4);
            this.clouds.push({ sprite: sp, speed: cd.speed * vpScale, yFrac: cd.yFrac });
        }

        // 5 peaceful gliding valley birds
        for (let i = 0; i < 5; i++) {
            const yFrac = 0.09 + i * 0.045;
            const sp = this.add
                .image(w * (0.15 + i * 0.18), h * yFrac, i % 2 === 0 ? 'menu_bird_up' : 'menu_bird_down')
                .setScale((1.2 + (i % 3) * 0.24) * vpScale)
                .setAlpha(0.66)
                .setDepth(6);
            this.birds.push({
                sprite: sp,
                speed: (24 + i * 5.5) * vpScale,
                baseYFrac: yFrac,
                phase: i * 1.4,
                flapTimer: (i * 0.09) % 0.24,
                wingUp: i % 2 === 0,
            });
        }

        // 16 subtle sunlit golden pollen motes drifting softly upward
        for (let i = 0; i < 16; i++) {
            const radius = (1.5 + (i % 3) * 0.7) * vpScale;
            const dot = this.add
                .circle(Math.random() * w, Math.random() * h, radius, i % 2 === 0 ? 0xfff3b0 : 0xffffff, 0.42)
                .setDepth(8);
            this.motes.push({
                sprite: dot,
                vx: (4 + Math.random() * 8) * vpScale,
                vy: -(6 + Math.random() * 10) * vpScale,
                phase: Math.random() * Math.PI * 2,
            });
        }
    }

    private fitBackground(w: number, h: number) {
        if (!this.bgImage) return;
        this.bgImage.setPosition(w / 2, h / 2);
        const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
        this.bgImage.setScale(scale);
    }

    private applyMenuFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (h - 20) / 620, (w - 24) / 720);
        this.rootContainer.setScale(Math.max(0.45, fit));
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
            this.applyMenuFit(gameSize.width, gameSize.height);
        }
        this.fitBackground(gameSize.width, gameSize.height);
        if (this.versionText) {
            this.versionText.setPosition(gameSize.width - 14, gameSize.height - 10);
        }
    }

    private createMainMenu() {
        const menuContainer = this.add.container(0, -30);
        this.rootContainer.add(menuContainer);

        // Subtle warm wood-and-glass backing ribbon behind the buttons
        const backing = CozyMenuUI.createWoodPanel(this, 0, 126, 404, 336, {
            style: 'walnut',
            radius: 16,
            alpha: 0.80,
        });
        menuContainer.add(backing);

        let y = 0;
        const spacing = 58;

        const newWorldBtn = CozyMenuUI.createButton(this, 0, y, 'Create New World', {
            width: 356,
            height: 48,
            fontSize: '23px',
            variant: 'pine',
            onClick: () => {
                if (this.isOverlayActive) return;
                if (this.menuMusic) {
                    this.menuMusic.stop();
                    this.sound.removeByKey('menu_bgm');
                }
                this.scene.start('CreateWorldScene');
            },
        });

        y += spacing;
        const loadWorldBtn = CozyMenuUI.createButton(this, 0, y, 'Load Available World', {
            width: 356,
            height: 48,
            fontSize: '23px',
            variant: 'wood',
            onClick: () => {
                if (this.isOverlayActive) return;
                this.scene.start('LoadWorldScene');
            },
        });

        y += spacing;
        const modsBtn = CozyMenuUI.createButton(this, -91, y, 'Mods & Add-Ons', {
            width: 172,
            height: 46,
            fontSize: '18px',
            variant: 'amber',
            onClick: () => {
                if (this.isOverlayActive) return;
                this.isOverlayActive = true;
                new ModMenuUI(() => {
                    this.isOverlayActive = false;
                });
            },
        });

        const skinsBtn = CozyMenuUI.createButton(this, 91, y, 'Skins', {
            width: 172,
            height: 46,
            fontSize: '20px',
            variant: 'slate',
            onClick: () => {
                if (this.isOverlayActive) return;
                this.isOverlayActive = true;
                new SkinMenuUI(() => {
                    this.isOverlayActive = false;
                });
            },
        });

        y += spacing;
        const settingsBtn = CozyMenuUI.createButton(this, -91, y, 'Settings', {
            width: 172,
            height: 46,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                if (this.isOverlayActive) return;
                this.openSettings();
            },
        });

        const helpBtn = CozyMenuUI.createButton(this, 91, y, 'Help', {
            width: 172,
            height: 46,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                if (this.isOverlayActive) return;
                this.showHelpOverlay();
            },
        });

        y += spacing;
        const exitBtn = CozyMenuUI.createButton(this, 0, y, 'Exit Game', {
            width: 356,
            height: 46,
            fontSize: '22px',
            variant: 'crimson',
            onClick: async () => {
                if (this.isOverlayActive) return;
                try {
                    await TauriBridge.exitApp();
                } catch {
                    try {
                        await getCurrentWindow().close();
                    } catch (e) {
                        console.error('Failed to exit:', e);
                    }
                }
            },
        });

        menuContainer.add([
            newWorldBtn.container,
            loadWorldBtn.container,
            modsBtn.container,
            skinsBtn.container,
            settingsBtn.container,
            helpBtn.container,
            exitBtn.container,
        ]);
    }

    private async openSettings() {
        this.isOverlayActive = true;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const mobile = isMobileDevice();
        const panelH = mobile ? 570 : 510;
        const panel = CozyMenuUI.createWoodPanel(this, 0, 10, 470, panelH, { style: 'walnut', radius: 16 });
        const blocker = this.add.rectangle(0, 10, 470, panelH, 0x000000, 0).setInteractive();
        const header = CozyMenuUI.createSectionHeader(this, 0, -panelH / 2 + 44, 'SETTINGS', 260, '24px');

        let isFullscreen = false;
        if (!mobile) {
            try {
                isFullscreen = await getCurrentWindow().isFullscreen();
            } catch (e) {
                console.warn(e);
            }
        }

        const topY = -panelH / 2 + 104;
        const mobLabel = () => `Kontrol HP: ${getMobileControlStyle() === 'joystick' ? 'Joystick' : 'Panah (D-Pad)'}`;
        const topBtn = mobile
            ? CozyMenuUI.createButton(this, 0, topY, mobLabel(), {
                  width: 340,
                  height: 42,
                  fontSize: '18px',
                  variant: 'slate',
                  onClick: () => {
                      toggleMobileControlStyle();
                      topBtn.setLabel(mobLabel());
                  },
              })
            : CozyMenuUI.createButton(this, 0, topY, `Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`, {
                  width: 320,
                  height: 42,
                  fontSize: '20px',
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
              });

        // Camera Zoom
        const zoomY = topY + 56;
        const zoomLabel = this.add
            .text(0, zoomY, 'Camera Zoom', {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);

        let currentZoom = this.registry.get('cameraZoom') || (mobile ? 1.5 : 2.0);
        const zoomText = this.add
            .text(0, zoomY + 28, `${Math.round(currentZoom * 100)}%`, {
                fontSize: '19px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 12, y: 3 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const trackWidth = 230;
        const sliderTrack = this.add.rectangle(0, zoomY + 58, trackWidth, 8, 0x261409).setStrokeStyle(1.5, 0xc99a5b);
        const getHandleX = (zoom: number) => -trackWidth / 2 + ((zoom - 1.0) / 4.0) * trackWidth;
        const sliderHandle = this.add
            .circle(getHandleX(currentZoom), zoomY + 58, 11, 0xf5c242)
            .setStrokeStyle(2, 0x2b1608)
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
        const rdY = zoomY + 96;
        const rdLabel = this.add
            .text(0, rdY, 'Render Distance (Chunks)', {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);

        let currentRD = this.registry.get('renderDistance') || 16;
        const rdText = this.add
            .text(0, rdY + 28, `${currentRD}`, {
                fontSize: '19px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 12, y: 3 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const rdTrack = this.add.rectangle(0, rdY + 58, trackWidth, 8, 0x261409).setStrokeStyle(1.5, 0xc99a5b);
        const getRDHandleX = (rd: number) => -trackWidth / 2 + ((rd - 8) / 248) * trackWidth;
        const rdHandle = this.add
            .circle(getRDHandleX(currentRD), rdY + 58, 11, 0x7dd3fc)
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
        const guiY = rdY + 94;
        const guiLabel = this.add
            .text(0, guiY, 'GUI / Ukuran UI', {
                fontSize: '18px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#f5e6cc',
            })
            .setOrigin(0.5);
        const guiValText = this.add
            .text(0, guiY + 32, `${Math.round(getUiScale() * 100)}%`, {
                fontSize: '19px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                backgroundColor: '#261409',
                padding: { x: 14, y: 4 },
            })
            .setOrigin(0.5);
        const guiMinus = CozyMenuUI.createButton(this, -92, guiY + 32, '-', {
            width: 44,
            height: 34,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                setUiScale(getUiScale() - 0.1);
                guiValText.setText(`${Math.round(getUiScale() * 100)}%`);
            },
        });
        const guiPlus = CozyMenuUI.createButton(this, 92, guiY + 32, '+', {
            width: 44,
            height: 34,
            fontSize: '20px',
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

        // Android Controller Scale right inside Main Menu Settings too
        if (mobile) {
            const padY = guiY + 72;
            const padLbl = this.add
                .text(0, padY, 'Ukuran Kontrol HP', {
                    fontSize: '17px',
                    fontFamily: '"Pixelify Sans", monospace',
                    color: '#f5e6cc',
                })
                .setOrigin(0.5);
            const padVal = this.add
                .text(0, padY + 30, `${Math.round(getMobileControlScale() * 100)}%`, {
                    fontSize: '18px',
                    fontFamily: '"Pixelify Sans", monospace',
                    color: '#fde68a',
                    backgroundColor: '#261409',
                    padding: { x: 14, y: 4 },
                })
                .setOrigin(0.5);
            const padMinus = CozyMenuUI.createButton(this, -92, padY + 30, '-', {
                width: 44,
                height: 32,
                fontSize: '19px',
                variant: 'wood',
                onClick: () => {
                    const next = setMobileControlScale(getMobileControlScale() - 0.1);
                    padVal.setText(`${Math.round(next * 100)}%`);
                },
            });
            const padPlus = CozyMenuUI.createButton(this, 92, padY + 30, '+', {
                width: 44,
                height: 32,
                fontSize: '19px',
                variant: 'pine',
                onClick: () => {
                    const next = setMobileControlScale(getMobileControlScale() + 0.1);
                    padVal.setText(`${Math.round(next * 100)}%`);
                },
            });
            children.push(padLbl, padVal, padMinus.container, padPlus.container);
        }

        const closeBtn = CozyMenuUI.createButton(this, 0, panelH / 2 - 28, 'Back', {
            width: 190,
            height: 42,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                overlay.destroy();
                this.isOverlayActive = false;
            },
        });
        children.push(closeBtn.container);

        overlay.add(children);
    }

    private showHelpOverlay() {
        this.isOverlayActive = true;
        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const panel = CozyMenuUI.createWoodPanel(this, 0, 0, 520, 360, { style: 'parchment', radius: 16 });
        const blocker = this.add.rectangle(0, 0, 520, 360, 0x000000, 0).setInteractive();
        const header = CozyMenuUI.createSectionHeader(this, 0, -134, 'GUIDE & CONTROLS', 300, '22px');

        const helpContent = isMobileDevice()
            ? 'Joystick / Panah  : Bergerak\nKetuk Objek / NPC : Interaksi & Naik Kuda\nTombol Alat       : Tebang, Tambang & Bertani\nTombol Tas / Peta : Inventaris, Craft & Radar\n\nAtur gaya & ukuran kontrol di menu Settings!'
            : 'WASD / Panah     : Berjalan\n1–9 / Scroll     : Pilih Alat & Item\nKlik Kiri / Spasi: Gunakan Alat\nKlik Kanan / F   : Ngobrol, Makan & Naik Kuda\nE / ESC          : Tas & Crafting / Pause';

        const helpText = this.add
            .text(0, 6, helpContent, {
                fontSize: '18px',
                color: '#3b2210',
                fontFamily: '"Pixelify Sans", monospace',
                align: 'center',
                lineSpacing: 8,
            })
            .setOrigin(0.5);

        const closeBtn = CozyMenuUI.createButton(this, 0, 128, 'Close', {
            width: 160,
            height: 42,
            fontSize: '20px',
            variant: 'wood',
            onClick: () => {
                overlay.destroy();
                this.isOverlayActive = false;
            },
        });

        overlay.add([panel, blocker, header, helpText, closeBtn.container]);
    }
}
