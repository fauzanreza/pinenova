import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { EntityData } from '../utils/TauriBridge';

// Visual config per definition category mapping to Phaser image keys
const ENTITY_VISUALS: Record<string, string> = {
    'vegetation': 'tree_basic',
    'rock':       'rock_basic',
    'furniture':  'tree_basic', // Fallback for now
    'structure':  'house_wall',
    'default':    'tree_basic', // Fallback
};

/**
 * WorldObject — Generic presentation for non-player entities.
 * Renders the actual asset Sprite image based on the entity's category,
 * placing it on top of the terrain with correct Y-sorting.
 */
export class WorldObject {
    private sprite: Phaser.GameObjects.Image;
    private entityId: string;

    constructor(scene: Phaser.Scene, data: EntityData, tileSize: number) {
        this.entityId = data.entity_id;
        const category = data.definition_id.split('.')[0];
        const textureKey = ENTITY_VISUALS[category] || ENTITY_VISUALS['default'];

        // Anchor point bottom-center (0.5, 1) so 2-block tall sprites (32x64) 
        // stand perfectly inside the tile's bounding box without bleeding down
        const px = data.x * tileSize + tileSize / 2;
        const py = data.y * tileSize + tileSize;

        this.sprite = scene.add.image(px, py, textureKey);
        this.sprite.setOrigin(0.5, 1.0); // Bottom-center anchor
        
        // Use Y-sorting based on the tile's Y coordinate so player can walk behind them
        this.sprite.setDepth(DepthManager.getEntityDepth(data.y));
    }

    getEntityId(): string {
        return this.entityId;
    }

    destroy() {
        this.sprite.destroy();
    }
}
