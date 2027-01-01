import * as Phaser from 'phaser';
import { TauriBridge, WorldMetadata } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import bgImg from '../../assets/backgrounds/background.jpeg';

export class LoadWorldScene extends Phaser.Scene {
    private worlds: WorldMetadata[] = [];
    private worldsContainer!: Phaser.GameObjects.Container;
    
    // UI state
    private isOverlayActive = false;
    private renameWorldId = "";
    private renameWorldName = "";
    private renameInputText!: Phaser.GameObjects.Text;

    private rootContainer!: Phaser.GameObjects.Container;
    private bgImage!: Phaser.GameObjects.Image;

    constructor() {
        super({ key: 'LoadWorldScene' });
    }

    private createButton(x: number, y: number, text: string, bgColor: number, textColor: string, width: number, height: number, fontSize: string, onClick: () => void): Phaser.GameObjects.Container {
        const btnContainer = this.add.container(x, y);
        
        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(bgColor, 1.0);
        bgGraphics.fillRoundedRect(-width/2, -height/2, width, height, height * 0.25);
        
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
    }

    async create() {
        SoundFX.attachPhaserMenuSounds(this);
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        this.bgImage = this.add.image(cx, cy, 'menu_bg');
        const scaleX = this.cameras.main.width / this.bgImage.width;
        const scaleY = this.cameras.main.height / this.bgImage.height;
        const scale = Math.max(scaleX, scaleY);
        this.bgImage.setScale(scale).setScrollFactor(0);
        this.bgImage.setTint(0xcccccc);

        this.rootContainer = this.add.container(cx, cy);
        this.applyLoadFit(this.cameras.main.width, this.cameras.main.height);

        const title = this.add.text(0, -220, 'LOAD WORLD', {
            fontSize: '48px', fontFamily: '"Pixelify Sans", monospace', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        this.worldsContainer = this.add.container(0, -120);
        
        this.rootContainer.add([title, this.worldsContainer]);

        this.scale.on('resize', this.handleResize, this);

        await this.loadWorlds();

        this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
            if (this.isOverlayActive && this.renameWorldId !== "") {
                if (event.key === 'Backspace') {
                    this.renameWorldName = this.renameWorldName.slice(0, -1);
                } else if (event.key.length === 1 && this.renameWorldName.length < 20 && /[a-zA-Z0-9 ]/.test(event.key)) {
                    this.renameWorldName += event.key;
                }
                this.renameInputText.setText(this.renameWorldName + '_');
            }
        });
    }

