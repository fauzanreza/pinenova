import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import { CozyMenuUI } from '../ui/CozyMenuUI';

export class CreateWorldScene extends Phaser.Scene {
    private worldName: string = 'New World';
    private modeIndex: number = 0; // 0=Survival, 1=Creative
    private sizeIndex: number = 2; // 0=50x50, 1=100x100, 2=Infinite (Default!), 3=Custom
    private terrainIndex: number = 0; // 0=Forest, 1=Desert, 2=Winter
    private structureIndex: number = 1; // 0=None, 1=Village, 2=City

    private modes = [
        { id: 'survival', label: '⚔️ Survival (Klasik)', color: '#86efac' },
        { id: 'creative', label: '✨ Creative (Bebas & Instan!)', color: '#ffd35c' },
    ];
    private sizes = [
        { label: '50 x 50 (Classic)', w: 50, h: 50, isCustom: false },
        { label: '100 x 100 (Large)', w: 100, h: 100, isCustom: false },
        { label: 'Infinite (60M x 60M ∞)', w: 30000000, h: 30000000, isCustom: false },
        { label: 'Custom (Click to set)', w: 500, h: 500, isCustom: true },
    ];
    private terrains = [
        { id: 'Mixed', label: '🌍 Mixed (Semua 8 Bioma Otomatis)' },
        { id: 'PineValley', label: '🌲 Lembah Pinus (Pine Valley)' },
        { id: 'SakuraGrove', label: '🌸 Hutan Sakura (Sakura Grove)' },
        { id: 'BambooHighlands', label: '🎋 Dataran Bambu (Bamboo Highlands)' },
        { id: 'GoldenSavanna', label: '🌾 Sabana Emas (Golden Savanna)' },
        { id: 'SunlitDesert', label: '🏜️ Gurun Pasir (Sunlit Desert)' },
        { id: 'RedCanyon', label: '⛰️ Ngarai Merah (Red Canyon)' },
        { id: 'EmeraldSwamp', label: '🌿 Rawa Zamrud (Emerald Swamp)' },
        { id: 'CoastalArchipelago', label: '🏝️ Kepulauan Pesisir (Coastal)' },
    ];
    private structures = [
        { id: 'None', label: '🌲 Kosong (Alam Liar Perintis)' },
        { id: 'Village', label: '🏡 Desa (Lembah Pinus & Kakek Darma)' },
        { id: 'City', label: '🏙️ Kota (Grand Boulevard Pinenova)' },
    ];

    private bgImage!: Phaser.GameObjects.Image;
    private rootContainer!: Phaser.GameObjects.Container;
    private nameText!: Phaser.GameObjects.Text;
    private modeText!: Phaser.GameObjects.Text;
    private sizeText!: Phaser.GameObjects.Text;
    private terrainText!: Phaser.GameObjects.Text;
    private structureText!: Phaser.GameObjects.Text;
    private errorText!: Phaser.GameObjects.Text;

    private isCustomSizeOverlayActive = false;
    private customW = '150';
    private customH = '150';
    private customInputFocus: 'w' | 'h' = 'w';
    private customWText!: Phaser.GameObjects.Text;
    private customHText!: Phaser.GameObjects.Text;

    constructor() {
        super({ key: 'CreateWorldScene' });
    }

    private applyLayout(w: number, h: number) {
        const cx = w / 2;
        const cy = h / 2;
        if (this.bgImage) {
            this.bgImage.setPosition(cx, cy);
            const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
            this.bgImage.setScale(scale);
        }
        if (this.rootContainer) {
            this.rootContainer.setPosition(cx, cy);
            const fit = Math.min(1.0, (h - 16) / 590, (w - 24) / 680);
            this.rootContainer.setScale(Math.max(0.45, fit));
        }
    }

