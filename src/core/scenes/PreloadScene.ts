import * as Phaser from 'phaser';
import { TauriBridge } from '../utils/TauriBridge';
import { BUILTIN_SKINS, getCustomSkinDataUrl } from '../ui/SkinMenuUI';

// Crisp Stardew Valley-style terrain tiles (32x32)
import grass0 from '../../assets/stardew/grass_0.png';
import grass1 from '../../assets/stardew/grass_1.png';
import grass2 from '../../assets/stardew/grass_2.png';
import grass3 from '../../assets/stardew/grass_3.png';

import water0 from '../../assets/stardew/water_0.png';
import water1 from '../../assets/stardew/water_1.png';

import sand0 from '../../assets/stardew/sand_0.png';
import sand1 from '../../assets/stardew/sand_1.png';

import dirt0 from '../../assets/stardew/dirt_0.png';
import dirt1 from '../../assets/stardew/dirt_1.png';

import road0 from '../../assets/stardew/road_0.png';
import road1 from '../../assets/stardew/road_1.png';

import floor0 from '../../assets/stardew/floor_0.png';
import wall0 from '../../assets/stardew/wall_0.png';

// 3D Mountain / Cliff auto-tiles
import mountainTop0 from '../../assets/stardew/mountain_top_0.png';
import mountainTop1 from '../../assets/stardew/mountain_top_1.png';
import mountainCliff from '../../assets/stardew/mountain_cliff_face.png';
import mountainCliffWinter from '../../assets/stardew/mountain_cliff_winter.png';
import mountainSnowPeak from '../../assets/stardew/mountain_snow_peak.png';

// Winter variants
import snow0 from '../../assets/stardew/snow_0.png';
import snow1 from '../../assets/stardew/snow_1.png';
import snowPath0 from '../../assets/stardew/snow_path_0.png';
import ice0 from '../../assets/stardew/ice_0.png';