    private applyLoadFit(w: number, h: number) {
        if (!this.rootContainer) return;
        const fit = Math.min(1.0, (h - 20) / 620, (w - 24) / 760);
        this.rootContainer.setScale(Math.max(0.45, fit));
    }

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
            this.applyLoadFit(gameSize.width, gameSize.height);
        }
        if (this.bgImage) {
            this.bgImage.setPosition(gameSize.width / 2, gameSize.height / 2);
            const scaleX = gameSize.width / this.bgImage.width;
            const scaleY = gameSize.height / this.bgImage.height;
            const scale = Math.max(scaleX, scaleY);
            this.bgImage.setScale(scale);
        }
    }

    private async loadWorlds() {
        this.worldsContainer.removeAll(true);
        
        try {
            this.worlds = await TauriBridge.getWorlds();
            
            let y = 0;
            for (const world of this.worlds) {
                const bgGraphics = this.add.graphics();
                bgGraphics.fillStyle(0x111111, 0.7);
                bgGraphics.fillRoundedRect(-325, y - 45, 650, 90, 25);
                
                const bg = this.add.rectangle(0, y, 650, 90, 0x000000, 0).setInteractive({ useHandCursor: true });
                const nameText = this.add.text(-290, y - 20, world.name, {
                    fontSize: '28px', fontFamily: '"Pixelify Sans", monospace', color: '#ffffff', fontStyle: 'bold'
                });
                const dateText = this.add.text(-290, y + 15, `Last played: ${new Date(world.last_played_at).toLocaleString()}`, {
                    fontSize: '18px', fontFamily: '"Pixelify Sans", monospace', color: '#aaaaaa'
                });

                bg.on('pointerdown', async () => {
                    if (this.isOverlayActive) return;
                    try {
                        const id = await TauriBridge.loadWorld(world.world_id);
                        console.log("Loaded world:", id);
                        
                        // Stop music before leaving
                        const music = this.sound.get('menu_bgm');
                        if (music) music.stop();
                        
                        this.scene.start('PreloadScene');
                    } catch (err) {
                        console.error("Failed to load world:", err);
                    }
                });

                const editBtn = this.createButton(160, y, 'EDIT', 0x8f6f4a, '#fff5e6', 80, 45, '20px', () => {
                    if (this.isOverlayActive) return;
                    this.showRenamePrompt(world.world_id, world.name);
                });

                const delBtn = this.createButton(255, y, 'DELETE', 0x8f6f4a, '#ff4444', 90, 45, '20px', () => {
                    if (this.isOverlayActive) return;
                    this.showDeleteConfirm(world.world_id, world.name);
                });

                this.worldsContainer.add([bgGraphics, bg, nameText, dateText, editBtn, delBtn]);
                y += 100;
            }

            const backBtn = this.createButton(0, y + 20, '[ Back to Menu ]', 0x8f6f4a, '#fff5e6', 360, 60, '28px', () => {
                if (this.isOverlayActive) return;
                this.scene.start('MainMenuScene');
            });

            this.worldsContainer.add(backBtn);

        } catch (err) {
            console.error("Failed to fetch worlds:", err);
            const errText = this.add.text(0, 0, 'Error loading worlds', {
                fontSize: '24px', fontFamily: '"Pixelify Sans", monospace', color: '#ff4444'
            }).setOrigin(0.5);
            this.worldsContainer.add(errText);
        }
    }

    private showDeleteConfirm(id: string, name: string) {
        this.isOverlayActive = true;
        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);
        
        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(0x222222, 1.0);
        bgGraphics.fillRoundedRect(-225, -100, 450, 200, 25);

        const bg = this.add.rectangle(0, 0, 450, 200, 0x000000, 0).setInteractive();
        const title = this.add.text(0, -50, `Delete ${name}?`, {fontSize: '28px', color: '#fff', fontFamily: '"Pixelify Sans", monospace'}).setOrigin(0.5);
        
        const yesBtn = this.createButton(-100, 50, "YES", 0x8f6f4a, '#ff4444', 140, 50, '28px', async () => {
            try {
                await TauriBridge.deleteWorld(id);
                overlay.destroy();
                this.isOverlayActive = false;
                this.loadWorlds();
            } catch (err) { console.error(err); }
        });

        const noBtn = this.createButton(100, 50, "NO", 0x8f6f4a, '#fff5e6', 140, 50, '28px', () => {
            overlay.destroy();
            this.isOverlayActive = false;
        });

        overlay.add([bgGraphics, bg, title, yesBtn, noBtn]);
    }

    private showRenamePrompt(id: string, oldName: string) {
        this.isOverlayActive = true;
        this.renameWorldId = id;
        this.renameWorldName = oldName;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);
        
        const bgGraphics = this.add.graphics();
        bgGraphics.fillStyle(0x222222, 1.0);
        bgGraphics.fillRoundedRect(-225, -100, 450, 200, 25);

        const bg = this.add.rectangle(0, 0, 450, 200, 0x000000, 0).setInteractive();
        const title = this.add.text(0, -50, "Rename World", {fontSize: '28px', color: '#aaa', fontFamily: '"Pixelify Sans", monospace'}).setOrigin(0.5);
        
        this.renameInputText = this.add.text(0, 0, this.renameWorldName + '_', {fontSize: '32px', color: '#fff', backgroundColor: '#333', padding: {x:10, y:10}}).setOrigin(0.5);

        const okBtn = this.createButton(-100, 60, "SAVE", 0x8f6f4a, '#fff5e6', 150, 50, '24px', async () => {
            if (this.renameWorldName.trim() === "") return;
            try {
                await TauriBridge.renameWorld(id, this.renameWorldName.trim());
                overlay.destroy();
                this.isOverlayActive = false;
                this.renameWorldId = "";
                this.loadWorlds();
            } catch (err) { console.error(err); }
        });

        const cancelBtn = this.createButton(100, 60, "CANCEL", 0x8f6f4a, '#fff5e6', 150, 50, '24px', () => {
            overlay.destroy();
            this.isOverlayActive = false;
            this.renameWorldId = "";
        });

        overlay.add([bgGraphics, bg, title, this.renameInputText, okBtn, cancelBtn]);
    }
}
