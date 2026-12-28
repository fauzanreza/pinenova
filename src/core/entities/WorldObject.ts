import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { EntityData } from '../utils/TauriBridge';

function resolveEntityTexture(definitionId: string, state: string): string {
    if (definitionId.includes('giant_oak')) return 'tree_giant_oak';
    if (definitionId.includes('giant_pine')) return 'tree_giant_pine';
    if (definitionId.includes('cherry')) return 'tree_cherry';
    if (definitionId.includes('maple')) return 'tree_maple';
    if (definitionId.includes('apple')) return 'tree_apple';
    if (definitionId.includes('oak')) return 'tree_oak';
    if (definitionId.includes('pine') || definitionId.includes('tree')) return 'tree_pine';
    if (definitionId.includes('stump')) return 'tree_stump';
    if (definitionId.includes('bush')) return 'bush_berry';
    if (definitionId.includes('flower')) return 'flower_patch';
    if (definitionId.includes('fern')) return 'fern_tuft';
    if (definitionId.includes('mushroom')) return 'mushroom_patch';
    if (definitionId.includes('crop')) {
        const stage = state.includes('2') ? '2' : state.includes('1') ? '1' : '0';
        return definitionId.includes('strawberry') ? `crop_strawberry_${stage}` : `crop_wheat_${stage}`;
    }
    if (definitionId.includes('house.red')) return 'house_red';
    if (definitionId.includes('house.blue')) return 'house_blue';
    if (definitionId.includes('house.green')) return 'house_green';
    if (definitionId.includes('fence')) return 'prop_fence';
    if (definitionId.includes('torch')) return 'prop_torch';
    if (definitionId.includes('well')) return 'prop_well';
    if (definitionId.includes('lamp')) return 'prop_lamp';
    if (definitionId.includes('chest')) return 'prop_chest';
    if (definitionId.includes('campfire')) return 'prop_campfire';
    if (definitionId.includes('iron')) return 'rock_iron';
    if (definitionId.includes('rock') || definitionId.includes('boulder')) return 'rock_basic';
    if (definitionId.includes('structure') || definitionId.includes('wall')) return 'terrain_wall';
    return 'tree_oak';
}

function isWalkthroughTexture(key: string): boolean {
    return key === 'flower_patch' || key === 'fern_tuft' || key === 'mushroom_patch' || key.startsWith('crop_');
}

/**
 * WorldObject — Ultra-lightweight presentation for static world entities
 * (zero per-object idle tweens so even huge worlds stay locked at 60 FPS!).
 */
export class WorldObject {
    private sprite: Phaser.GameObjects.Image;
    private entityId: string;
    private gridX: number;
    private gridY: number;

    constructor(scene: Phaser.Scene, data: EntityData, tileSize: number) {
        this.entityId = data.entity_id;
        this.gridX = data.x;
        this.gridY = data.y;

        const textureKey = resolveEntityTexture(data.definition_id, data.state || '');
        const isGiant = data.definition_id.includes('giant');

        const px = isGiant ? (data.x + 1) * tileSize : data.x * tileSize + tileSize / 2;
        const py = data.y * tileSize + tileSize;

        this.sprite = scene.add.image(px, py, textureKey);
        this.sprite.setOrigin(0.5, 1.0);

        if (isWalkthroughTexture(textureKey)) {
            this.sprite.setDepth(-500);
        } else {
            this.sprite.setDepth(DepthManager.getEntityDepth(data.y));
        }
    }

    /** O(1) in-place texture swap (e.g. crop growing from stage_0 to stage_1/stage_2). */
    updateVisual(data: EntityData) {
        const textureKey = resolveEntityTexture(data.definition_id, data.state || '');
        this.sprite.setTexture(textureKey);
    }

    getEntityId(): string {
        return this.entityId;
    }

    getGridPos(): { x: number; y: number } {
        return { x: this.gridX, y: this.gridY };
    }

    destroy() {
        this.sprite.destroy();
    }
}