// Rich Stardew World Props & Varied Trees
import treeOak from '../../assets/stardew/tree_oak.png';
import treePine from '../../assets/stardew/tree_pine.png';
import treeGiantOak from '../../assets/stardew/tree_giant_oak.png';
import treeGiantPine from '../../assets/stardew/tree_giant_pine.png';
import treeCherry from '../../assets/stardew/tree_cherry.png';
import treeMaple from '../../assets/stardew/tree_maple.png';
import treeApple from '../../assets/stardew/tree_apple.png';
import treeStump from '../../assets/stardew/tree_stump.png';
import rockBoulder from '../../assets/stardew/rock_boulder.png';
import rockIron from '../../assets/stardew/rock_iron.png';
import bushBerry from '../../assets/stardew/bush_berry.png';
import flowerPatch from '../../assets/stardew/flower_patch.png';
import fernTuft from '../../assets/stardew/fern_tuft.png';
import mushroomPatch from '../../assets/stardew/mushroom_patch.png';
import cropWheat from '../../assets/stardew/crop_wheat.png';
import cropWheat0 from '../../assets/stardew/crop_wheat_0.png';
import cropWheat1 from '../../assets/stardew/crop_wheat_1.png';
import cropWheat2 from '../../assets/stardew/crop_wheat_2.png';
import cropStraw0 from '../../assets/stardew/crop_strawberry_0.png';
import cropStraw1 from '../../assets/stardew/crop_strawberry_1.png';
import cropStraw2 from '../../assets/stardew/crop_strawberry_2.png';
import cropCorn0 from '../../assets/stardew/crop_corn_0.png';
import cropCorn1 from '../../assets/stardew/crop_corn_1.png';
import cropCorn2 from '../../assets/stardew/crop_corn_2.png';
import cropCoffee0 from '../../assets/stardew/crop_coffee_0.png';
import cropCoffee1 from '../../assets/stardew/crop_coffee_1.png';
import cropCoffee2 from '../../assets/stardew/crop_coffee_2.png';
import cropCarrot0 from '../../assets/stardew/crop_carrot_0.png';
import cropCarrot1 from '../../assets/stardew/crop_carrot_1.png';
import cropCarrot2 from '../../assets/stardew/crop_carrot_2.png';
import cropTomato0 from '../../assets/stardew/crop_tomato_0.png';
import cropTomato1 from '../../assets/stardew/crop_tomato_1.png';
import cropTomato2 from '../../assets/stardew/crop_tomato_2.png';
import cropPumpkin0 from '../../assets/stardew/crop_pumpkin_0.png';
import cropPumpkin1 from '../../assets/stardew/crop_pumpkin_1.png';
import cropPumpkin2 from '../../assets/stardew/crop_pumpkin_2.png';
import cropCabbage0 from '../../assets/stardew/crop_cabbage_0.png';
import cropCabbage1 from '../../assets/stardew/crop_cabbage_1.png';
import cropCabbage2 from '../../assets/stardew/crop_cabbage_2.png';
import cropEggplant0 from '../../assets/stardew/crop_eggplant_0.png';
import cropEggplant1 from '../../assets/stardew/crop_eggplant_1.png';
import cropEggplant2 from '../../assets/stardew/crop_eggplant_2.png';
import cropChili0 from '../../assets/stardew/crop_chili_0.png';
import cropChili1 from '../../assets/stardew/crop_chili_1.png';
import cropChili2 from '../../assets/stardew/crop_chili_2.png';
import cropWatermelon0 from '../../assets/stardew/crop_watermelon_0.png';
import cropWatermelon1 from '../../assets/stardew/crop_watermelon_1.png';
import cropWatermelon2 from '../../assets/stardew/crop_watermelon_2.png';
import cropBlueberry0 from '../../assets/stardew/crop_blueberry_0.png';
import cropBlueberry1 from '../../assets/stardew/crop_blueberry_1.png';
import cropBlueberry2 from '../../assets/stardew/crop_blueberry_2.png';
import cropGrape0 from '../../assets/stardew/crop_grape_0.png';
import cropGrape1 from '../../assets/stardew/crop_grape_1.png';
import cropGrape2 from '../../assets/stardew/crop_grape_2.png';
import soilDryImg from '../../assets/stardew/soil_dry.png';
import soilWetImg from '../../assets/stardew/soil_wet.png';
import propFence from '../../assets/stardew/prop_fence.png';
import propTorch from '../../assets/stardew/prop_torch.png';
import propWell from '../../assets/stardew/prop_well.png';
import propLamp from '../../assets/stardew/prop_lamp.png';
import propChest from '../../assets/stardew/prop_chest.png';
import propCampfire from '../../assets/stardew/prop_campfire.png';
import houseRed from '../../assets/stardew/house_cottage_red.png';
import houseBlue from '../../assets/stardew/house_cottage_blue.png';
import houseGreen from '../../assets/stardew/house_cottage_green.png';
import houseCabinStraw from '../../assets/stardew/house_cabin_straw.png';
import shopKoperasi from '../../assets/stardew/shop_koperasi.png';
import cityAsphalt from '../../assets/stardew/city_asphalt.png';
import citySidewalk from '../../assets/stardew/city_sidewalk.png';
import cityTownhouse from '../../assets/stardew/city_townhouse.png';
import cityCafe from '../../assets/stardew/city_cafe.png';
import cityMart from '../../assets/stardew/city_mart.png';
import cityTowerBlue from '../../assets/stardew/city_tower_blue.png';
import cityHall from '../../assets/stardew/city_hall.png';
import cityFountain from '../../assets/stardew/city_fountain.png';
import cityLamp from '../../assets/stardew/city_lamp.png';
import clinicBuilding from '../../assets/stardew/clinic_building.png';
import mineEntrance from '../../assets/stardew/mine_entrance.png';
import mineShaft from '../../assets/stardew/mine_shaft.png';
import mineFloorMossy from '../../assets/stardew/mine/mine_floor_mossy.png';
import mineFloorFungal from '../../assets/stardew/mine/mine_floor_fungal.png';
import mineFloorFrozen from '../../assets/stardew/mine/mine_floor_frozen.png';
import mineFloorMagma from '../../assets/stardew/mine/mine_floor_magma.png';
import mineFloorAether from '../../assets/stardew/mine/mine_floor_aether.png';
import mineWallMossy from '../../assets/stardew/mine/mine_wall_mossy.png';
import mineWallFungal from '../../assets/stardew/mine/mine_wall_fungal.png';
import mineWallFrozen from '../../assets/stardew/mine/mine_wall_frozen.png';
import mineWallMagma from '../../assets/stardew/mine/mine_wall_magma.png';
import mineWallAether from '../../assets/stardew/mine/mine_wall_aether.png';
import mineBedrock from '../../assets/stardew/mine/mine_bedrock.png';
import mineRock from '../../assets/stardew/mine/mine_rock.png';
import mineOreCoal from '../../assets/stardew/mine/mine_ore_coal.png';
import mineOreIron from '../../assets/stardew/mine/mine_ore_iron.png';
import mineOreGold from '../../assets/stardew/mine/mine_ore_gold.png';
import mineOreDiamond from '../../assets/stardew/mine/mine_ore_diamond.png';
import mineOreAether from '../../assets/stardew/mine/mine_ore_aether.png';
import mineLadderUp from '../../assets/stardew/mine/mine_ladder_up.png';
import mineLadderDown from '../../assets/stardew/mine/mine_ladder_down.png';
import mineChest from '../../assets/stardew/mine/mine_chest.png';
import mineCrate from '../../assets/stardew/mine/mine_crate.png';
import mineMushroom from '../../assets/stardew/mine/mine_mushroom.png';
import mineGeode from '../../assets/stardew/mine/mine_geode.png';
import minePoolWater from '../../assets/stardew/mine/mine_pool_water.png';
import minePoolLava from '../../assets/stardew/mine/mine_pool_lava.png';
import mineTorch from '../../assets/stardew/mine/mine_torch.png';
import mineCrack1 from '../../assets/stardew/mine/mine_crack_1.png';
import mineCrack2 from '../../assets/stardew/mine/mine_crack_2.png';
import interiorCrib from '../../assets/stardew/interior_crib.png';
import babySprite from '../../assets/stardew/baby_sprite.png';
import interiorBed from '../../assets/stardew/interior_bed.png';
import interiorTable from '../../assets/stardew/interior_table.png';
import interiorBookshelf from '../../assets/stardew/interior_bookshelf.png';
import interiorFireplace from '../../assets/stardew/interior_fireplace.png';
import butterflyImg from '../../assets/stardew/butterfly.png';
import mobSlime from '../../assets/stardew/mob_slime.png';
import mobWolf from '../../assets/stardew/mob_wolf.png';
import mobWisp from '../../assets/stardew/mob_wisp.png';
import animalOwl from '../../assets/stardew/animal_owl.png';
import vehicleMotorbike from '../../assets/stardew/vehicle_motorbike.png';
import vehicleCar from '../../assets/stardew/vehicle_car.png';

