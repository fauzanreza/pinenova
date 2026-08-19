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

// Import STITCHED 2-block entities
import treeImg from '../../assets/vegetation/trees/green_tree_0.png';
import rockImg from '../../assets/rock/boulders/rock_69.png';
import houseWallImg from '../../assets/structure/walls/wall_165.png';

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

        // Entities
        this.load.image('tree_basic', treeImg);
        this.load.image('rock_basic', rockImg);
        this.load.image('house_wall', houseWallImg);
    }

    async create() {
        const loadingText = this.add.text(400, 300, 'Generating world...', {
            fontSize: '16px',
            fontFamily: 'monospace',
            color: '#ffffff',
        }).setOrigin(0.5);

        try {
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
}
