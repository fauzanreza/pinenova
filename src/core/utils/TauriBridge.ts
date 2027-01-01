import { invoke } from '@tauri-apps/api/core';
import { listen, Event } from '@tauri-apps/api/event';

export interface PlayerState {
    x: number;
    y: number;
    direction: string;
    animation_state: string;
    sprite_key: string;
    speed: number;
    is_moving: boolean;
    health: number;
    max_health: number;
    hunger: number;
    max_hunger: number;
    gold?: number;
    illness?: string | null;
    mounted_vehicle?: VehicleState | null;
}

export interface InventorySlot {
    item_id: string;
    name: string;
    category: string;
    quantity: number;
    max_stack: number;
}

export interface ItemDef {
    item_id: string;
    name: string;
    category: string;
    description: string;
    max_stack: number;
    hunger_restore: number;
    health_restore: number;
}

export interface Ingredient {
    item_id: string;
    name: string;
    quantity: number;
}

export interface CraftRecipe {
    recipe_id: string;
    output_id: string;
    output_name: string;
    output_qty: number;
    description: string;
    ingredients: Ingredient[];
}

export interface ActionResult {
    success: boolean;
    message: string;
    world_changed: boolean;
    action_kind: string;
    target_x: number;
    target_y: number;
    item_used: string;
    popup_text: string;
    removed_entity_id?: string | null;
    added_entity?: EntityData | null;
    updated_entity?: EntityData | null;
    changed_tile?: [number, number, number] | null;
}

export interface WorldData {
    seed: number;
    generator_version: string;
    width: number;
    height: number;
    tile_size: number;
    terrain_type: string;
    chunks: Array<{
        chunk_x: number;
        chunk_y: number;
        width: number;
        height: number;
        grid: number[];
    }>;
}

export interface EntityData {
    entity_id: string;
    definition_id: string;
    x: number;
    y: number;
    state: string;
    persistent: boolean;
}

export interface StreamedChunk {
    cx: number;
    cy: number;
    size: number;
    tiles: number[];
    entities: EntityData[];
}

export interface NpcState {
    entity_id: string;
    name: string;
    family_name: string;
    trait_name: string;
    favorite_gift: string;
    favorite_gift_name: string;
    age_stage: string;
    is_animal: boolean;
    definition_id: string;
    sprite_key: string;
    x: number;
    y: number;
    direction: string;
    state: string;
    relationship_points: number;
    relationship_status: string;
    spouse_id?: string | null;
    spouse_name?: string | null;
    parent_a?: string | null;
    parent_b?: string | null;
    children_count: number;
    age_days: number;
    job?: string;
    current_activity?: string;
    mood_emote?: string;
    speech_bubble?: string | null;
    speech_seq?: number;
    following_player?: boolean;
    intimacy?: number;
    passion?: number;
    commitment?: number;
    love_language?: string;
    gender?: string;
    age_years?: number;
    attachment_style?: string;
    mood_state?: string;
    partner_desire_kind?: string | null;
    partner_desire_target?: string | null;
    partner_desire_text?: string | null;
    days_since_talked?: number;
    crisis_days?: number;
    jealousy_level?: number;
    polygamy_consent?: boolean;
    polygamy_cooldown_days?: number;
    is_indoors?: boolean;
    home_name?: string;
    pregnancy_stage?: string;
    pregnancy_days?: number;
    in_crib?: boolean;
    animal_hp?: number;
    animal_max_hp?: number;
    in_love_timer?: number;
    produce_ready?: boolean;
    is_tamed?: boolean;
    is_baby_animal?: boolean;
    eco_state?: string;
}

export interface VehicleState {
    vehicle_id: string;
    kind: 'horse' | 'motorbike' | 'car' | string;
    name: string;
    energy: number;
    max_energy: number;
    effective_move_delay_ms: number;
    source_npc_id?: string | null;
}

export interface VehicleActionResult {
    success: boolean;
    message: string;
    mounted_vehicle?: VehicleState | null;
}

export interface MineMonsterSpawn {
    id: string;
    kind: string;
    name: string;
    x: number;
    y: number;
    max_hp: number;
    damage: number;
    speed: number;
}

export interface MineFloorData {
    depth: number;
    biome_id: string;
    zone_name: string;
    width: number;
    height: number;
    spawn_x: number;
    spawn_y: number;
    max_unlocked_depth: number;
    grid: number[];
    monsters: MineMonsterSpawn[];
}

export interface MineActionResult {
    success: boolean;
    message: string;
    popup_text: string;
    revealed_ladder: boolean;
}