// Tool & food sprites for in-world swing/eat animations
import woodAxeImg from '../../assets/stardew/items/wood_axe.png';
import stoneAxeImg from '../../assets/stardew/items/stone_axe.png';
import woodPickaxeImg from '../../assets/stardew/items/wood_pickaxe.png';
import stonePickaxeImg from '../../assets/stardew/items/stone_pickaxe.png';
import woodHoeImg from '../../assets/stardew/items/wood_hoe.png';
import woodSwordImg from '../../assets/stardew/items/wood_sword.png';
import stoneSwordImg from '../../assets/stardew/items/stone_sword.png';
import fishingRodImg from '../../assets/stardew/items/fishing_rod.png';
import wateringCanImg from '../../assets/stardew/items/watering_can.png';
import berryImg from '../../assets/stardew/items/berry.png';
import appleImg from '../../assets/stardew/items/apple.png';
import berryJamImg from '../../assets/stardew/items/berry_jam.png';
import breadImg from '../../assets/stardew/items/bread.png';

// Main Character & NPC Spritesheets (128x192 -> 4x4 grid of 32x48 frames)
import playerSheet from '../../assets/stardew/player_sheet.png';
import npcMayaSheet from '../../assets/stardew/npc_maya.png';
import npcBramSheet from '../../assets/stardew/npc_bram.png';
import npcOrenSheet from '../../assets/stardew/npc_oren.png';
import npcRatnaSheet from '../../assets/stardew/npc_ratna.png';
import npcDokterSheet from '../../assets/stardew/npc_dokter.png';
import npcSintaSheet from '../../assets/stardew/npc_sinta.png';
import npcNalaSheet from '../../assets/stardew/npc_nala.png';
import npcDarmaSheet from '../../assets/stardew/npc_darma.png';
import npcBimaSheet from '../../assets/stardew/npc_bima.png';

