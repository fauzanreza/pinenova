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
        if (definitionId.includes('strawberry')) return `crop_strawberry_${stage}`;
        if (definitionId.includes('blueberry')) return `crop_blueberry_${stage}`;
        if (definitionId.includes('corn')) return `crop_corn_${stage}`;
        if (definitionId.includes('coffee')) return `crop_coffee_${stage}`;
        if (definitionId.includes('carrot')) return `crop_carrot_${stage}`;
        if (definitionId.includes('cabbage')) return `crop_cabbage_${stage}`;
        if (definitionId.includes('tomato')) return `crop_tomato_${stage}`;
        if (definitionId.includes('eggplant')) return `crop_eggplant_${stage}`;
        if (definitionId.includes('chili')) return `crop_chili_${stage}`;
        if (definitionId.includes('watermelon')) return `crop_watermelon_${stage}`;
        if (definitionId.includes('grape')) return `crop_grape_${stage}`;
        if (definitionId.includes('pumpkin')) return `crop_pumpkin_${stage}`;
        return `crop_wheat_${stage}`;
    }
    if (definitionId.includes('city_townhouse')) return 'city_townhouse';
    if (definitionId.includes('city_hall')) return 'city_hall';
    if (definitionId.includes('city_tower')) return 'city_tower_blue';
    if (definitionId.includes('city_cafe')) return 'city_cafe';
    if (definitionId.includes('city_mart')) return 'city_mart';
    if (definitionId.includes('city.fountain')) return 'city_fountain';
    if (definitionId.includes('city.lamp')) return 'city_lamp';
    if (definitionId.includes('structure.clinic.')) return 'clinic_building';
    if (definitionId.includes('mine_entrance')) return 'mine_entrance';
    if (definitionId.includes('mine_shaft')) return 'mine_shaft';
    if (definitionId.includes('house.cabin')) return 'house_cabin_straw';
    if (definitionId.includes('shop.koperasi')) return 'shop_koperasi';
    if (definitionId.includes('house.red')) return 'house_red';
    if (definitionId.includes('house.blue')) return 'house_blue';
    if (definitionId.includes('house.green')) return 'house_green';
    if (definitionId.includes('prop.vehicle_car')) return 'vehicle_car';
    if (definitionId.includes('prop.vehicle_motorbike')) return 'vehicle_motorbike';
    if (definitionId.includes('prop.vehicle_horse')) return 'animal_horse';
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
    return key === 'flower_patch' || key === 'fern_tuft' || key === 'mushroom_patch' || key === 'mine_shaft' || key.startsWith('crop_');
}

/**
 * WorldObject — Ultra-lightweight presentation for static world entities
 * (zero per-object idle tweens so even huge worlds stay locked at 60 FPS!).
 */
export class WorldObject {
    private sprite: Phaser.GameObjects.Image;
    private soilSprite?: Phaser.GameObjects.Image;
    private nameplate?: Phaser.GameObjects.Text;
    private entityId: string;
    private gridX: number;
    private gridY: number;
    private hovered = false;
    private playerNear = false;