export interface MineCombatResult {
    success: boolean;
    message: string;
    popup_text: string;
    player_hp: number;
    player_max_hp: number;
    fainted: boolean;
}

export interface SocialActionResult {
    success: boolean;
    message: string;
    npc_id: string;
    npc_name?: string;
    npc_sprite?: string;
    event_kind?: string;
}

export interface ModSummary {
    mod_id: string;
    name: string;
    version: string;
    author: string;
    description: string;
    enabled: boolean;
    folder_path: string;
    items_count: number;
    recipes_count: number;
    structures_count: number;
    npcs_count: number;
    quests_count: number;
}

export interface ModListResponse {
    mods_dir: string;
    mods: ModSummary[];
}

export interface QuestDef {
    quest_id: string;
    title: string;
    description: string;
    target_item: string;
    target_item_name: string;
    target_qty: number;
    reward_item: string;
    reward_item_name: string;
    reward_qty: number;
    source_mod: string;
}

export interface QuestClaimResult {
    success: boolean;
    message: string;
}

export interface ShopOffer {
    item_id: string;
    name: string;
    description: string;
    buy_price: number;
}

export interface MarketSnapshot {
    day: number;
    is_festival: boolean;
    trend_id: string;
    title: string;
    description: string;
    buy_discount_pct: number;
    boosted_category: string;
    sell_bonus_pct: number;
}

export interface BusinessDef {
    business_id: string;
    name: string;
    description: string;
    cost: number;
    daily_income: number;
    icon: string;
}

export interface BusinessPortfolio {
    market: MarketSnapshot;
    businesses: BusinessDef[];
    owned_ids: string[];
    rented_houses: number;
    daily_rental_income: number;
    total_daily_income: number;
    player_gold: number;
    sell_prices?: Record<string, number>;
    base_sell_prices?: Record<string, number>;
}

export interface GameTickPayload {
    player: PlayerState;
    npcs?: NpcState[];
    inventory?: Array<InventorySlot | null>;
    selected_slot?: number;
    world_version?: number;
    weather?: string;
    game_mode?: string;
    village_news?: string[];
    time: string;
    hour: number;
    day: number;
    period: string;
}

export interface InteractionResult {
    success: boolean;
    entity_id: string;
    action: string;
    message: string;
}

export interface WorldMetadata {
    world_id: string;
    name: string;
    seed: number;
    created_at: string;
    last_played_at: string;
    play_time_seconds: number;
}

export interface BlueprintDef {
    blueprint_id: string;
    name: string;
    width: number;
    height: number;
    wall_material: string;
    roof_style: string;
    roof_color: string;
    door_x: number;
    windows: Array<[number, number]>;
    ornaments: string[];
}

export interface BillOfQuantities {
    wood: number;
    stone: number;
    iron_ore: number;
    contractor_gold: number;
    contractor_days: number;
    diy_hunger_cost: number;
}

export interface FurnitureItem {
    kind: string;
    x: number;
    y: number;
}

export interface PlacedBuilding {
    building_id: string;
    blueprint_id: string;
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    wall_material: string;
    roof_style: string;
    roof_color: string;
    door_x: number;
    windows: Array<[number, number]>;
    ornaments: string[];
    build_mode: string;
    phase: number;
    days_remaining: number;
    interior_w: number;
    interior_h: number;
    interior_furniture: FurnitureItem[];
    is_habitable: boolean;
    resident_npc_id?: string | null;
}

export interface BuildActionResult {
    success: boolean;
    message: string;
    building?: PlacedBuilding | null;
}

export interface CivicStatus {
    rank_title: string;
    next_rank_hint: string;
    habitable_houses: number;
    total_buildings: number;
    population: number;
    home_base_x: number;
    home_base_y: number;
    local_culture_name: string;
    local_culture_desc: string;
}

export class TauriBridge {
    static async movePlayer(direction: string): Promise<PlayerState> {
        return invoke('handle_move', { direction });
    }

    static async getPlayerState(): Promise<PlayerState> {
        return invoke('get_player_state');
    }

    static async getWorldData(): Promise<WorldData> {
        return invoke('get_world_data');
    }

    static async getChunksBatch(coords: Array<[number, number]>): Promise<StreamedChunk[]> {
        return invoke('get_chunks_batch', { coords });
    }

    static async getEntities(): Promise<EntityData[]> {
        return invoke('get_entities');
    }

    static async interact(aimX?: number, aimY?: number): Promise<InteractionResult> {
        return invoke('interact', { aimX: aimX ?? null, aimY: aimY ?? null });
    }

