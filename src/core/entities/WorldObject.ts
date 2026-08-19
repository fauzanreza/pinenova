import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { EntityData } from '../utils/TauriBridge';

// Visual config per definition category
const ENTITY_VISUALS: Record<string, { color: number; width: number; height: number }> = {
    'vegetation': { color: 0x2d5a1e, width: 24, height: 32 },
    'rock':       { color: 0x888888, width: 20, height: 16 },
    'furniture':  { color: 0x8b6914, width: 24, height: 24 },
    'structure':  { color: 0x654321, width: 28, height: 28 },
    'default':    { color: 0xaa5500, width: 24, height: 24 },
};

/**
 * WorldObject — Generic presentation for non-player entities.
 * Renders a colored placeholder based on the entity's category.
 */
export class WorldObject {
    private sprite: Phaser.GameObjects.Rectangle;
    private entityId: string;

    constructor(scene: Phaser.Scene, data: EntityData, tileSize: number) {
        this.entityId = data.entity_id;
        const category = data.definition_id.split('.')[0];
        const visual = ENTITY_VISUALS[category] || ENTITY_VISUALS['default'];

        const px = data.x * tileSize + tileSize / 2;
        const py = data.y * tileSize + tileSize / 2;

        this.sprite = scene.add.rectangle(px, py, visual.width, visual.height, visual.color);
        this.sprite.setDepth(DepthManager.getEntityDepth(data.y));
    }

    getEntityId(): string {
        return this.entityId;
    }

    destroy() {
        this.sprite.destroy();
    }
}