    create() {
        SoundFX.attachPhaserMenuSounds(this);
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;

        this.bgImage = this.add.image(w / 2, h / 2, 'menu_bg').setScrollFactor(0).setTint(0xf2eadf);
        this.rootContainer = this.add.container(w / 2, h / 2);

        const panelGraphics = CozyMenuUI.createWoodPanel(this, 0, 0, 650, 580, { style: 'walnut', radius: 16 });
        this.rootContainer.add(panelGraphics);

        const title = CozyMenuUI.createSectionHeader(this, 0, -250, 'CREATE NEW WORLD', 360, '26px');

        this.errorText = this.add.text(0, -220, '', {
            fontSize: '15px', fontFamily: '"Pixelify Sans", monospace', color: '#ff4444'
        }).setOrigin(0.5);

        // 1. Name Input (Tap on Android opens native keyboard prompt!)
        const nameLbl = this.add.text(0, -196, 'World Name (Tap untuk ubah):', { fontSize: '17px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        this.nameText = this.add.text(0, -166, this.worldName + '_', {
            fontSize: '22px', fontFamily: 'monospace', color: '#ffffff', backgroundColor: '#333333', padding: { x: 14, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.nameText.on('pointerdown', () => {
            if (this.isCustomSizeOverlayActive) return;
            const entered = window.prompt('Masukkan Nama Dunia:', this.worldName);
            if (entered !== null && entered.trim().length > 0) {
                this.worldName = entered.trim().slice(0, 20);
                this.nameText.setText(this.worldName + '_');
            }
        });

        // 1.5. Game Mode Selection
        const modeLbl = this.add.text(0, -124, 'Game Mode:', { fontSize: '17px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        const modeLeft = this.add.text(-210, -96, '<', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.modeText = this.add.text(0, -96, this.modes[this.modeIndex].label, { fontSize: '22px', fontFamily: 'monospace', color: this.modes[this.modeIndex].color }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const modeRight = this.add.text(210, -96, '>', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });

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
        const sizeLbl = this.add.text(0, -54, 'World Size:', { fontSize: '17px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        const sizeLeft = this.add.text(-210, -26, '<', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.sizeText = this.add.text(0, -26, this.sizes[this.sizeIndex].label, { fontSize: '22px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const sizeRight = this.add.text(210, -26, '>', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const updateSizeText = () => {
            this.sizeText.setText(this.sizes[this.sizeIndex].label);
            this.sizeText.setStyle({ color: this.sizes[this.sizeIndex].isCustom ? '#ff4444' : '#ffffff' });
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

        // 3. Terrain Selection
        const terrLbl = this.add.text(0, 18, 'World Biome (8 Bioma + Laut):', { fontSize: '17px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        const terrLeft = this.add.text(-250, 48, '<', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.terrainText = this.add.text(0, 48, this.terrains[this.terrainIndex].label, { fontSize: '19px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const terrRight = this.add.text(250, 48, '>', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const prevTerr = () => {
            if (this.isCustomSizeOverlayActive) return;
            this.terrainIndex = (this.terrainIndex - 1 + this.terrains.length) % this.terrains.length;
            this.terrainText.setText(this.terrains[this.terrainIndex].label);
        };
        const nextTerr = () => {
            if (this.isCustomSizeOverlayActive) return;
            this.terrainIndex = (this.terrainIndex + 1) % this.terrains.length;
            this.terrainText.setText(this.terrains[this.terrainIndex].label);
        };
        terrLeft.on('pointerdown', prevTerr);
        terrRight.on('pointerdown', nextTerr);
        this.terrainText.on('pointerdown', nextTerr);

        // 4. Structure Selection
        const structLbl = this.add.text(0, 96, 'Structure Template:', { fontSize: '17px', fontFamily: 'monospace', color: '#aaaaaa' }).setOrigin(0.5);
        const structLeft = this.add.text(-250, 126, '<', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        this.structureText = this.add.text(0, 126, this.structures[this.structureIndex].label, { fontSize: '19px', fontFamily: 'monospace', color: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const structRight = this.add.text(250, 126, '>', { fontSize: '26px', fontFamily: 'monospace', color: '#ffaa00', padding: { x: 12, y: 4 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const prevStruct = () => {
            if (this.isCustomSizeOverlayActive) return;
            this.structureIndex = (this.structureIndex - 1 + this.structures.length) % this.structures.length;
            this.structureText.setText(this.structures[this.structureIndex].label);
        };
        const nextStruct = () => {
            if (this.isCustomSizeOverlayActive) return;
            this.structureIndex = (this.structureIndex + 1) % this.structures.length;
            this.structureText.setText(this.structures[this.structureIndex].label);
        };
        structLeft.on('pointerdown', prevStruct);
        structRight.on('pointerdown', nextStruct);
        this.structureText.on('pointerdown', nextStruct);

        // 5. Cancel & Generate Buttons (always 100% visible!)
        const cancelHandle = CozyMenuUI.createButton(this, -125, 224, 'Cancel', {
            width: 190,
            height: 46,
            fontSize: '21px',
            variant: 'crimson',
            onClick: () => {
                if (!this.isCustomSizeOverlayActive) this.scene.start('MainMenuScene');
            },
        });
        const cancelBtn = cancelHandle.container;

        let isGenerating = false;
        const genHandle = CozyMenuUI.createButton(this, 125, 224, 'Generate', {
            width: 210,
            height: 46,
            fontSize: '22px',
            variant: 'pine',
            onClick: async () => {
                if (this.isCustomSizeOverlayActive || isGenerating) return;
                if (this.worldName.trim().length === 0) {
                    this.errorText.setText('Please enter a valid world name!');
                    return;
                }
                if (this.sizes[this.sizeIndex].isCustom && this.sizes[this.sizeIndex].label === 'Custom (Click to set)') {
                    this.errorText.setText('Please configure your custom size first!');
                    return;
                }
                isGenerating = true;
                this.errorText.setText('');
                genHandle.setLabel('Generating...');

                try {
                    const s = this.sizes[this.sizeIndex];
                    const t = this.terrains[this.terrainIndex].id;
                    const st = this.structures[this.structureIndex].id;
                    const gm = this.modes[this.modeIndex].id;
                    await TauriBridge.createWorld(this.worldName.trim(), s.w, s.h, t, st, gm);
                    this.registry.set('playIntro', true);
                    this.registry.set('introStructureType', st);
                    this.scene.start('PreloadScene');
                } catch (err) {
                    console.error('Failed to create world:', err);
                    this.errorText.setText('Error: ' + err);
                    genHandle.setLabel('Generate');
                    isGenerating = false;
                }
            },
        });
        const genBtn = genHandle.container;

        // Custom Size Overlay (inside rootContainer so it scales cleanly too!)
        const customOverlay = this.add.container(0, 0).setVisible(false).setDepth(100);
        const ovBg = this.add.rectangle(0, 0, 420, 210, 0x222222).setStrokeStyle(2, 0xffaa00).setInteractive();
        const warning = this.add.text(0, -72, 'Chunk-Streamed: Aman hingga 100000x100000!', { fontSize: '14px', color: '#86efac', fontFamily: 'monospace' }).setOrigin(0.5);
        const wLbl = this.add.text(-110, -18, 'Width:', { fontSize: '20px', color: '#fff', fontFamily: 'monospace' }).setOrigin(0.5);
        this.customWText = this.add.text(-30, -18, this.customW + '_', { fontSize: '22px', color: '#fff', backgroundColor: '#555', padding: { x: 8, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        const hLbl = this.add.text(50, -18, 'Height:', { fontSize: '20px', color: '#fff', fontFamily: 'monospace' }).setOrigin(0.5);
        this.customHText = this.add.text(130, -18, this.customH, { fontSize: '22px', color: '#fff', backgroundColor: '#333', padding: { x: 8, y: 5 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.customWText.on('pointerdown', () => {
            this.customInputFocus = 'w';
            const entered = window.prompt('Lebar Dunia (minimal 24):', this.customW);
            if (entered !== null && /^\d+$/.test(entered.trim())) {
                this.customW = entered.trim().slice(0, 6);
                this.customWText.setText(this.customW + '_');
            }
        });
        this.customHText.on('pointerdown', () => {
            this.customInputFocus = 'h';
            const entered = window.prompt('Tinggi Dunia (minimal 24):', this.customH);
            if (entered !== null && /^\d+$/.test(entered.trim())) {
                this.customH = entered.trim().slice(0, 6);
                this.customHText.setText(this.customH + '_');
            }
        });

        const okBtn = this.add.text(0, 56, 'OK', { fontSize: '24px', color: '#fff', backgroundColor: '#22aa22', padding: { x: 24, y: 6 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        okBtn.on('pointerdown', () => {
            const cw = parseInt(this.customW, 10);
            const ch = parseInt(this.customH, 10);
            if (!isNaN(cw) && !isNaN(ch) && cw >= 24 && ch >= 24) {
                this.sizes[3].w = cw;
                this.sizes[3].h = ch;
                this.sizes[3].label = `Custom (${cw} x ${ch})`;
                updateSizeText();
            }
            this.isCustomSizeOverlayActive = false;
            customOverlay.setVisible(false);
        });
        customOverlay.add([ovBg, warning, wLbl, this.customWText, hLbl, this.customHText, okBtn]);

        this.sizeText.on('pointerdown', () => {
            if (this.sizes[this.sizeIndex].isCustom && !this.isCustomSizeOverlayActive) {
                this.isCustomSizeOverlayActive = true;
                customOverlay.setVisible(true);
            }
        });

        this.rootContainer.add([
            title, this.errorText, nameLbl, this.nameText,
            modeLbl, modeLeft, this.modeText, modeRight,
            sizeLbl, sizeLeft, this.sizeText, sizeRight,
            terrLbl, terrLeft, this.terrainText, terrRight,
            structLbl, structLeft, this.structureText, structRight,
            cancelBtn, genBtn, customOverlay,
        ]);

        this.applyLayout(w, h);
        const onResize = (gs: Phaser.Structs.Size) => this.applyLayout(gs.width, gs.height);
        this.scale.on('resize', onResize);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', onResize);
        });

        this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
            if (this.isCustomSizeOverlayActive) {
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
                if (event.key === 'Backspace') {
                    this.worldName = this.worldName.slice(0, -1);
                } else if (event.key.length === 1 && this.worldName.length < 20 && /[a-zA-Z0-9 ]/.test(event.key)) {
                    this.worldName += event.key;
                }
                this.nameText.setText(this.worldName + '_');
            }
        });
    }
}
