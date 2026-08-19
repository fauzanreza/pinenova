import * as Phaser from 'phaser';
import { TauriBridge, WorldData, EntityData } from '../utils/TauriBridge';

/**
 * PreloadScene — Fetches world data from Rust backend
 * and stores it in the Phaser registry for WorldScene to use.
 * This is where assets would be loaded in production.
 */
export class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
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
