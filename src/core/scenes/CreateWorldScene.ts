import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

export class CreateWorldScene extends Phaser.Scene {
    private worldName: string = "New World";
    private modeIndex: number = 0; // 0=Survival, 1=Creative
    private sizeIndex: number = 2; // 0=50x50, 1=100x100, 2=Infinite (Default!), 3=Custom
    private terrainIndex: number = 0; // 0=Forest, 1=Desert, 2=Winter
    private structureIndex: number = 1; // 0=None, 1=Village, 2=City

    private modes = [
        { id: "survival", label: "⚔️ Survival (Klasik)", color: "#86efac" },
        { id: "creative", label: "✨ Creative (Bebas & Instan!)", color: "#ffd35c" },
    ];
    private sizes = [
        { label: "50 x 50 (Classic)", w: 50, h: 50, isCustom: false },
        { label: "100 x 100 (Large)", w: 100, h: 100, isCustom: false },
        { label: "Infinite (60M x 60M ∞)", w: 30000000, h: 30000000, isCustom: false },
        { label: "Custom (Click to set)", w: 500, h: 500, isCustom: true }
    ];
    private terrains = ["Forest", "Desert", "Winter"];
    private structures = [
        { id: "None", label: "🌲 Kosong (Alam Liar Perintis)" },
        { id: "Village", label: "🏡 Desa (Lembah Pinus & Kakek Darma)" },
        { id: "City", label: "🏙️ Kota (Grand Boulevard Pinenova)" },
    ];

    private nameText!: Phaser.GameObjects.Text;
    private modeText!: Phaser.GameObjects.Text;
    private sizeText!: Phaser.GameObjects.Text;
    private terrainText!: Phaser.GameObjects.Text;
    private structureText!: Phaser.GameObjects.Text;
    private errorText!: Phaser.GameObjects.Text;

    // Custom size overlay state
    private isCustomSizeOverlayActive = false;
    private customW = "150";
    private customH = "150";
    private customInputFocus: 'w' | 'h' = 'w';
    private customWText!: Phaser.GameObjects.Text;
    private customHText!: Phaser.GameObjects.Text;

    constructor() {
        super({ key: 'CreateWorldScene' });
    }

