import * as Phaser from 'phaser';
import { TauriBridge, WorldMetadata } from '../utils/TauriBridge';

export class MainMenuScene extends Phaser.Scene {
    private worlds: WorldMetadata[] = [];
    private worldsContainer!: Phaser.GameObjects.Container;
    
    // UI state
    private isOverlayActive = false;
    private renameWorldId = "";
    private renameWorldName = "";
    private renameInputText!: Phaser.GameObjects.Text;

    constructor() {
        super({ key: 'MainMenuScene' });
    }

    async create() {
        this.add.text(400, 100, 'PINENOVA', {
            fontSize: '48px', fontFamily: 'monospace', color: '#44ff44', fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(400, 150, 'Select a World to Load', {
            fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        this.worldsContainer = this.add.container(400, 200);
        await this.loadWorlds();

        // Keyboard handler for rename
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

    private async loadWorlds() {
        this.worldsContainer.removeAll(true);
        
        try {
            this.worlds = await TauriBridge.getWorlds();
            
            let y = 0;
            for (const world of this.worlds) {
                const bg = this.add.rectangle(0, y, 500, 60, 0x222222).setInteractive({ useHandCursor: true });
                const nameText = this.add.text(-230, y - 15, world.name, {
                    fontSize: '20px', fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold'
                });
                const dateText = this.add.text(-230, y + 10, `Last played: ${new Date(world.last_played_at).toLocaleString()}`, {
                    fontSize: '14px', fontFamily: 'monospace', color: '#aaaaaa'
                });

                // Load World
                bg.on('pointerdown', async () => {
                    if (this.isOverlayActive) return;
                    try {
                        const id = await TauriBridge.loadWorld(world.world_id);
                        console.log("Loaded world:", id);
                        this.scene.start('PreloadScene');
                    } catch (err) {
                        console.error("Failed to load world:", err);
                        // Silently fail or use HUD
                    }
                });

                // Delete Button
                const delBtn = this.add.text(220, y, '[X]', {
                    fontSize: '20px', fontFamily: 'monospace', color: '#ff4444', backgroundColor: '#441111', padding: { x: 5, y: 5 }
                }).setOrigin(0.5).setInteractive({ useHandCursor: true });

                delBtn.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
                    ptr.event.stopPropagation();
                    if (this.isOverlayActive) return;
                    this.showDeleteConfirm(world.world_id, world.name);
                });

                // Edit Button
                const editBtn = this.add.text(170, y, '[E]', {
                    fontSize: '20px', fontFamily: 'monospace', color: '#44aaff', backgroundColor: '#112244', padding: { x: 5, y: 5 }
                }).setOrigin(0.5).setInteractive({ useHandCursor: true });

                editBtn.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
                    ptr.event.stopPropagation();
                    if (this.isOverlayActive) return;
                    this.showRenamePrompt(world.world_id, world.name);
                });

                this.worldsContainer.add([bg, nameText, dateText, editBtn, delBtn]);
                y += 70;
            }

            // Create New World Button
            const newWorldBtn = this.add.text(0, y + 20, '> Create New World <', {
                fontSize: '24px', fontFamily: 'monospace', color: '#44ff44',
                backgroundColor: '#114411', padding: { x: 20, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            newWorldBtn.on('pointerdown', () => {
                if (this.isOverlayActive) return;
                this.scene.start('CreateWorldScene');
            });

            this.worldsContainer.add(newWorldBtn);

        } catch (err) {
            console.error("Failed to fetch worlds:", err);
            const errText = this.add.text(0, 0, 'Error loading worlds', {
                fontSize: '20px', fontFamily: 'monospace', color: '#ff4444'
            }).setOrigin(0.5);
            this.worldsContainer.add(errText);
        }
    }

    private showDeleteConfirm(id: string, name: string) {
        this.isOverlayActive = true;
        const cx = 400; const cy = 300;
        const overlay = this.add.container(cx, cy).setDepth(100);
        
        const bg = this.add.rectangle(0, 0, 400, 150, 0x222222).setStrokeStyle(2, 0xff4444);
        const title = this.add.text(0, -40, `Delete ${name}?`, {fontSize: '24px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5);
        
        const yesBtn = this.add.text(-80, 30, "YES", {fontSize: '24px', color: '#fff', backgroundColor: '#ff4444', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive();
        const noBtn = this.add.text(80, 30, "NO", {fontSize: '24px', color: '#fff', backgroundColor: '#555555', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive();

        yesBtn.on('pointerdown', async () => {
            try {
                await TauriBridge.deleteWorld(id);
                overlay.destroy();
                this.isOverlayActive = false;
                this.loadWorlds();
            } catch (err) { console.error(err); }
        });

        noBtn.on('pointerdown', () => {
            overlay.destroy();
            this.isOverlayActive = false;
        });

        overlay.add([bg, title, yesBtn, noBtn]);
    }

    private showRenamePrompt(id: string, oldName: string) {
        this.isOverlayActive = true;
        this.renameWorldId = id;
        this.renameWorldName = oldName;

        const cx = 400; const cy = 300;
        const overlay = this.add.container(cx, cy).setDepth(100);
        
        const bg = this.add.rectangle(0, 0, 400, 150, 0x222222).setStrokeStyle(2, 0x44aaff);
        const title = this.add.text(0, -40, "Rename World", {fontSize: '20px', color: '#aaa', fontFamily: 'monospace'}).setOrigin(0.5);
        
        this.renameInputText = this.add.text(0, 0, this.renameWorldName + '_', {fontSize: '24px', color: '#fff', backgroundColor: '#333', padding: {x:10, y:5}}).setOrigin(0.5);

        const okBtn = this.add.text(-80, 50, "SAVE", {fontSize: '20px', color: '#fff', backgroundColor: '#22aa22', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive();
        const cancelBtn = this.add.text(80, 50, "CANCEL", {fontSize: '20px', color: '#fff', backgroundColor: '#555555', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive();

        okBtn.on('pointerdown', async () => {
            if (this.renameWorldName.trim() === "") return;
            try {
                await TauriBridge.renameWorld(id, this.renameWorldName.trim());
                overlay.destroy();
                this.isOverlayActive = false;
                this.renameWorldId = "";
                this.loadWorlds();
            } catch (err) { console.error(err); }
        });

        cancelBtn.on('pointerdown', () => {
            overlay.destroy();
            this.isOverlayActive = false;
            this.renameWorldId = "";
        });

        overlay.add([bg, title, this.renameInputText, okBtn, cancelBtn]);
    }
}
