import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { EntityData } from '../utils/TauriBridge';

function ensureBiomeFloraTextures(scene: Phaser.Scene) {
    if (scene.textures.exists('bamboo_tall_3')) return;

    const makeTex = (key: string, w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) => {
        const ct = scene.textures.createCanvas(key, w, h);
        if (!ct) return;
        const ctx = ct.getContext();
        ctx.imageSmoothingEnabled = false;
        fn(ctx);
        ct.refresh();
    };
    const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
        ctx.fillStyle = c;
        ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
    };

    // Minecraft-style tall stacked segmented Bamboo stalks (3, 4, and 5 culm segments high!)
    const drawStalk = (ctx: CanvasRenderingContext2D, ox: number, baseY: number, segs: number, leafSeed: number) => {
        // Soft ground shadow
        px(ctx, ox - 2, baseY - 1, 6, 2, 'rgba(18, 46, 24, 0.36)');
        for (let s = 0; s < segs; s++) {
            const sy = baseY - (s + 1) * 8;
            // Outer dark bamboo silhouette
            px(ctx, ox - 1, sy, 4, 8, '#174520');
            // Sunlit left & rich jade right culm body
            px(ctx, ox, sy + 1, 1, 6, '#7ce058');
            px(ctx, ox + 1, sy + 1, 1, 6, '#3ea847');
            // Bright horizontal bamboo node ring
            px(ctx, ox - 1, sy, 4, 1, '#b8f285');
            px(ctx, ox, sy + 7, 2, 1, '#277030');

            // Fluttering Asian bamboo leaf sprays on upper segments
            if (s >= 1) {
                const dir = (s + leafSeed) % 2 === 0 ? 1 : -1;
                if (dir > 0) {
                    px(ctx, ox + 2, sy + 2, 4, 1, '#297a34');
                    px(ctx, ox + 3, sy + 1, 4, 1, '#68cc52');
                    px(ctx, ox + 4, sy + 3, 3, 1, '#4db546');
                } else {
                    px(ctx, ox - 4, sy + 2, 4, 1, '#297a34');
                    px(ctx, ox - 5, sy + 1, 4, 1, '#68cc52');
                    px(ctx, ox - 5, sy + 3, 3, 1, '#4db546');
                }
            }
        }
        // Crown leaf fan at top
        const topY = baseY - segs * 8;
        px(ctx, ox - 3, topY - 2, 8, 2, '#5cc94c');
        px(ctx, ox - 2, topY - 3, 6, 1, '#9be876');
    };

    makeTex('bamboo_tall_3', 32, 64, (ctx) => {
        drawStalk(ctx, 7, 31, 3, 0);
        drawStalk(ctx, 11, 30, 2, 1);
    });
    makeTex('bamboo_tall_4', 32, 80, (ctx) => {
        drawStalk(ctx, 6, 39, 4, 1);
        drawStalk(ctx, 10, 38, 3, 0);
    });
    makeTex('bamboo_tall_5', 32, 96, (ctx) => {
        drawStalk(ctx, 7, 47, 5, 0);
        drawStalk(ctx, 11, 46, 4, 1);
        drawStalk(ctx, 4, 46, 3, 1);
    });

    // Desert Saguaro Cactus (with ridges & warm pink desert blossom on top!)
    makeTex('cactus_desert', 32, 48, (ctx) => {
        px(ctx, 5, 22, 6, 2, 'rgba(72, 48, 20, 0.35)');
        // Main stem outline & body
        px(ctx, 6, 5, 4, 18, '#164526');
        px(ctx, 7, 6, 2, 16, '#399e52');
        px(ctx, 7, 6, 1, 16, '#62c76e');
        // Left arm
        px(ctx, 3, 10, 3, 6, '#164526');
        px(ctx, 4, 11, 2, 4, '#399e52');
        px(ctx, 4, 11, 1, 3, '#62c76e');
        // Right arm
        px(ctx, 10, 8, 3, 6, '#164526');
        px(ctx, 10, 9, 2, 4, '#399e52');
        // Tiny pink desert cactus flower on crown
        px(ctx, 7, 4, 2, 1, '#ff9ec2');
        px(ctx, 7, 3, 1, 1, '#ffe394');
    });

    // Asian Swamp Lotus & Reeds
    makeTex('swamp_lotus', 32, 32, (ctx) => {
        px(ctx, 3, 10, 10, 4, '#245e32');
        px(ctx, 4, 9, 8, 4, '#3b8c48');
        px(ctx, 6, 8, 4, 2, '#ff9ec2');
        px(ctx, 7, 7, 2, 2, '#ffd9e8');
        px(ctx, 7, 8, 2, 1, '#ffe066');
    });
}

function resolveEntityTexture(definitionId: string, state: string): string {
    if (definitionId.includes('bamboo')) {
        if (state.includes('5')) return 'bamboo_tall_5';
        if (state.includes('4')) return 'bamboo_tall_4';
        return 'bamboo_tall_3';
    }
    if (definitionId.includes('cactus')) return 'cactus_desert';
    if (definitionId.includes('lotus')) return 'swamp_lotus';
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
    return key === 'flower_patch' || key === 'fern_tuft' || key === 'mushroom_patch' || key === 'swamp_lotus' || key === 'mine_shaft' || key.startsWith('crop_');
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
        ensureBiomeFloraTextures(scene);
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