    static async engageNpc(entityId: string, durationSecs: number): Promise<boolean> {
        return invoke('engage_npc', { entityId, durationSecs });
    }

    static async selectHotbarSlot(slot: number): Promise<number> {
        return invoke('select_hotbar_slot', { slot });
    }

    static async swapInventorySlots(from: number, to: number): Promise<Array<InventorySlot | null>> {
        return invoke('swap_inventory_slots', { from, to });
    }

    static async getCraftingRecipes(): Promise<CraftRecipe[]> {
        return invoke('get_crafting_recipes');
    }

    static async getAllItems(): Promise<ItemDef[]> {
        return invoke('get_all_items');
    }

    static async creativeGiveItem(itemId: string, qty: number): Promise<ActionResult> {
        return invoke('creative_give_item', { itemId, qty });
    }

    static async craftItem(recipeId: string): Promise<ActionResult> {
        return invoke('craft_item', { recipeId });
    }

    static async useEquippedItem(aimX?: number, aimY?: number): Promise<ActionResult> {
        return invoke('use_equipped_item', { aimX: aimX ?? null, aimY: aimY ?? null });
    }

    static async digMineShaft(aimX?: number, aimY?: number): Promise<ActionResult> {
        return invoke('dig_mine_shaft', { aimX: aimX ?? null, aimY: aimY ?? null });
    }

    static async proposeDating(npcId: string): Promise<SocialActionResult> {
        return invoke('propose_dating', { npcId });
    }

    static async proposeMarriage(npcId: string): Promise<SocialActionResult> {
        return invoke('propose_marriage', { npcId });
    }

    static async clinicService(
        action: 'treat_illness' | 'check_pregnancy' | 'deliver_baby',
        babyName?: string
    ): Promise<SocialActionResult> {
        return invoke('clinic_service', { action, babyName: babyName ?? null });
    }

    static async toggleBabyCrib(babyId: string, inCrib: boolean): Promise<SocialActionResult> {
        return invoke('toggle_baby_crib', { babyId, inCrib });
    }

    static async spouseCareAtHome(): Promise<SocialActionResult> {
        return invoke('spouse_care_at_home');
    }

    static async setPlayerGender(gender: 'Laki-laki' | 'Perempuan'): Promise<void> {
        return invoke('set_player_gender', { gender });
    }

    static async getBusinessPortfolio(): Promise<BusinessPortfolio> {
        return invoke('get_business_portfolio');
    }

    static async investBusiness(businessId: string): Promise<ActionResult> {
        return invoke('invest_business', { businessId });
    }

    static async haveChildWithSpouse(npcId: string): Promise<SocialActionResult> {
        return invoke('have_child_with_spouse', { npcId });
    }

    static async hugNpc(npcId: string): Promise<SocialActionResult> {
        return invoke('hug_npc', { npcId });
    }

    static async kissNpc(npcId: string): Promise<SocialActionResult> {
        return invoke('kiss_npc', { npcId });
    }

    static async discussPolygamy(npcId: string): Promise<SocialActionResult> {
        return invoke('discuss_polygamy', { npcId });
    }

    static async talkWithTopic(npcId: string, topic: string): Promise<SocialActionResult> {
        return invoke('talk_with_topic', { npcId, topic });
    }

    static async triggerDateSpot(spotKind: 'water' | 'campfire' | 'cafe'): Promise<SocialActionResult> {
        return invoke('trigger_date_spot', { spotKind });
    }

    static async toggleFollowPlayer(npcId: string): Promise<SocialActionResult> {
        return invoke('toggle_follow_player', { npcId });
    }

    static async creativeSetAffinity(npcId: string, deltaPoints: number): Promise<SocialActionResult> {
        return invoke('creative_set_affinity', { npcId, deltaPoints });
    }

    static async intimateWithSpouse(npcId: string, kind: 'woohoo' | 'deep_kiss' | 'romantic_dinner'): Promise<SocialActionResult> {
        return invoke('intimate_with_spouse', { npcId, kind });
    }

    static async fulfillPartnerDesire(npcId: string): Promise<SocialActionResult> {
        return invoke('fulfill_partner_desire', { npcId });
    }

    static async getWorlds(): Promise<WorldMetadata[]> {
        return invoke('get_worlds');
    }

    static async createWorld(name: string, width: number, height: number, terrain: string, structure: string, gameMode: string = 'survival'): Promise<string> {
        return invoke('create_world', { name, width, height, terrain, structure, gameMode });
    }