    create() {
        SoundFX.attachPhaserMenuSounds(this);
        const cx = this.cameras.main.width / 2;
        const cy = this.cameras.main.height / 2;

        const bgImage = this.add.image(cx, cy, 'menu_bg');
        const scaleX = this.cameras.main.width / bgImage.width;
        const scaleY = this.cameras.main.height / bgImage.height;
        const scale = Math.max(scaleX, scaleY);
        bgImage.setScale(scale).setScrollFactor(0);
        bgImage.setTint(0xcccccc);

        // Add a dark semi-transparent panel behind the UI elements so they are readable
        const panelGraphics = this.add.graphics();
        panelGraphics.fillStyle(0x000000, 0.78);
        panelGraphics.fillRoundedRect(cx - 320, 16, 640, 575, 20);

        this.add.text(cx, 44, 'CREATE NEW WORLD', {
            fontSize: '34px', fontFamily: '"Pixelify Sans", monospace', color: '#44ff44', fontStyle: 'bold'
        }).setOrigin(0.5);

        this.errorText = this.add.text(cx, 78, '', {
            fontSize: '16px', fontFamily: '"Pixelify Sans", monospace', color: '#ff4444'
        }).setOrigin(0.5);

        // 1. Name Input
        this.add.text(cx, 102, 'World Name:', { fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        this.nameText = this.add.text(cx, 130, this.worldName + '_', {
            fontSize: '22px', fontFamily: 'monospace', color: '#ffffff', backgroundColor: '#333333', padding: {x: 10, y: 4}
        }).setOrigin(0.5);

        // 1.5. Game Mode Selection (Survival vs Creative!)
        this.add.text(cx, 168, 'Game Mode:', { fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        const modeLeft = this.add.text(cx - 210, 194, '<', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});
        this.modeText = this.add.text(cx, 194, this.modes[this.modeIndex].label, { fontSize: '22px', fontFamily: 'monospace', color: this.modes[this.modeIndex].color }).setOrigin(0.5).setInteractive({useHandCursor: true});
        const modeRight = this.add.text(cx + 210, 194, '>', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});

        const toggleMode = () => {
            if (this.isCustomSizeOverlayActive) return;
            this.modeIndex = (this.modeIndex + 1) % this.modes.length;
            this.modeText.setText(this.modes[this.modeIndex].label);
            this.modeText.setStyle({ color: this.modes[this.modeIndex].color });
        };
        modeLeft.on('pointerdown', toggleMode);
        modeRight.on('pointerdown', toggleMode);
        this.modeText.on('pointerdown', toggleMode);

        // 2. Size Selection
        this.add.text(cx, 234, 'World Size:', { fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        
        const sizeLeft = this.add.text(cx - 210, 260, '<', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});
        this.sizeText = this.add.text(cx, 260, this.sizes[this.sizeIndex].label, { fontSize: '22px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5).setInteractive({useHandCursor: true});
        const sizeRight = this.add.text(cx + 210, 260, '>', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});

        const updateSizeText = () => {
            this.sizeText.setText(this.sizes[this.sizeIndex].label);
            if (this.sizes[this.sizeIndex].isCustom) {
                this.sizeText.setStyle({ color: '#ff4444' });
            } else {
                this.sizeText.setStyle({ color: '#ffffff' });
            }
        };

        sizeLeft.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.sizeIndex = (this.sizeIndex - 1 + this.sizes.length) % this.sizes.length;
            updateSizeText();
        });
        sizeRight.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.sizeIndex = (this.sizeIndex + 1) % this.sizes.length;
            updateSizeText();
        });
        
        // Custom Size Overlay
        const customOverlay = this.add.container(cx, 300).setVisible(false).setDepth(100);
        const bg = this.add.rectangle(0, 0, 400, 200, 0x222222).setStrokeStyle(2, 0xffaa00);
        const warning = this.add.text(0, -70, "Chunk-Streamed: Aman hingga 100000x100000!", {fontSize: '14px', color: '#86efac', fontFamily: 'monospace'}).setOrigin(0.5);
        
        this.add.text(-100, -20, "Width:", {fontSize: '20px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5, 0.5);
        this.customWText = this.add.text(-30, -20, this.customW + '_', {fontSize: '24px', color: '#fff', backgroundColor: '#555', padding: {x: 5, y: 5}}).setOrigin(0.5, 0.5).setInteractive({useHandCursor: true});
        
        this.add.text(40, -20, "Height:", {fontSize: '20px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5, 0.5);
        this.customHText = this.add.text(110, -20, this.customH, {fontSize: '24px', color: '#fff', backgroundColor: '#333', padding: {x: 5, y: 5}}).setOrigin(0.5, 0.5).setInteractive({useHandCursor: true});

        this.customWText.on('pointerdown', () => {
            this.customInputFocus = 'w';
            this.customWText.setStyle({backgroundColor: '#555'});
            this.customHText.setStyle({backgroundColor: '#333'});
        });
        this.customHText.on('pointerdown', () => {
            this.customInputFocus = 'h';
            this.customHText.setStyle({backgroundColor: '#555'});
            this.customWText.setStyle({backgroundColor: '#333'});
        });

        const okBtn = this.add.text(0, 50, "OK", {fontSize: '24px', color: '#fff', backgroundColor: '#22aa22', padding: {x:20, y:5}}).setOrigin(0.5).setInteractive({useHandCursor: true});
        okBtn.on('pointerdown', () => {
            const w = parseInt(this.customW);
            const h = parseInt(this.customH);
            if (!isNaN(w) && !isNaN(h) && w >= 24 && h >= 24) {
                this.sizes[3].w = w;
                this.sizes[3].h = h;
                this.sizes[3].label = `Custom (${w} x ${h})`;
                updateSizeText();
            }
            this.isCustomSizeOverlayActive = false;
            customOverlay.setVisible(false);
        });

        customOverlay.add([bg, warning, this.add.text(-100, -20, "Width:", {fontSize: '20px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5, 0.5), this.customWText, this.add.text(40, -20, "Height:", {fontSize: '20px', color: '#fff', fontFamily: 'monospace'}).setOrigin(0.5, 0.5), this.customHText, okBtn]);

        this.sizeText.on('pointerdown', () => {
            if (this.sizes[this.sizeIndex].isCustom && !this.isCustomSizeOverlayActive) {
                this.isCustomSizeOverlayActive = true;
                customOverlay.setVisible(true);
            }
        });

        // Capture keyboard globally
        this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
            if (this.isCustomSizeOverlayActive) {
                // Handle custom size input
                if (event.key === 'Backspace') {
                    if (this.customInputFocus === 'w') this.customW = this.customW.slice(0, -1);
                    else this.customH = this.customH.slice(0, -1);
                } else if (event.key.length === 1 && /[0-9]/.test(event.key)) {
                    if (this.customInputFocus === 'w' && this.customW.length < 6) this.customW += event.key;
                    else if (this.customInputFocus === 'h' && this.customH.length < 6) this.customH += event.key;
                }
                this.customWText.setText(this.customW + (this.customInputFocus === 'w' ? '_' : ''));
                this.customHText.setText(this.customH + (this.customInputFocus === 'h' ? '_' : ''));
            } else {
                // Handle world name input
                if (event.key === 'Backspace') {
                    this.worldName = this.worldName.slice(0, -1);
                } else if (event.key.length === 1 && this.worldName.length < 20 && /[a-zA-Z0-9 ]/.test(event.key)) {
                    this.worldName += event.key;
                }
                this.nameText.setText(this.worldName + '_');
            }
        });

        // 3. Terrain Selection
        this.add.text(cx, 300, 'Terrain Type (Biomes):', { fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        
        const terrLeft = this.add.text(cx - 150, 330, '<', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});
        this.terrainText = this.add.text(cx, 330, this.terrains[this.terrainIndex], { fontSize: '24px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5);
        const terrRight = this.add.text(cx + 150, 330, '>', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});

        terrLeft.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.terrainIndex = (this.terrainIndex - 1 + this.terrains.length) % this.terrains.length;
            this.terrainText.setText(this.terrains[this.terrainIndex]);
        });
        terrRight.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.terrainIndex = (this.terrainIndex + 1) % this.terrains.length;
            this.terrainText.setText(this.terrains[this.terrainIndex]);
        });

        // 4. Structure Selection
        this.add.text(cx, 390, 'Structure Template:', { fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        
        const structLeft = this.add.text(cx - 240, 420, '<', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});
        this.structureText = this.add.text(cx, 420, this.structures[this.structureIndex].label, { fontSize: '19px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5);
        const structRight = this.add.text(cx + 240, 420, '>', { fontSize: '24px', fontFamily: 'monospace', color: '#ffaa00' }).setOrigin(0.5).setInteractive({useHandCursor: true});

        structLeft.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.structureIndex = (this.structureIndex - 1 + this.structures.length) % this.structures.length;
            this.structureText.setText(this.structures[this.structureIndex].label);
        });
        structRight.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            this.structureIndex = (this.structureIndex + 1) % this.structures.length;
            this.structureText.setText(this.structures[this.structureIndex].label);
        });

        // 5. Buttons
        const cancelBtn = this.add.text(cx - 100, 500, 'Cancel', {
            fontSize: '24px', fontFamily: 'monospace', color: '#ff4444', backgroundColor: '#333333', padding: {x:20, y:10}
        }).setOrigin(0.5).setInteractive({useHandCursor: true});

        cancelBtn.on('pointerdown', () => {
            if (!this.isCustomSizeOverlayActive) this.scene.start('MainMenuScene');
        });

        const genBtn = this.add.text(cx + 100, 500, 'Generate', {
            fontSize: '24px', fontFamily: 'monospace', color: '#ffffff', backgroundColor: '#22aa22', padding: {x:20, y:10}
        }).setOrigin(0.5).setInteractive({useHandCursor: true});

        genBtn.on('pointerdown', async () => {
            if (this.isCustomSizeOverlayActive) return;
            
            if (this.worldName.trim().length === 0) {
                this.errorText.setText("Please enter a valid world name!");
                return;
            }
            
            if (this.sizes[this.sizeIndex].isCustom && this.sizes[this.sizeIndex].label === "Custom (Click to set)") {
                this.errorText.setText("Please configure your custom size first!");
                return;
            }
            
            this.errorText.setText("");
            genBtn.setText("Generating...");
            genBtn.setStyle({ backgroundColor: '#555555' });
            
            try {
                const s = this.sizes[this.sizeIndex];
                const t = this.terrains[this.terrainIndex];
                const st = this.structures[this.structureIndex].id;
                const gm = this.modes[this.modeIndex].id;
                await TauriBridge.createWorld(this.worldName.trim(), s.w, s.h, t, st, gm);
                this.registry.set('playIntro', true);
                this.registry.set('introStructureType', st);
                this.scene.start('PreloadScene');
            } catch (err) {
                console.error("Failed to create world:", err);
                this.errorText.setText("Error: " + err);
                genBtn.setText("Generate");
                genBtn.setStyle({ backgroundColor: '#22aa22' });
            }
        });
    }
}