// Farm & Meadow Animals Spritesheets (128x32 -> 4 frames of 32x32)
import animalChicken from '../../assets/stardew/animal_chicken.png';
import animalCow from '../../assets/stardew/animal_cow.png';
import animalSheep from '../../assets/stardew/animal_sheep.png';
import animalRabbit from '../../assets/stardew/animal_rabbit.png';
import animalCat from '../../assets/stardew/animal_cat.png';
import animalDog from '../../assets/stardew/animal_dog.png';
import animalBird from '../../assets/stardew/animal_bird.png';
import animalDuck from '../../assets/stardew/animal_duck.png';
import animalDeer from '../../assets/stardew/animal_deer.png';
import animalFox from '../../assets/stardew/animal_fox.png';
import animalGoat from '../../assets/stardew/animal_goat.png';
import mountHorse from '../../assets/stardew/mount_horse.png';

export class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
        // Terrain variants
        this.load.image('terrain_grass_0', grass0);
        this.load.image('terrain_grass_1', grass1);
        this.load.image('terrain_grass_2', grass2);
        this.load.image('terrain_grass_3', grass3);

        this.load.image('terrain_water_0', water0);
        this.load.image('terrain_water_1', water1);

        this.load.image('terrain_sand_0', sand0);
        this.load.image('terrain_sand_1', sand1);

        this.load.image('terrain_dirt_0', dirt0);
        this.load.image('terrain_dirt_1', dirt1);

        this.load.image('terrain_road_0', road0);
        this.load.image('terrain_road_1', road1);

        this.load.image('terrain_floor', floor0);
        this.load.image('terrain_wall', wall0);

        // 3D Mountain / Cliff tiles
        this.load.image('mountain_top_0', mountainTop0);
        this.load.image('mountain_top_1', mountainTop1);
        this.load.image('mountain_cliff_face', mountainCliff);
        this.load.image('mountain_cliff_winter', mountainCliffWinter);
        this.load.image('mountain_snow_peak', mountainSnowPeak);

        // Winter terrain
        this.load.image('terrain_snow_0', snow0);
        this.load.image('terrain_snow_1', snow1);
        this.load.image('terrain_snow_path', snowPath0);
        this.load.image('terrain_ice', ice0);

        // World entities / trees / flora / props
        this.load.image('tree_oak', treeOak);
        this.load.image('tree_pine', treePine);
        this.load.image('tree_giant_oak', treeGiantOak);
        this.load.image('tree_giant_pine', treeGiantPine);
        this.load.image('tree_cherry', treeCherry);
        this.load.image('tree_maple', treeMaple);
        this.load.image('tree_apple', treeApple);
        this.load.image('tree_stump', treeStump);
        this.load.image('rock_basic', rockBoulder);
        this.load.image('rock_iron', rockIron);
        this.load.image('bush_berry', bushBerry);
        this.load.image('flower_patch', flowerPatch);
        this.load.image('fern_tuft', fernTuft);
        this.load.image('mushroom_patch', mushroomPatch);
        this.load.image('crop_wheat', cropWheat);
        this.load.image('crop_wheat_0', cropWheat0);
        this.load.image('crop_wheat_1', cropWheat1);
        this.load.image('crop_wheat_2', cropWheat2);
        this.load.image('crop_strawberry_0', cropStraw0);
        this.load.image('crop_strawberry_1', cropStraw1);
        this.load.image('crop_strawberry_2', cropStraw2);
        this.load.image('crop_corn_0', cropCorn0);
        this.load.image('crop_corn_1', cropCorn1);
        this.load.image('crop_corn_2', cropCorn2);
        this.load.image('crop_coffee_0', cropCoffee0);
        this.load.image('crop_coffee_1', cropCoffee1);
        this.load.image('crop_coffee_2', cropCoffee2);
        this.load.image('crop_carrot_0', cropCarrot0);
        this.load.image('crop_carrot_1', cropCarrot1);
        this.load.image('crop_carrot_2', cropCarrot2);
        this.load.image('crop_tomato_0', cropTomato0);
        this.load.image('crop_tomato_1', cropTomato1);
        this.load.image('crop_tomato_2', cropTomato2);
        this.load.image('crop_pumpkin_0', cropPumpkin0);
        this.load.image('crop_pumpkin_1', cropPumpkin1);
        this.load.image('crop_pumpkin_2', cropPumpkin2);
        this.load.image('crop_cabbage_0', cropCabbage0);
        this.load.image('crop_cabbage_1', cropCabbage1);
        this.load.image('crop_cabbage_2', cropCabbage2);
        this.load.image('crop_eggplant_0', cropEggplant0);
        this.load.image('crop_eggplant_1', cropEggplant1);
        this.load.image('crop_eggplant_2', cropEggplant2);
        this.load.image('crop_chili_0', cropChili0);
        this.load.image('crop_chili_1', cropChili1);
        this.load.image('crop_chili_2', cropChili2);
        this.load.image('crop_watermelon_0', cropWatermelon0);
        this.load.image('crop_watermelon_1', cropWatermelon1);
        this.load.image('crop_watermelon_2', cropWatermelon2);
        this.load.image('crop_blueberry_0', cropBlueberry0);
        this.load.image('crop_blueberry_1', cropBlueberry1);
        this.load.image('crop_blueberry_2', cropBlueberry2);
        this.load.image('crop_grape_0', cropGrape0);
        this.load.image('crop_grape_1', cropGrape1);
        this.load.image('crop_grape_2', cropGrape2);
        this.load.image('soil_dry', soilDryImg);
        this.load.image('soil_wet', soilWetImg);
        this.load.image('prop_fence', propFence);
        this.load.image('prop_torch', propTorch);
        this.load.image('prop_well', propWell);
        this.load.image('prop_lamp', propLamp);
        this.load.image('prop_chest', propChest);
        this.load.image('prop_campfire', propCampfire);
        this.load.image('house_red', houseRed);
        this.load.image('house_blue', houseBlue);
        this.load.image('house_green', houseGreen);
        this.load.image('house_cabin_straw', houseCabinStraw);
        this.load.image('shop_koperasi', shopKoperasi);
        this.load.image('terrain_asphalt', cityAsphalt);
        this.load.image('terrain_sidewalk', citySidewalk);
        this.load.image('city_townhouse', cityTownhouse);
        this.load.image('city_cafe', cityCafe);
        this.load.image('city_mart', cityMart);
        this.load.image('city_tower_blue', cityTowerBlue);
        this.load.image('city_hall', cityHall);
        this.load.image('city_fountain', cityFountain);
        this.load.image('city_lamp', cityLamp);
        this.load.image('clinic_building', clinicBuilding);
        this.load.image('mine_entrance', mineEntrance);
        this.load.image('mine_shaft', mineShaft);
        this.load.image('mine_floor_mossy', mineFloorMossy);
        this.load.image('mine_floor_fungal', mineFloorFungal);
        this.load.image('mine_floor_frozen', mineFloorFrozen);
        this.load.image('mine_floor_magma', mineFloorMagma);
        this.load.image('mine_floor_aether', mineFloorAether);
        this.load.image('mine_wall_mossy', mineWallMossy);
        this.load.image('mine_wall_fungal', mineWallFungal);
        this.load.image('mine_wall_frozen', mineWallFrozen);
        this.load.image('mine_wall_magma', mineWallMagma);
        this.load.image('mine_wall_aether', mineWallAether);
        this.load.image('mine_bedrock', mineBedrock);
        this.load.image('mine_rock', mineRock);
        this.load.image('mine_ore_coal', mineOreCoal);
        this.load.image('mine_ore_iron', mineOreIron);
        this.load.image('mine_ore_gold', mineOreGold);
        this.load.image('mine_ore_diamond', mineOreDiamond);
        this.load.image('mine_ore_aether', mineOreAether);
        this.load.image('mine_ladder_up', mineLadderUp);
        this.load.image('mine_ladder_down', mineLadderDown);
        this.load.image('mine_chest', mineChest);
        this.load.image('mine_crate', mineCrate);
        this.load.image('mine_mushroom', mineMushroom);
        this.load.image('mine_geode', mineGeode);
        this.load.image('mine_pool_water', minePoolWater);
        this.load.image('mine_pool_lava', minePoolLava);
        this.load.image('mine_torch', mineTorch);
        this.load.image('mine_crack_1', mineCrack1);
        this.load.image('mine_crack_2', mineCrack2);
        this.load.image('interior_crib', interiorCrib);
        this.load.image('baby_sprite', babySprite);
        this.load.image('interior_bed', interiorBed);
        this.load.image('interior_table', interiorTable);
        this.load.image('interior_bookshelf', interiorBookshelf);
        this.load.image('interior_fireplace', interiorFireplace);
        this.load.image('butterfly', butterflyImg);

        // In-world tool & food sprites for action animations
        this.load.image('item_wood_axe', woodAxeImg);
        this.load.image('item_stone_axe', stoneAxeImg);
        this.load.image('item_wood_pickaxe', woodPickaxeImg);
        this.load.image('item_stone_pickaxe', stonePickaxeImg);
        this.load.image('item_wood_hoe', woodHoeImg);
        this.load.image('item_wood_sword', woodSwordImg);
        this.load.image('item_stone_sword', stoneSwordImg);
        this.load.image('item_fishing_rod', fishingRodImg);
        this.load.image('item_watering_can', wateringCanImg);
        this.load.image('item_berry', berryImg);
        this.load.image('item_apple', appleImg);
        this.load.image('item_berry_jam', berryJamImg);
        this.load.image('item_bread', breadImg);

        // Animated 4x4 character & NPC spritesheets (32x48 per frame)
        this.load.spritesheet('player_sprite', playerSheet, { frameWidth: 32, frameHeight: 48 });
        for (const skin of BUILTIN_SKINS) {
            this.load.spritesheet(skin.id, skin.url, { frameWidth: 32, frameHeight: 48 });
        }
        const customSkinUrl = getCustomSkinDataUrl();
        if (customSkinUrl) {
            this.load.spritesheet('skin_custom', customSkinUrl, { frameWidth: 32, frameHeight: 48 });
        }
        this.load.spritesheet('npc_maya', npcMayaSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_bram', npcBramSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_oren', npcOrenSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_ratna', npcRatnaSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_dokter', npcDokterSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_sinta', npcSintaSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_nala', npcNalaSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_darma', npcDarmaSheet, { frameWidth: 32, frameHeight: 48 });
        this.load.spritesheet('npc_bima', npcBimaSheet, { frameWidth: 32, frameHeight: 48 });

        // Farm & meadow animals (32x32 per frame, 4 frames)
        this.load.spritesheet('animal_chicken', animalChicken, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_cow', animalCow, { frameWidth: 48, frameHeight: 40 });
        this.load.spritesheet('animal_sheep', animalSheep, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_rabbit', animalRabbit, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_horse', mountHorse, { frameWidth: 64, frameHeight: 48 });
        this.load.spritesheet('mob_slime', mobSlime, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('mob_wolf', mobWolf, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('mob_wisp', mobWisp, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_owl', animalOwl, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_cat', animalCat, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_dog', animalDog, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_bird', animalBird, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_duck', animalDuck, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_deer', animalDeer, { frameWidth: 48, frameHeight: 44 });
        this.load.spritesheet('animal_fox', animalFox, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('animal_goat', animalGoat, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('vehicle_motorbike', vehicleMotorbike, { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('vehicle_car', vehicleCar, { frameWidth: 64, frameHeight: 64 });
        this.load.spritesheet('mount_horse', mountHorse, { frameWidth: 64, frameHeight: 48 });
    }

    async create() {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;
        const loadingText = this.add.text(cx, cy, 'Generating world...', {
            fontSize: '18px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#fff5e6',
        }).setOrigin(0.5);

        try {
            const [worldData, initialPlayer] = await Promise.all([
                TauriBridge.getWorldData(),
                TauriBridge.getPlayerState(),
            ]);

            // Stream the initial 5x5 chunks (80x80 tiles) around player spawn in <15ms!
            const cx0 = Math.floor((initialPlayer?.x ?? 0) / 16);
            const cy0 = Math.floor((initialPlayer?.y ?? 0) / 16);
            const coords: Array<[number, number]> = [];
            for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    coords.push([cx0 + dx, cy0 + dy]);
                }
            }
            const initialChunks = await TauriBridge.getChunksBatch(coords);

            this.registry.set('worldData', worldData);
            this.registry.set('initialChunks', initialChunks);
            this.registry.set('initialPlayer', initialPlayer);

            loadingText.setText('Infinite World ready!');

            this.time.delayedCall(120, () => {
                if (this.registry.get('playIntro')) {
                    this.registry.set('playIntro', false);
                    this.scene.start('IntroScene');
                } else {
                    this.scene.start('WorldScene');
                }
            });
        } catch (err) {
            loadingText.setText('Failed to load world data.\nRunning in standalone mode...');
            console.error('TauriBridge error:', err);

            this.time.delayedCall(1000, () => {
                this.scene.start('WorldScene');
            });
        }
    }
}