    constructor(scene: Phaser.Scene, data: EntityData, tileSize: number) {
        this.entityId = data.entity_id;
        this.gridX = data.x;
        this.gridY = data.y;

        const stateStr = data.state || '';
        const textureKey = resolveEntityTexture(data.definition_id, stateStr);
        const isCrop = data.definition_id.includes('crop');
        const isGiant = data.definition_id.includes('giant');
        const isBuilding =
            data.definition_id.includes('structure.house.') ||
            data.definition_id.includes('structure.shop.') ||
            data.definition_id.includes('structure.clinic.') ||
            data.definition_id.includes('mine_entrance') ||
            data.definition_id.includes('mine_shaft');

        const px = isGiant ? (data.x + 1) * tileSize : data.x * tileSize + tileSize / 2;
        const py = data.y * tileSize + tileSize;

        if (isCrop) {
            const isWetSoil = stateStr.includes('wet') || stateStr.includes('2');
            this.soilSprite = scene.add.image(px, py, isWetSoil ? 'soil_wet' : 'soil_dry');
            this.soilSprite.setOrigin(0.5, 1.0);
            this.soilSprite.setDepth(-505);
        }

        this.sprite = scene.add.image(px, py, textureKey);
        this.sprite.setOrigin(0.5, 1.0);

        if (isCrop) {
            const isTallCrop = !textureKey.endsWith('_0');
            this.sprite.setDepth(isTallCrop ? DepthManager.getEntityDepth(data.y) - 2 : -500);
        } else if (isWalkthroughTexture(textureKey)) {
            this.sprite.setDepth(-500);
        } else {
            this.sprite.setDepth(DepthManager.getEntityDepth(data.y));
        }

        // Building nameplate stays HIDDEN by default (shows cleanly ONLY on hover or when player walks close!)
        if (isBuilding && data.state && data.state !== 'normal') {
            const isShop = data.definition_id.includes('structure.shop.');
            const isMine = data.definition_id.includes('mine_entrance') || data.definition_id.includes('mine_shaft');
            const isTall = data.definition_id.includes('city_tower') || data.definition_id.includes('city_hall');
            const label = isMine ? `⛏️ ${data.state} (Jalan Masuk)` : isShop ? `🏪 ${data.state}` : data.state;
            this.nameplate = scene.add.text(px, py - (data.definition_id.includes('mine_shaft') ? 38 : isMine ? 66 : isTall ? 156 : 122), label, {
                fontSize: '12px',
                fontFamily: '"Pixelify Sans", monospace',
                color: isMine ? '#7dd3fc' : isShop ? '#fde68a' : '#fff8e7',
                backgroundColor: isMine ? '#0f172add' : isShop ? '#6b2718dd' : '#3a2212cc',
                padding: { x: 5, y: 2 },
                resolution: 4,
            });
            this.nameplate.setOrigin(0.5, 1);
            this.nameplate.setScale(0.52);
            this.nameplate.setDepth(DepthManager.getEntityDepth(data.y) + 50);
            this.nameplate.setVisible(false);

            this.sprite.setInteractive({ useHandCursor: false });
            this.sprite.on('pointerover', () => {
                this.hovered = true;
                this.refreshNameplateVisibility();
            });
            this.sprite.on('pointerout', () => {
                this.hovered = false;
                this.refreshNameplateVisibility();
            });
        }
    }

    private refreshNameplateVisibility() {
        if (!this.nameplate) return;
        this.nameplate.setVisible(this.hovered || this.playerNear);
    }

    /** Called O(1) for nearby buildings when player moves. */
    updateProximity(playerGridX: number, playerGridY: number) {
        if (!this.nameplate) return;
        const near = Math.hypot(this.gridX - playerGridX, this.gridY - playerGridY) <= 3.2;
        if (near !== this.playerNear) {
            this.playerNear = near;
            this.refreshNameplateVisibility();
        }
    }

    getSprite(): Phaser.GameObjects.Image {
        return this.sprite;
    }

    /** O(1) in-place texture swap (e.g. crop growing from stage_0 to stage_1/stage_2 or watered soil). */
    updateVisual(data: EntityData) {
        const stateStr = data.state || '';
        const textureKey = resolveEntityTexture(data.definition_id, stateStr);
        this.sprite.setTexture(textureKey);
        if (data.definition_id.includes('crop')) {
            const isTallCrop = !textureKey.endsWith('_0');
            this.sprite.setDepth(isTallCrop ? DepthManager.getEntityDepth(data.y) - 2 : -500);
            if (this.soilSprite) {
                const isWetSoil = stateStr.includes('wet') || stateStr.includes('2');
                this.soilSprite.setTexture(isWetSoil ? 'soil_wet' : 'soil_dry');
            }
        }
    }

    getEntityId(): string {
        return this.entityId;
    }

    getGridPos(): { x: number; y: number } {
        return { x: this.gridX, y: this.gridY };
    }

    destroy() {
        this.sprite.destroy();
        this.soilSprite?.destroy();
        this.nameplate?.destroy();
    }
}
