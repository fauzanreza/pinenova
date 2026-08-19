import * as Phaser from 'phaser';
import { TauriBridge, WorldData, EntityData } from '../utils/TauriBridge';

// Import newly repacked and stitched assets!
import grassImg from '../../assets/terrain/grass_light/grass_0.png';
import waterImg from '../../assets/terrain/water_light/water_8.png';
import sandImg from '../../assets/terrain/sand/sand_57.png';
import stoneImg from '../../assets/terrain/cobblestone/stone_133.png';
import dirtImg from '../../assets/terrain/soil/soil_135.png';
import roadImg from '../../assets/terrain/dirt_path_light/path_5.png';
import floorImg from '../../assets/terrain/stone_floor/floor_171.png';
import wallImg from '../../assets/structure/walls/wall_164.png';

// Winter variants
import snowImg from '../../assets/terrain/snow/snow_95.png';
import snowPathImg from '../../assets/terrain/snow_path/snow_path_95.png';
import iceImg from '../../assets/terrain/ice/ice_99.png';

import treeImg from '../../assets/vegetation/trees/green_tree_0.png';
import rockImg from '../../assets/rock/boulders/rock_69.png';
import houseWallImg from '../../assets/structure/walls/wall_165.png';

// Player Character
import playerImg from '../../assets/characters/player/default/Character-male.jpeg';

/**
 * PreloadScene — Fetches world data from Rust backend
 * and stores it in the Phaser registry for WorldScene to use.
 * This is where assets would be loaded in production.
 */
export class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
        // Terrain
        this.load.image('terrain_grass', grassImg);
        this.load.image('terrain_water', waterImg);
        this.load.image('terrain_sand', sandImg);
        this.load.image('terrain_stone', stoneImg);
        this.load.image('terrain_dirt', dirtImg);
        this.load.image('terrain_road', roadImg);
        this.load.image('terrain_floor', floorImg);
        this.load.image('terrain_wall', wallImg);

        // Winter terrain
        this.load.image('terrain_snow', snowImg);
        this.load.image('terrain_snow_path', snowPathImg);
        this.load.image('terrain_ice', iceImg);

        // Entities
        this.load.image('tree_basic', treeImg);
        this.load.image('rock_basic', rockImg);
        this.load.image('house_wall', houseWallImg);

        // Load raw player image for processing later
        this.load.image('player_raw', playerImg);
    }

    async create() {
        const loadingText = this.add.text(400, 300, 'Generating world...', {
            fontSize: '16px',
            fontFamily: 'monospace',
            color: '#ffffff',
        }).setOrigin(0.5);

        try {
            // Process player sprite background removal
            this.processPlayerSprite();

            // Fetch authoritative world data from Rust
            const worldData: WorldData = await TauriBridge.getWorldData();
            const entities: EntityData[] = await TauriBridge.getEntities();

            // Store in registry for WorldScene
            this.registry.set('worldData', worldData);
            this.registry.set('entities', entities);

            loadingText.setText('World ready!');

            this.time.delayedCall(300, () => {
                this.scene.start('WorldScene');
            });
        } catch (err) {
            loadingText.setText('Failed to load world data.\nRunning in standalone mode...');
            console.error('TauriBridge error:', err);

            // Fallback: create minimal world for standalone testing
            this.time.delayedCall(1000, () => {
                this.scene.start('WorldScene');
            });
        }
    }

    private processPlayerSprite() {
        const rawTex = this.textures.get('player_raw').getSourceImage() as HTMLImageElement;
        const width = rawTex.width;
        const height = rawTex.height;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(rawTex, 0, 0);
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;

        // Chroma key out green background with higher tolerance for JPEG artifacts
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // If green channel is significantly stronger than red and blue, it's the background
            if (g > r + 40 && g > b + 40) {
                data[i + 3] = 0; // Transparent
            }
        }

        ctx.putImageData(imgData, 0, 0);

        // Add the processed canvas as a new spritesheet
        // Add the processed canvas as a new spritesheet synchronously
        this.textures.addSpriteSheet('player_sprite', canvas as unknown as HTMLImageElement, {
            frameWidth: width / 10,
            frameHeight: height / 4
        });
    }
}
