import * as Phaser from 'phaser';
import { TauriBridge, WorldMetadata } from '../utils/TauriBridge';
import { getCurrentWindow } from '@tauri-apps/api/window';

export class MainMenuScene extends Phaser.Scene {
    private worlds: WorldMetadata[] = [];
    private worldsContainer!: Phaser.GameObjects.Container;
    
    // UI state
    private isOverlayActive = false;
    private renameWorldId = "";
    private renameWorldName = "";
    private renameInputText!: Phaser.GameObjects.Text;

    private rootContainer!: Phaser.GameObjects.Container;

    constructor() {
        super({ key: 'MainMenuScene' });
    }

    async create() {
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        this.rootContainer = this.add.container(cx, cy);

        const title = this.add.text(0, -200, 'PINENOVA', {
            fontSize: '48px', fontFamily: 'monospace', color: '#44ff44', fontStyle: 'bold'
        }).setOrigin(0.5);

        const subtitle = this.add.text(0, -150, 'Select a World to Load', {
            fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        this.worldsContainer = this.add.container(0, -100);
        
        this.rootContainer.add([title, subtitle, this.worldsContainer]);

        // Handle window resize dynamically
        this.scale.on('resize', this.handleResize, this);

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

    private handleResize(gameSize: Phaser.Structs.Size) {
        if (this.rootContainer) {
            this.rootContainer.setPosition(gameSize.width / 2, gameSize.height / 2);
        }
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

            // Settings Button
            const settingsBtn = this.add.text(0, y + 80, '[ Settings ]', {
                fontSize: '20px', fontFamily: 'monospace', color: '#dddddd', backgroundColor: '#333333', padding: { x: 20, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            settingsBtn.on('pointerdown', () => {
                if (this.isOverlayActive) return;
                this.openSettings();
            });

            // Exit Game Button
            const exitBtn = this.add.text(0, y + 140, '[ Exit Game ]', {
                fontSize: '20px', fontFamily: 'monospace', color: '#ff4444', backgroundColor: '#333333', padding: { x: 20, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            exitBtn.on('pointerdown', async () => {
                if (this.isOverlayActive) return;
                try {
                    getCurrentWindow().close();
                } catch (e) {
                    console.error("Failed to exit:", e);
                }
            });

            this.worldsContainer.add([newWorldBtn, settingsBtn, exitBtn]);

        } catch (err) {
            console.error("Failed to fetch worlds:", err);
            const errText = this.add.text(0, 0, 'Error loading worlds', {
                fontSize: '20px', fontFamily: 'monospace', color: '#ff4444'
            }).setOrigin(0.5);
            this.worldsContainer.add(errText);
        }
    }

    private async openSettings() {
        this.isOverlayActive = true;

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);

        const bg = this.add.rectangle(0, 0, 400, 480, 0x111111)
            .setOrigin(0.5).setStrokeStyle(4, 0xcc8822).setInteractive();
        
        const title = this.add.text(0, -160, 'SETTINGS', {
            fontSize: '24px', fontFamily: 'monospace', color: '#ffffff'
        }).setOrigin(0.5);

        let isFullscreen = false;
        try {
            isFullscreen = await getCurrentWindow().isFullscreen();
        } catch (e) {
            console.warn(e);
        }

        const fsBtnText = `Fullscreen: ${isFullscreen ? 'ON' : 'OFF'}`;
        const fsBtn = this.add.text(0, -80, fsBtnText, {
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
        const zoomLabel = this.add.text(0, -20, 'Camera Zoom', {
            fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        let currentZoom = this.registry.get('cameraZoom') || 3.0;
        const zoomText = this.add.text(0, 10, `${Math.round(currentZoom * 100)}%`, {
            fontSize: '20px', fontFamily: 'monospace', color: '#44ff44', backgroundColor: '#222222', padding: { x: 10, y: 5 }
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

        sliderHandle.on('drag', (pointer: any, dragX: number) => {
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
        const rdLabel = this.add.text(0, 110, 'Render Distance (Chunks)', {
            fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
        }).setOrigin(0.5);

        let currentRD = this.registry.get('renderDistance') || 16;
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
            currentRD = Phaser.Math.Clamp(Math.round(newRD / 8) * 8, 8, 256);
            this.registry.set('renderDistance', currentRD);
            rdText.setText(`${currentRD}`);
            rdHandle.x = getRDHandleX(currentRD);
        };

        rdHandle.on('drag', (pointer: any, dragX: number) => {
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

        const closeBtn = this.add.text(0, 220, '[ Back ]', {
            fontSize: '20px', fontFamily: 'monospace', color: '#ff4444', backgroundColor: '#333333', padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => {
            overlay.destroy();
            this.isOverlayActive = false;
        });

        overlay.add([bg, title, fsBtn, zoomLabel, zoomText, sliderTrack, sliderHandle, rdLabel, rdText, rdTrack, rdHandle, closeBtn]);
    }

    private showDeleteConfirm(id: string, name: string) {
        this.isOverlayActive = true;
        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);
        
        const bg = this.add.rectangle(0, 0, 400, 150, 0x222222).setStrokeStyle(2, 0xff4444);
        const title = this.add.text(0, -40, `Delete ${name}?`, {fontSize: '24px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5);
        
        const yesBtn = this.add.text(-80, 30, "YES", {fontSize: '24px', color: '#fff', backgroundColor: '#ff4444', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const noBtn = this.add.text(80, 30, "NO", {fontSize: '24px', color: '#fff', backgroundColor: '#555555', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive({ useHandCursor: true });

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

        const overlay = this.add.container(0, 0).setDepth(100);
        this.rootContainer.add(overlay);
        
        const bg = this.add.rectangle(0, 0, 400, 150, 0x222222).setStrokeStyle(2, 0x44aaff);
        const title = this.add.text(0, -40, "Rename World", {fontSize: '20px', color: '#aaa', fontFamily: 'monospace'}).setOrigin(0.5);
        
        this.renameInputText = this.add.text(0, 0, this.renameWorldName + '_', {fontSize: '24px', color: '#fff', backgroundColor: '#333', padding: {x:10, y:5}}).setOrigin(0.5);

        const okBtn = this.add.text(-80, 50, "SAVE", {fontSize: '20px', color: '#fff', backgroundColor: '#22aa22', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const cancelBtn = this.add.text(80, 50, "CANCEL", {fontSize: '20px', color: '#fff', backgroundColor: '#555555', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive({ useHandCursor: true });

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