    static async deleteWorld(worldId: string): Promise<void> {
        return invoke('delete_world', { worldId });
    }

    static async renameWorld(worldId: string, newName: string): Promise<void> {
        return invoke('rename_world', { worldId, newName });
    }

    static async loadWorld(worldId: string): Promise<string> {
        return invoke('load_world', { worldId });
    }

    static async saveGame(): Promise<string> {
        return invoke('save_game');
    }

    static async setGameRunning(running: boolean): Promise<void> {
        return invoke('set_game_running', { running });
    }

    static async listMods(): Promise<ModListResponse> {
        return invoke('list_mods');
    }

    static async reloadMods(): Promise<ModListResponse> {
        return invoke('reload_mods');
    }

    static async toggleMod(modId: string, enabled: boolean): Promise<ModListResponse> {
        return invoke('toggle_mod', { modId, enabled });
    }

    static async exportModTemplate(): Promise<string> {
        return invoke('export_mod_template');
    }

    static async exportSkinTemplate(): Promise<string> {
        return invoke('export_skin_template');
    }

    static async openFolderPath(path: string): Promise<void> {
        return invoke('open_folder_path', { path });
    }

    static async getQuests(): Promise<QuestDef[]> {
        return invoke('get_quests');
    }

    static async claimQuest(questId: string): Promise<QuestClaimResult> {
        return invoke('claim_quest', { questId });
    }

    static async getShopOffers(): Promise<ShopOffer[]> {
        return invoke('get_shop_offers');
    }

    static async buyShopItem(itemId: string): Promise<ActionResult> {
        return invoke('buy_shop_item', { itemId });
    }

    static async sellInventoryItem(itemId: string, qty: number): Promise<ActionResult> {
        return invoke('sell_inventory_item', { itemId, qty });
    }

    static async sleepUntilMorning(): Promise<ActionResult> {
        return invoke('sleep_until_morning');
    }

    static async listBlueprints(): Promise<BlueprintDef[]> {
        return invoke('list_blueprints');
    }

    static async saveBlueprint(bp: BlueprintDef): Promise<string> {
        return invoke('save_blueprint', { bp });
    }

    static async calculateBlueprintRab(bp: BlueprintDef): Promise<BillOfQuantities> {
        return invoke('calculate_blueprint_rab', { bp });
    }

    static async getPlacedBuildings(): Promise<PlacedBuilding[]> {
        return invoke('get_placed_buildings');
    }

    static async startBuildingDiy(blueprintId: string, x: number, y: number): Promise<BuildActionResult> {
        return invoke('start_building_diy', { blueprintId, x, y });
    }

    static async hireContractorBuilding(blueprintId: string, x: number, y: number): Promise<BuildActionResult> {
        return invoke('hire_contractor_building', { blueprintId, x, y });
    }

    static async placeInteriorFurniture(buildingId: string, kind: string, x: number, y: number): Promise<BuildActionResult> {
        return invoke('place_interior_furniture', { buildingId, kind, x, y });
    }

    static async getCivicStatus(): Promise<CivicStatus> {
        return invoke('get_civic_status');
    }

    static async setHomeBase(): Promise<string> {
        return invoke('set_home_base');
    }

    static async fastTravelHome(): Promise<string> {
        return invoke('fast_travel_home');
    }

    static async getMineFloor(depth: number): Promise<MineFloorData> {
        return invoke('get_mine_floor', { depth });
    }

    static async mineBreakTile(depth: number, tileKind: number): Promise<MineActionResult> {
        return invoke('mine_break_tile', { depth, tileKind });
    }

    static async mineUseItem(itemId: string): Promise<MineActionResult> {
        return invoke('mine_use_item', { itemId });
    }

    static async mineCombatAction(action: string, depth: number, amount = 0): Promise<MineCombatResult> {
        return invoke('mine_combat_action', { action, depth, amount });
    }

    static async toggleMountVehicle(preferredKind?: string): Promise<VehicleActionResult> {
        return invoke('toggle_mount_vehicle', { preferredKind: preferredKind ?? null });
    }

    static async refuelMountedVehicle(): Promise<VehicleActionResult> {
        return invoke('refuel_mounted_vehicle');
    }

    static async exitApp(): Promise<void> {
        return invoke('exit_app');
    }

    static onGameTick(callback: (payload: GameTickPayload) => void): Promise<() => void> {
        return listen('game_tick', (event: Event<GameTickPayload>) => {
            callback(event.payload);
        });
    }
}
