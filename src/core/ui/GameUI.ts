import { CraftRecipe, InventorySlot, ItemDef, NpcState, QuestDef, ShopOffer, SocialActionResult, StreamedChunk, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import { isMobileDevice } from '../utils/Platform';

// Import crisp 32x32 pixel-art item icons
import woodAxeIcon from '../../assets/stardew/items/wood_axe.png';
import stoneAxeIcon from '../../assets/stardew/items/stone_axe.png';
import woodPickaxeIcon from '../../assets/stardew/items/wood_pickaxe.png';
import stonePickaxeIcon from '../../assets/stardew/items/stone_pickaxe.png';
import woodHoeIcon from '../../assets/stardew/items/wood_hoe.png';
import woodSwordIcon from '../../assets/stardew/items/wood_sword.png';
import stoneSwordIcon from '../../assets/stardew/items/stone_sword.png';
import woodIcon from '../../assets/stardew/items/wood.png';
import plankIcon from '../../assets/stardew/items/plank.png';
import stickIcon from '../../assets/stardew/items/stick.png';
import stoneIcon from '../../assets/stardew/items/stone.png';
import ironOreIcon from '../../assets/stardew/items/iron_ore.png';
import berryIcon from '../../assets/stardew/items/berry.png';
import appleIcon from '../../assets/stardew/items/apple.png';
import berryJamIcon from '../../assets/stardew/items/berry_jam.png';
import breadIcon from '../../assets/stardew/items/bread.png';
import wheatSeedIcon from '../../assets/stardew/items/wheat_seed.png';
import flowerIcon from '../../assets/stardew/items/flower.png';
import fenceIcon from '../../assets/stardew/items/fence.png';
import torchIcon from '../../assets/stardew/items/torch.png';
import fishingRodIcon from '../../assets/stardew/items/fishing_rod.png';
import wateringCanIcon from '../../assets/stardew/items/watering_can.png';
import fishCarpIcon from '../../assets/stardew/items/fish_carp.png';
import fishSalmonIcon from '../../assets/stardew/items/fish_salmon.png';
import fishKoiIcon from '../../assets/stardew/items/fish_golden_koi.png';
import strawSeedIcon from '../../assets/stardew/items/strawberry_seed.png';
import strawIcon from '../../assets/stardew/items/strawberry.png';
import wheatIcon from '../../assets/stardew/items/wheat.png';
import slimeGelIcon from '../../assets/stardew/items/slime_gel.png';
import campfireIcon from '../../assets/stardew/items/campfire.png';
import rawBeefIcon from '../../assets/stardew/items/raw_beef.png';
import rawChickenIcon from '../../assets/stardew/items/raw_chicken.png';
import rawMuttonIcon from '../../assets/stardew/items/raw_mutton.png';
import leatherIcon from '../../assets/stardew/items/leather.png';
import woolIcon from '../../assets/stardew/items/wool.png';
import featherIcon from '../../assets/stardew/items/feather.png';
import eggIcon from '../../assets/stardew/items/egg.png';
import milkIcon from '../../assets/stardew/items/milk.png';
import steakIcon from '../../assets/stardew/items/steak.png';
import roastChickenIcon from '../../assets/stardew/items/roast_chicken.png';
import lambStewIcon from '../../assets/stardew/items/lamb_stew.png';
import omeletteIcon from '../../assets/stardew/items/omelette.png';
import cheeseIcon from '../../assets/stardew/items/cheese.png';
import leatherBagIcon from '../../assets/stardew/items/leather_bag.png';
import coalIcon from '../../assets/stardew/items/coal.png';
import goldOreIcon from '../../assets/stardew/items/gold_ore.png';
import diamondIcon from '../../assets/stardew/items/diamond.png';
import aetherCrystalIcon from '../../assets/stardew/items/aether_crystal.png';
import ironPickaxeIcon from '../../assets/stardew/items/iron_pickaxe.png';
import ironSwordIcon from '../../assets/stardew/items/iron_sword.png';
import fuelCanIcon from '../../assets/stardew/items/fuel_can.png';
import horseSaddleIcon from '../../assets/stardew/items/horse_saddle.png';
import motorbikeKeyIcon from '../../assets/stardew/items/motorbike_key.png';
import carKeyIcon from '../../assets/stardew/items/car_key.png';
import cornSeedIcon from '../../assets/stardew/items/corn_seed.png';
import cornIcon from '../../assets/stardew/items/corn.png';
import coffeeSeedIcon from '../../assets/stardew/items/coffee_seed.png';
import coffeeBeanIcon from '../../assets/stardew/items/coffee_bean.png';
import carrotSeedIcon from '../../assets/stardew/items/carrot_seed.png';
import carrotIcon from '../../assets/stardew/items/carrot.png';
import tomatoSeedIcon from '../../assets/stardew/items/tomato_seed.png';
import tomatoIcon from '../../assets/stardew/items/tomato.png';
import pumpkinSeedIcon from '../../assets/stardew/items/pumpkin_seed.png';
import pumpkinIcon from '../../assets/stardew/items/pumpkin.png';
import fertilizerIcon from '../../assets/stardew/items/fertilizer.png';
import pumpkinSoupIcon from '../../assets/stardew/items/pumpkin_soup.png';
import farmPizzaIcon from '../../assets/stardew/items/farm_pizza.png';
import cabbageSeedIcon from '../../assets/stardew/items/cabbage_seed.png';
import cabbageIcon from '../../assets/stardew/items/cabbage.png';
import eggplantSeedIcon from '../../assets/stardew/items/eggplant_seed.png';
import eggplantIcon from '../../assets/stardew/items/eggplant.png';
import chiliSeedIcon from '../../assets/stardew/items/chili_seed.png';
import chiliIcon from '../../assets/stardew/items/chili.png';
import watermelonSeedIcon from '../../assets/stardew/items/watermelon_seed.png';
import watermelonIcon from '../../assets/stardew/items/watermelon.png';
import blueberrySeedIcon from '../../assets/stardew/items/blueberry_seed.png';
import blueberryIcon from '../../assets/stardew/items/blueberry.png';
import grapeSeedIcon from '../../assets/stardew/items/grape_seed.png';
import grapeIcon from '../../assets/stardew/items/grape.png';
import freshSaladIcon from '../../assets/stardew/items/fresh_salad.png';
import spicyStirfryIcon from '../../assets/stardew/items/spicy_stirfry.png';
import bombIcon from '../../assets/stardew/items/bomb.png';
import caveMushroomIcon from '../../assets/stardew/items/cave_mushroom.png';
import geodeIcon from '../../assets/stardew/items/geode.png';
import goldPickaxeIcon from '../../assets/stardew/items/gold_pickaxe.png';
import diamondPickaxeIcon from '../../assets/stardew/items/diamond_pickaxe.png';

const ITEM_ICONS: Record<string, string> = {
    wood_axe: woodAxeIcon,
    stone_axe: stoneAxeIcon,
    wood_pickaxe: woodPickaxeIcon,
    stone_pickaxe: stonePickaxeIcon,
    wood_hoe: woodHoeIcon,
    wood_sword: woodSwordIcon,
    stone_sword: stoneSwordIcon,
    fishing_rod: fishingRodIcon,
    watering_can: wateringCanIcon,
    wood: woodIcon,
    plank: plankIcon,
    stick: stickIcon,
    stone: stoneIcon,
    iron_ore: ironOreIcon,
    berry: berryIcon,
    apple: appleIcon,
    berry_jam: berryJamIcon,
    bread: breadIcon,
    wheat_seed: wheatSeedIcon,
    strawberry_seed: strawSeedIcon,
    strawberry: strawIcon,
    wheat: wheatIcon,
    corn_seed: cornSeedIcon,
    corn: cornIcon,
    coffee_seed: coffeeSeedIcon,
    coffee_bean: coffeeBeanIcon,
    carrot_seed: carrotSeedIcon,
    carrot: carrotIcon,
    tomato_seed: tomatoSeedIcon,
    tomato: tomatoIcon,
    pumpkin_seed: pumpkinSeedIcon,
    pumpkin: pumpkinIcon,
    fertilizer: fertilizerIcon,
    pumpkin_soup: pumpkinSoupIcon,
    farm_pizza: farmPizzaIcon,
    cabbage_seed: cabbageSeedIcon,
    cabbage: cabbageIcon,
    eggplant_seed: eggplantSeedIcon,
    eggplant: eggplantIcon,
    chili_seed: chiliSeedIcon,
    chili: chiliIcon,
    watermelon_seed: watermelonSeedIcon,
    watermelon: watermelonIcon,
    blueberry_seed: blueberrySeedIcon,
    blueberry: blueberryIcon,
    grape_seed: grapeSeedIcon,
    grape: grapeIcon,
    fresh_salad: freshSaladIcon,
    spicy_stirfry: spicyStirfryIcon,
    bomb: bombIcon,
    cave_mushroom: caveMushroomIcon,
    geode: geodeIcon,
    gold_pickaxe: goldPickaxeIcon,
    diamond_pickaxe: diamondPickaxeIcon,
    fish_carp: fishCarpIcon,
    fish_salmon: fishSalmonIcon,
    fish_golden_koi: fishKoiIcon,
    slime_gel: slimeGelIcon,
    flower: flowerIcon,
    fence: fenceIcon,
    torch: torchIcon,
    campfire: campfireIcon,
    raw_beef: rawBeefIcon,
    raw_chicken: rawChickenIcon,
    raw_mutton: rawMuttonIcon,
    leather: leatherIcon,
    wool: woolIcon,
    feather: featherIcon,
    egg: eggIcon,
    milk: milkIcon,
    steak: steakIcon,
    roast_chicken: roastChickenIcon,
    lamb_stew: lambStewIcon,
    omelette: omeletteIcon,
    cheese: cheeseIcon,
    leather_bag: leatherBagIcon,
    coal: coalIcon,
    gold_ore: goldOreIcon,
    diamond: diamondIcon,
    aether_crystal: aetherCrystalIcon,
    iron_pickaxe: ironPickaxeIcon,
    iron_sword: ironSwordIcon,
    fuel_can: fuelCanIcon,
    horse_saddle: horseSaddleIcon,
    motorbike_key: motorbikeKeyIcon,
    car_key: carKeyIcon,
};

export const STORAGE_UI_SCALE = 'pinenova_ui_scale';

export function getUiScale(): number {
    const stored = localStorage.getItem(STORAGE_UI_SCALE);
    if (!stored && isMobileDevice()) {
        // Ergonomic responsive mobile HUD scale so hotbar sits cleanly between Joystick & Action buttons!
        const vw = typeof window !== 'undefined' ? window.innerWidth : 840;
        return Math.max(0.62, Math.min(0.84, vw / 980));
    }
    const raw = parseFloat(stored || '1.20');
    return Number.isFinite(raw) ? Math.max(0.62, Math.min(1.6, raw)) : 1.2;
}

export function setUiScale(scale: number) {
    const clamped = Math.max(0.62, Math.min(1.6, Math.round(scale * 20) / 20));
    localStorage.setItem(STORAGE_UI_SCALE, String(clamped));
    const hud = document.getElementById('pinenova-hud');
    if (hud) {
        (hud.style as any).zoom = String(clamped);
    }
}

/**
 * GameUI — Minecraft + Stardew Valley style HUD overlay.
 * - Top-Left: Nyawa (HP), Lapar (Hunger), Day/Time/Coords
 * - Bottom-Center: 9-slot Hotbar + [•••] expand button (same as pressing E)
 * - Unified Menu (E or •••): Tas (27 slots) + Crafting side-by-side in 1 modal
 */
export class GameUI {
    private root: HTMLDivElement;
    private styleEl: HTMLStyleElement;

    private hpFill!: HTMLDivElement;
    private hpText!: HTMLSpanElement;
    private hungerFill!: HTMLDivElement;
    private hungerText!: HTMLSpanElement;
    private timeEl!: HTMLDivElement;
    private coordsEl!: HTMLDivElement;
    private goldEl!: HTMLSpanElement;
    private weatherEl!: HTMLSpanElement;
    private minimapCanvas!: HTMLCanvasElement;
    private minimapCtx!: CanvasRenderingContext2D;
    // Sparse Infinite Chunk Minimap & Fog-of-War (supports -30M..+30M with tiny RAM!)
    private minimapChunkTiles = new Map<string, number[]>();
    private exploredChunks = new Map<string, Uint8Array>();
    private exploredCount: number = 0;

    // Full-screen interactive world map (M)
    private fullMapModal!: HTMLDivElement;
    private fullMapCanvas!: HTMLCanvasElement;
    private fullMapCtx!: CanvasRenderingContext2D;
    private fullMapPctEl!: HTMLSpanElement;
    private fullMapZoomEl!: HTMLSpanElement;
    private fullMapOpen: boolean = false;
    private boundMapKeyDown!: (e: KeyboardEvent) => void;
    private mapZoom: number = 2.0;
    private mapPanX: number = 0;
    private mapPanY: number = 0;
    private isDraggingMap: boolean = false;
    private dragStartX: number = 0;
    private dragStartY: number = 0;
    private lastPlayerX: number = 25;
    private lastPlayerY: number = 25;
    private lastAllNpcs: NpcState[] = [];
    private lastMinimapDrawTime: number = 0;

    private hotbarEl!: HTMLDivElement;
    private equippedNameEl!: HTMLDivElement;
    private toastEl!: HTMLDivElement;
    private actionHintEl!: HTMLDivElement;
    private lastHintText: string = '';
    private toastTimer: number | null = null;

    private modalEl!: HTMLDivElement;
    private modalInvBody!: HTMLDivElement;
    private modalCraftBody!: HTMLDivElement;
    private modalSocialBody!: HTMLDivElement;
    private modalQuestBody!: HTMLDivElement;
    private modalShopBody!: HTMLDivElement;
    private modalCreativeBody!: HTMLDivElement;
    private splitContainer!: HTMLDivElement;
    private tabBagBtn!: HTMLButtonElement;
    private tabSocialBtn!: HTMLButtonElement;
    private tabQuestBtn!: HTMLButtonElement;
    private tabShopBtn!: HTMLButtonElement;
    private tabCreativeBtn!: HTMLButtonElement;
    private modeBadgeEl!: HTMLSpanElement;
    private miniMenuEl!: HTMLDivElement;
    private celebrationEl!: HTMLDivElement;
    private miniMenuOpen: boolean = false;

    private inventory: Array<InventorySlot | null> = new Array(27).fill(null);
    private npcs: NpcState[] = [];
    private quests: QuestDef[] = [];
    private shopOffers: ShopOffer[] = [];
    private allItems: ItemDef[] = [];
    private gameMode: string = 'survival';
    private currentHour: number = 7.0;
    private currentDay: number = 1;
    private playerGold: number = 120;
    private selectedSlot: number = 0;
    private recipes: CraftRecipe[] = [];
    private menuOpen: boolean = false;
    private koperasiMode: boolean = false;
    private activeTab: 'bag' | 'social' | 'quest' | 'shop' | 'creative' = 'bag';
    private swapFromSlot: number | null = null;
    private dragGhostEl!: HTMLDivElement;
    private isPressDraggingItem: boolean = false;
    private itemDragStartX: number = 0;
    private itemDragStartY: number = 0;
    private hoveredDropEl: HTMLElement | null = null;
    private boundItemDragMove!: (e: MouseEvent) => void;
    private boundItemDragUp!: (e: MouseEvent) => void;
    private boundItemDragCancel!: (e: MouseEvent) => void;
    private lastInvFingerprint: string = '';
    private lastNpcFingerprint: string = '';

    private onSelectSlotCb: (slot: number) => void;
    private onCraftSuccessCb: (msg: string) => void;
    private onCelebrationCb?: (res: SocialActionResult) => void;
    private onOpenArchitectCb?: () => void;

    constructor(
        onSelectSlot: (slot: number) => void,
        onCraftSuccess: (msg: string) => void,
        onCelebration?: (res: SocialActionResult) => void,
        onOpenArchitect?: () => void
    ) {
        this.onSelectSlotCb = onSelectSlot;
        this.onCraftSuccessCb = onCraftSuccess;
        this.onCelebrationCb = onCelebration;
        this.onOpenArchitectCb = onOpenArchitect;

        this.styleEl = document.createElement('style');
        this.styleEl.textContent = this.buildStyles();
        document.head.appendChild(this.styleEl);

        this.root = document.createElement('div');
        this.root.id = 'pinenova-hud';
        if (isMobileDevice()) this.root.classList.add('pn-mobile-hud');
        (this.root.style as any).zoom = String(getUiScale());
        this.root.innerHTML = this.buildMarkup();
        document.body.appendChild(this.root);

        this.bindElements();
        this.loadRecipes();

        // Prevent HUD buttons from stealing keyboard focus (eliminates WebKitGTK WASD freeze!)
        this.root.addEventListener('click', (e) => {
            const target = e.target as HTMLElement | null;
            if (target && target.tagName === 'BUTTON') {
                target.blur();
            }
        });
    }

    private buildStyles(): string {
        return `
#pinenova-hud {
    position: fixed;
    inset: 0;
    pointer-events: none;
    font-family: "Pixelify Sans", monospace;
    color: #fff6e5;
    user-select: none;
    z-index: 500;
}
#pinenova-hud * {
    box-sizing: border-box;
}
.pn-panel {
    background: linear-gradient(180deg, #5c3a21 0%, #442916 100%);
    border: 3px solid #2b180c;
    box-shadow: inset 0 0 0 2px #8c5a34, 0 4px 12px rgba(0,0,0,0.45);
    border-radius: 6px;
}
.pn-top-left {
    position: absolute;
    top: 12px;
    left: 12px;
    padding: 8px 12px;
    min-width: 225px;
    pointer-events: auto;
}
.pn-bar-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 5px;
}
.pn-bar-label {
    font-size: 13px;
    font-weight: 700;
    width: 60px;
    text-shadow: 1px 1px 0 #241309;
}
.pn-bar-track {
    flex: 1;
    height: 14px;
    background: #23140b;
    border: 2px solid #1a0e07;
    border-radius: 3px;
    overflow: hidden;
}
.pn-bar-fill {
    height: 100%;
    transition: width 0.15s linear;
}
.pn-bar-hp { background: linear-gradient(180deg, #f25c54 0%, #c72c2c 100%); }
.pn-bar-hunger { background: linear-gradient(180deg, #f6b94c 0%, #d47a1f 100%); }
.pn-bar-val {
    font-size: 11px;
    width: 44px;
    text-align: right;
    color: #ffe8c2;
}
.pn-meta {
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid #754a29;
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #f3d7a8;
}
.pn-btn {
    background: linear-gradient(180deg, #9a693d 0%, #764c29 100%);
    border: 2px solid #2b180c;
    box-shadow: inset 0 1px 0 #c99662;
    color: #fff6e5;
    font-family: "Pixelify Sans", monospace;
    font-size: 13px;
    font-weight: 700;
    padding: 5px 10px;
    border-radius: 5px;
    cursor: pointer;
    text-shadow: 1px 1px 0 #2b180c;
}
.pn-btn:hover { filter: brightness(1.12); }
.pn-btn:active { transform: translateY(1px); }
.pn-btn-green {
    background: linear-gradient(180deg, #5da844 0%, #3d7a2b 100%);
    box-shadow: inset 0 1px 0 #8bd66e;
}
.pn-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}
.pn-bottom {
    position: absolute;
    bottom: 12px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    pointer-events: auto;
}
.pn-equipped-label {
    background: rgba(32, 18, 9, 0.85);
    border: 1px solid #8c5a34;
    padding: 2px 10px;
    border-radius: 4px;
    font-size: 13px;
    color: #ffe39b;
}
.pn-hotbar {
    display: flex;
    gap: 4px;
    padding: 6px;
    align-items: center;
}
.pn-slot {
    width: 46px;
    height: 46px;
    background: #362011;
    border: 2px solid #1f1108;
    box-shadow: inset 0 0 0 1px #6e4628;
    border-radius: 4px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}
.pn-slot:hover { background: #4a2d18; }
.pn-slot.selected {
    border-color: #ffd35c;
    box-shadow: inset 0 0 0 2px #ffae2b, 0 0 8px rgba(255, 211, 92, 0.55);
    background: #52321b;
}
.pn-slot.swap-source {
    border-color: #6ee7b7;
    box-shadow: inset 0 0 0 2px #34d399;
}
.pn-slot-expand {
    width: 46px;
    height: 46px;
    background: linear-gradient(180deg, #6e4628 0%, #4b2d18 100%);
    border: 2px solid #1f1108;
    box-shadow: inset 0 0 0 1px #a67448;
    border-radius: 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    margin-left: 4px;
    color: #ffe39b;
    font-weight: 700;
    line-height: 1;
}
.pn-slot-expand:hover { filter: brightness(1.15); }
.pn-slot-expand.active {
    border-color: #ffd35c;
    box-shadow: inset 0 0 0 2px #ffae2b;
}
.pn-dots {
    font-size: 18px;
    letter-spacing: 2px;
}
.pn-dots-key {
    font-size: 9px;
    color: #e6c696;
    margin-top: 2px;
}
.pn-slot img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
    pointer-events: none;
}
.pn-slot-num {
    position: absolute;
    top: 2px;
    left: 4px;
    font-size: 10px;
    color: #c8a276;
    text-shadow: 1px 1px 0 #1b0e06;
}
.pn-slot-qty {
    position: absolute;
    bottom: 1px;
    right: 4px;
    font-size: 12px;
    font-weight: 700;
    color: #ffffff;
    text-shadow: 1px 1px 0 #000, -1px -1px 0 #000;
}
.pn-hints {
    font-size: 11px;
    color: #f4dec0;
    background: rgba(24, 13, 6, 0.78);
    padding: 2px 10px;
    border-radius: 4px;
}
.pn-toast {
    position: absolute;
    bottom: 112px;
    left: 50%;
    transform: translateX(-50%);
    padding: 7px 16px;
    font-size: 14px;
    color: #fff6e5;
    opacity: 0;
    transition: opacity 0.2s ease;
    max-width: 520px;
    text-align: center;
}
.pn-toast.visible { opacity: 1; }

/* Unified Inventory + Crafting Modal (Minecraft-style) */
.pn-modal-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(14, 8, 4, 0.58);
    display: none;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
}
.pn-modal-backdrop.open { display: flex; }
.pn-modal {
    width: 820px;
    max-width: 95vw;
    max-height: 84vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}
.pn-modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    background: #3b2313;
    border-bottom: 2px solid #241309;
    font-size: 16px;
    font-weight: 700;
    color: #ffe39b;
}
.pn-modal-split {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    gap: 14px;
    padding: 14px;
    overflow-y: auto;
}
@media (max-width: 760px) {
    .pn-modal-split {
        grid-template-columns: 1fr;
    }
}
.pn-col-box {
    background: rgba(34, 19, 10, 0.55);
    border: 2px solid #2b180c;
    border-radius: 6px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    max-height: 62vh;
    overflow-y: auto;
}
.pn-col-title {
    font-size: 14px;
    font-weight: 700;
    color: #ffe39b;
    margin-bottom: 8px;
    padding-bottom: 4px;
    border-bottom: 1px solid #6e4628;
}
.pn-inv-grid {
    display: grid;
    grid-template-columns: repeat(9, 42px);
    gap: 4px;
    justify-content: center;
}
.pn-inv-grid .pn-slot {
    width: 42px;
    height: 42px;
}
.pn-inv-grid .pn-slot img {
    width: 28px;
    height: 28px;
    pointer-events: none;
    user-select: none;
}
.pn-slot.swap-source {
    border-color: #ffd859 !important;
    box-shadow: inset 0 0 0 2px rgba(255, 216, 89, 0.75);
    opacity: 0.48;
}
.pn-slot.drop-hover {
    border-color: #86efac !important;
    background: rgba(134, 239, 172, 0.22) !important;
    box-shadow: 0 0 10px rgba(134, 239, 172, 0.55), inset 0 0 0 2px rgba(134, 239, 172, 0.85);
    transform: scale(1.06);
}
#pn-drag-ghost {
    position: fixed;
    left: 0;
    top: 0;
    width: 44px;
    height: 44px;
    pointer-events: none;
    z-index: 99999;
    display: none;
    align-items: center;
    justify-content: center;
    transform: translate(-50%, -50%);
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.65));
    user-select: none;
}
#pn-drag-ghost img {
    width: 34px;
    height: 34px;
    image-rendering: pixelated;
}
#pn-drag-ghost .pn-ghost-qty {
    position: absolute;
    right: 2px;
    bottom: 0;
    font-size: 12px;
    font-weight: 800;
    color: #fff;
    text-shadow: 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000;
    font-family: monospace;
}

/* Minecraft-Bedrock-style Compact Collapsible Mobile HUD Overrides (keeps center view wide open!) */
.pn-hud-expand-btn {
    display: none;
}
#pinenova-hud.pn-mobile-hud .pn-top-left {
    top: 6px;
    left: 6px;
    padding: 5px 8px;
    min-width: 174px;
    max-width: 248px;
    background: rgba(56, 34, 18, 0.80);
    border-width: 2px;
}
#pinenova-hud.pn-mobile-hud .pn-hud-expand-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 18px;
    padding: 0;
    margin-left: 4px;
    border-radius: 4px;
    background: rgba(120, 74, 34, 0.85);
    border: 1.5px solid #d4a359;
    color: #fde68a;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
}
#pinenova-hud.pn-mobile-hud .pn-top-left:not(.pn-hud-expanded) .pn-gold-row,
#pinenova-hud.pn-mobile-hud .pn-top-left:not(.pn-hud-expanded) #pn-civic-row,
#pinenova-hud.pn-mobile-hud .pn-top-left:not(.pn-hud-expanded) #pn-coords {
    display: none !important;
}
#pinenova-hud.pn-mobile-hud .pn-bar-row {
    gap: 5px;
    margin-bottom: 3px;
}
#pinenova-hud.pn-mobile-hud .pn-bar-bg {
    height: 10px;
}
#pinenova-hud.pn-mobile-hud .pn-meta {
    font-size: 10.5px;
    margin-top: 2px;
    align-items: center;
}
#pinenova-hud.pn-mobile-hud .pn-minimap-wrap {
    top: 6px;
    right: 6px;
    padding: 3px;
    background: linear-gradient(180deg, rgba(92, 58, 33, 0.82) 0%, rgba(56, 34, 18, 0.88) 100%);
    border: 2px solid #c99a5b;
}
#pinenova-hud.pn-mobile-hud #pn-minimap {
    width: 72px !important;
    height: 72px !important;
}
#pinenova-hud.pn-mobile-hud .pn-minimap-lbl {
    display: none !important;
}
#pinenova-hud.pn-mobile-hud #pn-action-hints {
    display: none !important;
}
#pinenova-hud.pn-mobile-hud .pn-bottom {
    bottom: 6px;
}
#pinenova-hud.pn-mobile-hud .pn-equipped-label {
    font-size: 11px;
    padding: 1px 8px;
    margin-bottom: 2px;
}
#pinenova-hud.pn-mobile-hud .pn-modal {
    max-width: 96vw;
    max-height: 92vh;
}
.pn-inv-section-title {
    font-size: 11px;
    color: #e6c696;
    margin: 8px 0 4px;
}
.pn-recipe-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
}
.pn-recipe-row {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #362011;
    border: 2px solid #241309;
    border-radius: 5px;
    padding: 6px 8px;
}
.pn-recipe-icon {
    width: 34px;
    height: 34px;
    background: #28160b;
    border: 1px solid #6e4628;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}
.pn-recipe-icon img {
    width: 28px;
    height: 28px;
    image-rendering: pixelated;
}
.pn-recipe-info {
    flex: 1;
    min-width: 0;
}
.pn-recipe-title {
    font-size: 13px;
    font-weight: 700;
    color: #ffe6a8;
}
.pn-recipe-desc {
    font-size: 10px;
    color: #d8be98;
    margin-bottom: 2px;
}
.pn-recipe-ings {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 10px;
}
.pn-ing-ok { color: #86efac; }
.pn-ing-miss { color: #fca5a5; }
.pn-tabs {
    display: flex;
    gap: 6px;
}
.pn-tab-btn {
    background: #4e2f1a;
    border: 2px solid #241309;
    color: #d9bc92;
    font-family: "Pixelify Sans", monospace;
    font-size: 13px;
    font-weight: 700;
    padding: 5px 12px;
    border-radius: 5px;
    cursor: pointer;
}
.pn-tab-btn.active {
    background: #8c5a34;
    color: #fff6e5;
    border-color: #ffd35c;
}
.pn-social-list {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow-y: auto;
    max-height: 66vh;
}
.pn-npc-card {
    background: #362011;
    border: 2px solid #241309;
    border-radius: 6px;
    padding: 10px 12px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}
.pn-npc-main {
    flex: 1;
}
.pn-npc-name {
    font-size: 15px;
    font-weight: 700;
    color: #ffe6a8;
}
.pn-npc-badge {
    display: inline-block;
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    margin-left: 6px;
    background: #6e4628;
    color: #fff6e5;
}
.pn-npc-hearts {
    font-size: 13px;
    letter-spacing: 1px;
    margin: 3px 0;
    color: #f25c54;
}
.pn-npc-hearts .empty { color: #6e4e38; }
.pn-npc-sub {
    font-size: 11px;
    color: #d8be98;
}
.pn-npc-actions {
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex-shrink: 0;
}
.pn-btn-pink {
    background: linear-gradient(180deg, #d95b85 0%, #a8395f 100%);
    box-shadow: inset 0 1px 0 #f79ab8;
}
.pn-gold-row {
    margin-top: 5px;
    padding-top: 5px;
    border-top: 1px solid #754a29;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 13px;
}
.pn-gold-val { color: #ffd859; font-weight: 700; }
.pn-minimap-wrap {
    position: absolute;
    top: 12px;
    right: 12px;
    padding: 5px;
    pointer-events: auto;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
}
.pn-minimap-wrap canvas {
    width: 132px;
    height: 132px;
    image-rendering: pixelated;
    border: 2px solid #23140b;
    border-radius: 4px;
    background: #0b0c10;
}
.pn-minimap-lbl {
    font-size: 11px;
    color: #ffe39b;
    font-weight: 700;
}
.pn-action-hints {
    position: absolute;
    bottom: 22px;
    right: 22px;
    padding: 12px 18px;
    max-width: 440px;
    display: none;
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
    border: 3px solid #ffd35c !important;
    box-shadow: inset 0 0 0 2px #8c5a34, 0 6px 20px rgba(0,0,0,0.72), 0 0 14px rgba(255, 211, 92, 0.35) !important;
}
.pn-action-hints.visible {
    display: flex;
}
.pn-hint-row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 16px;
    font-weight: 700;
    color: #fff8e7;
    text-shadow: 1px 1px 0 #1c0f07;
}
.pn-key-badge {
    background: linear-gradient(180deg, #3c2212 0%, #241309 100%);
    border: 2px solid #ffd35c;
    color: #ffe588;
    border-radius: 5px;
    padding: 3px 10px;
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
    box-shadow: 0 2px 0 #160b05;
}
/* Full-Screen GTA / RTS Exploration World Map (M) */
.pn-fullmap-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(8, 10, 14, 0.88);
    display: none;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
    z-index: 650;
}
.pn-fullmap-backdrop.open { display: flex; }
.pn-fullmap-box {
    width: 92vw;
    height: 88vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}
.pn-fullmap-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 16px;
    background: #3b2313;
    border-bottom: 2px solid #241309;
    gap: 10px;
    flex-wrap: wrap;
}
.pn-fullmap-controls {
    display: flex;
    align-items: center;
    gap: 8px;
}
.pn-fullmap-stage {
    flex: 1;
    position: relative;
    background: #0b0c10;
    overflow: hidden;
    cursor: grab;
}
.pn-fullmap-stage:active { cursor: grabbing; }
.pn-fullmap-stage canvas {
    width: 100%;
    height: 100%;
    display: block;
    image-rendering: pixelated;
}
.pn-fullmap-legend {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    padding: 7px 16px;
    background: #2e1a0e;
    border-top: 2px solid #241309;
    font-size: 12px;
    color: #f3d7a8;
}
/* Mini Hover Interaction Menu for NPCs & Merchants */
.pn-mini-menu {
    position: fixed;
    display: none;
    flex-direction: column;
    gap: 5px;
    min-width: 210px;
    padding: 9px;
    pointer-events: auto;
    z-index: 700;
    border: 3px solid #ffd35c !important;
    box-shadow: inset 0 0 0 2px #8c5a34, 0 8px 24px rgba(0,0,0,0.75) !important;
}
.pn-mini-menu.open { display: flex; }
.pn-mini-title {
    font-size: 14px;
    font-weight: 700;
    color: #ffe39b;
    padding-bottom: 5px;
    border-bottom: 1px solid #754a29;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}
.pn-mini-btn {
    width: 100%;
    text-align: left;
    padding: 6px 10px;
    font-size: 13px;
}
/* Dating Celebration Full-Screen Banner */
.pn-celebration {
    position: fixed;
    inset: 0;
    display: none;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle, rgba(255, 110, 170, 0.32) 0%, rgba(20, 8, 18, 0.72) 100%);
    pointer-events: auto;
    z-index: 850;
}
.pn-celebration.open { display: flex; }
.pn-celebration-card {
    padding: 26px 38px;
    text-align: center;
    max-width: 520px;
    border: 4px solid #ff85b3 !important;
    box-shadow: 0 0 40px rgba(255, 110, 170, 0.65), inset 0 0 0 2px #ffe39b !important;
}
.pn-mode-badge {
    display: none;
    background: linear-gradient(180deg, #f59e0b 0%, #b45309 100%);
    color: #fff8dc;
    font-size: 11px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    border: 1px solid #fde047;
}
.pn-creative-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 8px;
}
.pn-btn-18 {
    background: linear-gradient(180deg, #991b1b 0%, #6b1111 100%);
    border-color: #ef4444;
    box-shadow: inset 0 1px 0 #f87171;
    color: #fff5f5;
}
.pn-badge-18 {
    display: inline-block;
    background: #dc2626;
    color: #ffffff;
    border: 1px solid #fecaca;
    font-size: 10px;
    font-weight: 800;
    padding: 1px 5px;
    border-radius: 4px;
    margin-left: 6px;
    letter-spacing: 0.4px;
    vertical-align: middle;
}
/* Real-World Relationship Psychology Box (Pacar / Pasangan only!) */
.pn-psych-box {
    margin-top: 8px;
    padding: 9px 11px;
    background: rgba(24, 11, 18, 0.72);
    border: 1px solid #9d4e73;
    border-radius: 6px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.pn-psych-bars {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
}
.pn-psych-col {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 11px;
}
.pn-psych-track {
    height: 7px;
    background: #1b0e12;
    border: 1px solid #4a2433;
    border-radius: 3px;
    overflow: hidden;
}
.pn-psych-fill { height: 100%; transition: width 0.2s ease; }
.pn-desire-box {
    background: rgba(88, 38, 62, 0.45);
    border: 1px dashed #f472b6;
    border-radius: 5px;
    padding: 6px 8px;
    font-size: 12px;
    color: #ffe4f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}
.pn-coach-tip {
    font-size: 11px;
    color: #fde68a;
    background: rgba(52, 34, 14, 0.55);
    border-left: 3px solid #f59e0b;
    padding: 5px 8px;
    border-radius: 3px;
    line-height: 1.4;
}
        `;
    }

    private buildMarkup(): string {
        return `
<div class="pn-panel pn-top-left">
    <div class="pn-bar-row">
        <span class="pn-bar-label">♥ Nyawa</span>
        <div class="pn-bar-track"><div id="pn-hp-fill" class="pn-bar-fill pn-bar-hp" style="width:100%"></div></div>
        <span id="pn-hp-val" class="pn-bar-val">100/100</span>
    </div>
    <div class="pn-bar-row">
        <span class="pn-bar-label">🍗 Lapar</span>
        <div class="pn-bar-track"><div id="pn-hunger-fill" class="pn-bar-fill pn-bar-hunger" style="width:100%"></div></div>
        <span id="pn-hunger-val" class="pn-bar-val">100/100</span>
    </div>
    <div class="pn-meta">
        <div id="pn-time">Hari 1 • 07:00</div>
        <div style="display:flex;align-items:center;gap:4px;">
            <div id="pn-coords">(0, 0)</div>
            <button id="pn-hud-expand-btn" class="pn-hud-expand-btn" title="Tampilkan / Sembunyikan Info Lengkap">⋮</button>
        </div>
    </div>
    <div class="pn-gold-row">
        <span id="pn-gold" class="pn-gold-val">🪙 120 G</span>
        <span id="pn-mode-badge" class="pn-mode-badge">✨ CREATIVE</span>
        <span id="pn-weather">☀️ Cerah</span>
        <button id="pn-btn-sleep" class="pn-btn" style="padding:2px 7px;font-size:11px;" title="Tidur sampai pagi">🛏️ Tidur</button>
    </div>
    <div id="pn-civic-row" style="margin-top:5px;padding-top:4px;border-top:1px solid #754a29;display:flex;align-items:center;justify-content:space-between;gap:5px;font-size:11px;color:#dbeafe;flex-wrap:wrap;">
        <span id="pn-civic-rank" style="font-weight:700;color:#ffe39b;">🧭 Perantau / Pekerja</span>
        <div style="display:flex;gap:4px;">
            <button id="pn-btn-architect" class="pn-btn" style="padding:2px 6px;font-size:11px;background:#1d4ed8;border-color:#93c5fd;" title="Buka Meja Cetak Biru Arsitek [B]">📐 Arsitek [B]</button>
            <button id="pn-btn-set-home" class="pn-btn" style="padding:2px 6px;font-size:11px;" title="Tetapkan lokasi ini sebagai Home Base">🏡</button>
            <button id="pn-btn-go-home" class="pn-btn pn-btn-green" style="padding:2px 6px;font-size:11px;" title="Fast Travel pulang ke Home Base">🧭 Pulang</button>
        </div>
    </div>
    <div id="pn-vehicle-row" style="display:none;margin-top:5px;padding:4px 7px;background:rgba(15,23,42,0.55);border:1px solid #38bdf8;border-radius:5px;font-size:11px;color:#e0f2fe;align-items:center;justify-content:space-between;gap:6px;">
        <span id="pn-vehicle-label">🐎 Kuda</span>
        <span id="pn-vehicle-energy" style="font-weight:700;color:#fde047;">100%</span>
    </div>
</div>

<div id="pn-minimap-wrap" class="pn-panel pn-minimap-wrap" title="Klik atau tekan M untuk membuka Peta Dunia Fullscreen">
    <canvas id="pn-minimap" width="132" height="132"></canvas>
    <div class="pn-minimap-lbl">🗺️ Radar [M: Peta Penuh]</div>
</div>

<div id="pn-fullmap-backdrop" class="pn-fullmap-backdrop">
    <div class="pn-panel pn-fullmap-box">
        <div class="pn-fullmap-header">
            <span style="font-size:17px;font-weight:700;color:#ffe39b;">🗺️ Peta Dunia Eksplorasi <span id="pn-fullmap-pct" style="font-size:13px;color:#86efac;margin-left:8px;">0% Tereksplorasi</span></span>
            <div class="pn-fullmap-controls">
                <button id="pn-map-zoom-out" class="pn-btn" title="Zoom Out (-)">➖</button>
                <span id="pn-map-zoom-val" style="min-width:46px;text-align:center;font-size:13px;font-weight:700;color:#ffe39b;">2.0x</span>
                <button id="pn-map-zoom-in" class="pn-btn" title="Zoom In (+)">➕</button>
                <button id="pn-map-center" class="pn-btn pn-btn-green" title="Fokus ke Player (C)">🎯 Fokus [C]</button>
                <button id="pn-map-close" class="pn-btn">✕ Tutup [M / ESC]</button>
            </div>
        </div>
        <div id="pn-fullmap-stage" class="pn-fullmap-stage">
            <canvas id="pn-fullmap-canvas"></canvas>
        </div>
        <div class="pn-fullmap-legend">
            <span>⬜ Kamu</span>
            <span>🟩 Warga Desa</span>
            <span>🩷 Pacar/Pasangan</span>
            <span>🟨 Hewan</span>
            <span>🟥 Slime</span>
            <span>⬛ Belum Dieksplorasi</span>
            <span style="margin-left:auto;"><b>+ / - / Scroll</b>: Zoom • <b>Drag / WASD / Panah</b>: Geser • <b>C</b>: Fokus</span>
        </div>
    </div>
</div>

<div id="pn-toast" class="pn-panel pn-toast"></div>
<div id="pn-action-hints" class="pn-panel pn-action-hints"></div>
<div id="pn-mini-menu" class="pn-panel pn-mini-menu"></div>
<div id="pn-celebration" class="pn-celebration"></div>

<div class="pn-bottom">
    <div id="pn-equipped-name" class="pn-equipped-label">Kapak Kayu</div>
    <div id="pn-hotbar" class="pn-panel pn-hotbar"></div>
    <div class="pn-hints" style="${isMobileDevice() ? 'display:none;' : ''}">WASD: Jalan | 1-9/Scroll: Pilih | Klik Kiri: Alat | Klik Kanan: Ngobrol/Makan | E / •••: Tas & Craft</div>
</div>

<div id="pn-modal-backdrop" class="pn-modal-backdrop">
    <div class="pn-panel pn-modal">
        <div class="pn-modal-header">
            <div class="pn-tabs">
                <button id="pn-tab-bag" class="pn-tab-btn active">🎒 Tas &amp; 🔨 Craft</button>
                <button id="pn-tab-social" class="pn-tab-btn">♥ Sosial &amp; Keluarga</button>
                <button id="pn-tab-quest" class="pn-tab-btn">📜 Misi</button>
                <button id="pn-tab-shop" class="pn-tab-btn" style="display:none;">🏪 Koperasi Desa &amp; Pasar Tani</button>
                <button id="pn-tab-creative" class="pn-tab-btn" style="display:none;border-color:#ffd35c;color:#ffe588;">✨ Creative</button>
            </div>
            <button id="pn-modal-close" class="pn-btn">✕ [E / ESC]</button>
        </div>
        <div id="pn-modal-split" class="pn-modal-split">
            <div class="pn-col-box">
                <div class="pn-col-title">🎒 Tas &amp; Hotbar (Klik / Geser item ke slot mana pun)</div>
                <div id="pn-modal-inv"></div>
            </div>
            <div class="pn-col-box">
                <div class="pn-col-title">🔨 Crafting</div>
                <div id="pn-modal-craft"></div>
            </div>
        </div>
        <div id="pn-modal-social" class="pn-social-list" style="display:none;"></div>
        <div id="pn-modal-quest" class="pn-social-list" style="display:none;"></div>
        <div id="pn-modal-shop" class="pn-social-list" style="display:none;"></div>
        <div id="pn-modal-creative" class="pn-social-list" style="display:none;"></div>
    </div>
</div>
        `;
    }

    private bindElements() {
        this.hpFill = this.root.querySelector('#pn-hp-fill')!;
        this.hpText = this.root.querySelector('#pn-hp-val')!;
        this.hungerFill = this.root.querySelector('#pn-hunger-fill')!;
        this.hungerText = this.root.querySelector('#pn-hunger-val')!;
        this.timeEl = this.root.querySelector('#pn-time')!;
        this.coordsEl = this.root.querySelector('#pn-coords')!;
        const topLeftPanel = this.root.querySelector('.pn-top-left') as HTMLDivElement | null;
        const expandHudBtn = this.root.querySelector('#pn-hud-expand-btn') as HTMLButtonElement | null;
        if (topLeftPanel && expandHudBtn) {
            expandHudBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const expanded = topLeftPanel.classList.toggle('pn-hud-expanded');
                expandHudBtn.textContent = expanded ? '✕' : '⋮';
            });
        }
        this.goldEl = this.root.querySelector('#pn-gold')!;
        this.weatherEl = this.root.querySelector('#pn-weather')!;
        this.minimapCanvas = this.root.querySelector('#pn-minimap')!;
        this.minimapCtx = this.minimapCanvas.getContext('2d')!;
        this.fullMapModal = this.root.querySelector('#pn-fullmap-backdrop')!;
        this.fullMapCanvas = this.root.querySelector('#pn-fullmap-canvas')!;
        this.fullMapCtx = this.fullMapCanvas.getContext('2d')!;
        this.fullMapPctEl = this.root.querySelector('#pn-fullmap-pct')!;
        this.fullMapZoomEl = this.root.querySelector('#pn-map-zoom-val')!;
        this.hotbarEl = this.root.querySelector('#pn-hotbar')!;
        this.equippedNameEl = this.root.querySelector('#pn-equipped-name')!;
        this.toastEl = this.root.querySelector('#pn-toast')!;
        this.actionHintEl = this.root.querySelector('#pn-action-hints')!;
        this.modalEl = this.root.querySelector('#pn-modal-backdrop')!;
        this.modalInvBody = this.root.querySelector('#pn-modal-inv')!;
        this.modalCraftBody = this.root.querySelector('#pn-modal-craft')!;
        this.modalSocialBody = this.root.querySelector('#pn-modal-social')!;
        this.modalQuestBody = this.root.querySelector('#pn-modal-quest')!;
        this.modalShopBody = this.root.querySelector('#pn-modal-shop')!;
        this.modalCreativeBody = this.root.querySelector('#pn-modal-creative')!;
        this.splitContainer = this.root.querySelector('#pn-modal-split')!;
        this.tabBagBtn = this.root.querySelector('#pn-tab-bag')!;
        this.tabSocialBtn = this.root.querySelector('#pn-tab-social')!;
        this.tabQuestBtn = this.root.querySelector('#pn-tab-quest')!;
        this.tabShopBtn = this.root.querySelector('#pn-tab-shop')!;
        this.tabCreativeBtn = this.root.querySelector('#pn-tab-creative')!;
        this.modeBadgeEl = this.root.querySelector('#pn-mode-badge')!;
        this.miniMenuEl = this.root.querySelector('#pn-mini-menu')!;
        this.celebrationEl = this.root.querySelector('#pn-celebration')!;

        this.tabBagBtn.addEventListener('click', () => this.switchTab('bag'));
        this.tabSocialBtn.addEventListener('click', () => this.switchTab('social'));
        this.tabQuestBtn.addEventListener('click', () => this.switchTab('quest'));
        this.tabShopBtn.addEventListener('click', () => this.switchTab('shop'));
        this.tabCreativeBtn.addEventListener('click', () => this.switchTab('creative'));
        this.root.querySelector('#pn-minimap-wrap')!.addEventListener('click', () => this.toggleFullMap());
        this.root.querySelector('#pn-map-close')!.addEventListener('click', () => this.closeFullMap());
        this.root.querySelector('#pn-map-zoom-in')!.addEventListener('click', () => {
            this.zoomMapAt(1.35, this.fullMapCanvas.width / 2, this.fullMapCanvas.height / 2);
        });
        this.root.querySelector('#pn-map-zoom-out')!.addEventListener('click', () => {
            this.zoomMapAt(1 / 1.35, this.fullMapCanvas.width / 2, this.fullMapCanvas.height / 2);
        });
        this.root.querySelector('#pn-map-center')!.addEventListener('click', () => {
            this.centerFullMapOnPlayer();
            this.renderFullMap();
        });

        const stage = this.root.querySelector('#pn-fullmap-stage') as HTMLDivElement;
        stage.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = this.fullMapCanvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;
            this.zoomMapAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, mx, my);
        }, { passive: false });
        stage.addEventListener('dblclick', (e) => {
            const rect = this.fullMapCanvas.getBoundingClientRect();
            this.zoomMapAt(1.5, e.clientX - rect.left, e.clientY - rect.top);
        });
        stage.addEventListener('mousedown', (e) => {
            this.isDraggingMap = true;
            this.dragStartX = e.clientX - this.mapPanX;
            this.dragStartY = e.clientY - this.mapPanY;
        });
        window.addEventListener('mousemove', (e) => {
            if (!this.isDraggingMap || !this.fullMapOpen) return;
            this.mapPanX = e.clientX - this.dragStartX;
            this.mapPanY = e.clientY - this.dragStartY;
            this.renderFullMap();
        });
        window.addEventListener('mouseup', () => {
            this.isDraggingMap = false;
        });

        // Effortless keyboard navigation when Full-Screen Map is open (+ / -, WASD / Arrows, C)
        this.boundMapKeyDown = (e: KeyboardEvent) => {
            if (!this.fullMapOpen) return;
            const k = e.key;
            if (k === '+' || k === '=' || e.code === 'NumpadAdd') {
                e.preventDefault();
                this.zoomMapAt(1.3, this.fullMapCanvas.width / 2, this.fullMapCanvas.height / 2);
            } else if (k === '-' || k === '_' || e.code === 'NumpadSubtract') {
                e.preventDefault();
                this.zoomMapAt(1 / 1.3, this.fullMapCanvas.width / 2, this.fullMapCanvas.height / 2);
            } else if (k === 'w' || k === 'W' || k === 'ArrowUp') {
                e.preventDefault();
                this.mapPanY += 68;
                this.renderFullMap();
            } else if (k === 's' || k === 'S' || k === 'ArrowDown') {
                e.preventDefault();
                this.mapPanY -= 68;
                this.renderFullMap();
            } else if (k === 'a' || k === 'A' || k === 'ArrowLeft') {
                e.preventDefault();
                this.mapPanX += 68;
                this.renderFullMap();
            } else if (k === 'd' || k === 'D' || k === 'ArrowRight') {
                e.preventDefault();
                this.mapPanX -= 68;
                this.renderFullMap();
            } else if (k === 'c' || k === 'C' || k === ' ') {
                e.preventDefault();
                this.centerFullMapOnPlayer();
                this.renderFullMap();
            }
        };
        window.addEventListener('keydown', this.boundMapKeyDown);

        // Minecraft-style floating item ghost attached directly to document.body (outside #pinenova-hud CSS zoom)
        this.dragGhostEl = document.createElement('div');
        this.dragGhostEl.id = 'pn-drag-ghost';
        document.body.appendChild(this.dragGhostEl);

        this.boundItemDragMove = (e: MouseEvent) => {
            if (this.swapFromSlot === null || !this.menuOpen) return;
            this.dragGhostEl.style.left = `${e.clientX}px`;
            this.dragGhostEl.style.top = `${e.clientY}px`;
            const targetEl = this.findSlotElementAt(e.clientX, e.clientY);
            if (this.hoveredDropEl !== targetEl) {
                if (this.hoveredDropEl) this.hoveredDropEl.classList.remove('drop-hover');
                this.hoveredDropEl = targetEl;
                if (this.hoveredDropEl) this.hoveredDropEl.classList.add('drop-hover');
            }
        };

        this.boundItemDragUp = (e: MouseEvent) => {
            if (!this.isPressDraggingItem || this.swapFromSlot === null) return;
            this.isPressDraggingItem = false;
            const movedDist = Math.hypot(e.clientX - this.itemDragStartX, e.clientY - this.itemDragStartY);
            const targetEl = this.findSlotElementAt(e.clientX, e.clientY);
            const targetIdx = targetEl ? Number(targetEl.dataset.slotIdx) : NaN;
            if (movedDist >= 6) {
                // Drag-and-drop release: drop on hovered slot, or cancel if dropped outside slots
                if (!Number.isNaN(targetIdx) && targetIdx !== this.swapFromSlot) {
                    void this.commitSlotMove(this.swapFromSlot, targetIdx);
                } else if (Number.isNaN(targetIdx)) {
                    this.clearHeldItem(true);
                }
            }
            // If movedDist < 6, keep the item attached to the cursor (Minecraft click-to-pickup mode)
        };

        this.boundItemDragCancel = (e: MouseEvent) => {
            if (this.swapFromSlot !== null && this.menuOpen) {
                e.preventDefault();
                this.clearHeldItem(true);
            }
        };

        window.addEventListener('pointermove', this.boundItemDragMove);
        window.addEventListener('pointerup', this.boundItemDragUp);
        window.addEventListener('contextmenu', this.boundItemDragCancel);
        this.root.querySelector('#pn-btn-sleep')!.addEventListener('click', async () => {
            try {
                const res = await TauriBridge.sleepUntilMorning();
                SoundFX.playAction('eat');
                this.showMessage(res.message, 5200);
                this.refreshCivicBadge();
            } catch (err) {
                console.error(err);
            }
        });
        this.root.querySelector('#pn-btn-architect')!.addEventListener('click', () => {
            this.onOpenArchitectCb?.();
        });
        this.root.querySelector('#pn-btn-set-home')!.addEventListener('click', async () => {
            const msg = await TauriBridge.setHomeBase();
            SoundFX.playAction('place');
            this.showMessage(msg, 3400);
            this.refreshCivicBadge();
        });
        this.root.querySelector('#pn-btn-go-home')!.addEventListener('click', async () => {
            const msg = await TauriBridge.fastTravelHome();
            SoundFX.playAction('complete');
            this.showMessage(msg, 3000);
        });
        this.refreshCivicBadge();
        this.root.querySelector('#pn-modal-close')!.addEventListener('click', () => this.closeModal());
        this.modalEl.addEventListener('click', (e) => {
            if (e.target === this.modalEl) this.closeModal();
        });
    }

    private async loadRecipes() {
        try {
            const [recipes, quests, shopOffers, allItems] = await Promise.all([
                TauriBridge.getCraftingRecipes(),
                TauriBridge.getQuests(),
                TauriBridge.getShopOffers(),
                TauriBridge.getAllItems(),
            ]);
            this.recipes = recipes;
            this.quests = quests;
            this.shopOffers = shopOffers;
            this.allItems = allItems;
        } catch (err) {
            console.error('Failed to load crafting recipes / quests / shop / items:', err);
        }
    }

    /** Refreshes the Civic Progression Rank & Regional Culture label in Top-Left HUD. */
    async refreshCivicBadge() {
        try {
            const c = await TauriBridge.getCivicStatus();
            const el = this.root.querySelector('#pn-civic-rank');
            if (el) {
                el.textContent = `🏅 ${c.rank_title} • ${c.local_culture_name}`;
                (el as HTMLElement).title = `${c.local_culture_desc} | ${c.next_rank_hint}`;
            }
        } catch {
            // ignore in standalone mode
        }
    }

    applyUiScale() {
        (this.root.style as any).zoom = String(getUiScale());
    }

    setCurrentHour(hour: number) {
        this.currentHour = hour;
    }

    isShopOpenNow(): boolean {
        return this.currentHour >= 8.0 && this.currentHour < 18.0;
    }

    setGameMode(mode: string) {
        if (this.gameMode === mode) return;
        this.gameMode = mode || 'survival';
        const isCreative = this.gameMode === 'creative';
        this.modeBadgeEl.style.display = isCreative ? 'inline-block' : 'none';
        this.tabCreativeBtn.style.display = isCreative && !this.koperasiMode ? 'inline-block' : 'none';
        if (this.menuOpen && this.activeTab === 'social') {
            this.renderSocialBody();
        }
    }

    isCreativeMode(): boolean {
        return this.gameMode === 'creative';
    }

    /** Shows a romantic full-screen celebration overlay when starting to date! */
    showDatingCelebration(partnerName: string) {
        SoundFX.playAction('dating');
        this.celebrationEl.innerHTML = `
            <div class="pn-panel pn-celebration-card">
                <div style="font-size:38px;margin-bottom:6px;">💕🌹💖</div>
                <div style="font-size:24px;font-weight:700;color:#ffe39b;margin-bottom:8px;">RESMI BERPACARAN!</div>
                <div style="font-size:16px;color:#ffd1e3;margin-bottom:14px;">
                    Kamu &amp; <b>${partnerName}</b> sekarang resmi menjadi sepasang kekasih di Pinenova!
                </div>
                <div style="font-size:13px;color:#fff6e5;opacity:0.9;margin-bottom:16px;">
                    Sekarang kamu bisa <b>Peluk [H]</b>, <b>Cium [K]</b>, &amp; <b>Gandeng Tangan [G]</b> ke mana pun!
                </div>
                <button id="pn-cel-ok" class="pn-btn pn-btn-pink" style="font-size:15px;padding:8px 22px;">♥ Bahagia Sekali!</button>
            </div>
        `;
        this.celebrationEl.classList.add('open');
        const closeCel = () => this.celebrationEl.classList.remove('open');
        this.celebrationEl.querySelector('#pn-cel-ok')?.addEventListener('click', closeCel);
        this.celebrationEl.onclick = (e) => {
            if (e.target === this.celebrationEl) closeCel();
        };
    }

    /** Tasteful Sims-style romantic starry fade-to-black overlay for married-only 18+ moments. */
    showIntimateNightOverlay(partnerName: string, kind: 'intimate_night' | 'intimate_date') {
        SoundFX.playAction('kiss');
        const isNight = kind === 'intimate_night';
        this.celebrationEl.innerHTML = `
            <div class="pn-panel pn-celebration-card" style="background:linear-gradient(180deg,#2a0d18 0%,#14060c 100%);border-color:#ef4444 !important;">
                <div style="margin-bottom:8px;">
                    <span class="pn-badge-18" style="font-size:12px;padding:2px 8px;">🔞 18+ KHUSUS PASANGAN NIKAH</span>
                </div>
                <div style="font-size:40px;margin-bottom:6px;">${isNight ? '🌙❤️🔥✨' : '🕯️🍷❤️✨'}</div>
                <div style="font-size:22px;font-weight:700;color:#fecaca;margin-bottom:8px;">
                    ${isNight ? 'Malam Romantis Bersama' : 'Kencan Malam Romantis'}
                </div>
                <div style="font-size:15px;color:#ffe4e6;margin-bottom:14px;">
                    ${isNight
                        ? `Kamu &amp; <b>${partnerName}</b> menghabiskan malam yang hangat dan penuh cinta bersama di bawah cahaya bintang... ♥`
                        : `Kamu &amp; <b>${partnerName}</b> menikmati makan malam romantis diterangi cahaya lilin yang hangat... 🍷♥`}
                </div>
                <div style="font-size:12px;color:#86efac;margin-bottom:16px;">
                    ${isNight ? '✨ Nyawa &amp; Lapar pulih 100% • +100 Poin Hati' : '✨ Lapar pulih 100% • +20 Nyawa • +75 Poin Hati'}
                </div>
                <button id="pn-cel-ok" class="pn-btn pn-btn-18" style="font-size:14px;padding:8px 22px;">♥ Lanjutkan</button>
            </div>
        `;
        this.celebrationEl.classList.add('open');
        const closeCel = () => this.celebrationEl.classList.remove('open');
        this.celebrationEl.querySelector('#pn-cel-ok')?.addEventListener('click', closeCel);
        this.celebrationEl.onclick = (e) => {
            if (e.target === this.celebrationEl) closeCel();
        };
    }

    /** Opens the sleek Mini Hover Interaction Menu right beside an NPC or Merchant! */
    openMiniNpcMenu(
        npc: NpcState,
        screenX: number,
        screenY: number,
        equipped: InventorySlot | null,
        handlers: {
            onTalk: () => void;
            onGift: () => void;
            onHug: () => void;
            onKiss: () => void;
            onToggleFollow: () => void;
            onDate: () => void;
            onMarry: () => void;
            onOpenShop: () => void;
            onIntimate: (kind: 'woohoo' | 'deep_kiss' | 'romantic_dinner') => void;
        }
    ) {
        this.closeModal();
        this.miniMenuOpen = true;
        this.miniMenuEl.innerHTML = '';

        const hearts = Math.min(10, Math.floor((npc.relationship_points || 0) / 100));
        const isCreative = this.isCreativeMode();

        const title = document.createElement('div');
        title.className = 'pn-mini-title';
        const isPartner = npc.relationship_status === 'Pacar' || npc.relationship_status === 'Pasangan';
        const moodPill = isPartner && npc.mood_state ? ` • ${this.formatMoodEmoji(npc.mood_state)}` : '';
        title.innerHTML = `<span>${npc.name} <small style="color:#ff85b3;">(${hearts}♥)</small></span><span style="font-size:11px;color:#d9bc92;">${npc.relationship_status}${moodPill}</span>`;
        this.miniMenuEl.appendChild(title);

        // Show live Partner Desire hint right inside Mini Hover Menu when dating/married!
        if (isPartner && npc.partner_desire_text) {
            const dEl = document.createElement('div');
            dEl.style.cssText = 'font-size:11px;color:#ffd1e3;background:rgba(88,38,62,0.55);padding:4px 7px;border-radius:4px;border:1px dashed #f472b6;margin-bottom:2px;';
            dEl.textContent = `💌 ${npc.partner_desire_text}`;
            this.miniMenuEl.appendChild(dEl);
        }

        const addBtn = (labelHtml: string, cls: string, onClick: () => void) => {
            const b = document.createElement('button');
            b.className = `pn-btn pn-mini-btn ${cls}`;
            b.innerHTML = labelHtml;
            b.addEventListener('click', () => {
                this.closeMiniNpcMenu();
                onClick();
            });
            this.miniMenuEl.appendChild(b);
        };

        const showTopicPicker = () => {
            this.miniMenuEl.innerHTML = '';
            const tHead = document.createElement('div');
            tHead.className = 'pn-mini-title';
            tHead.innerHTML = `<span>💬 Pilih Topik — ${npc.name}</span>`;
            this.miniMenuEl.appendChild(tHead);

            const pickTopic = (label: string, topic: string, cls = '') => {
                addBtn(label, cls, async () => {
                    const res = await TauriBridge.talkWithTopic(npc.entity_id, topic);
                    if (res.success) SoundFX.playAction('till');
                    if (!res.success || res.message.includes('💢')) {
                        this.showMessage(res.message, 4200);
                    }
                });
            };

            pickTopic('☀️ Tanya Kabar & Aktivitas', 'kabar');
            pickTopic('😄 Bercanda', 'bercanda');
            pickTopic('✨ Puji & Apresiasi', 'puji', 'pn-btn-green');
            pickTopic('🗞️ Kabar Desa & Tren Pasar', 'gosip');
            if (isPartner || isCreative) {
                pickTopic('💞 Curhat Mendalam (Deep Talk)', 'deeptalk', 'pn-btn-pink');
                pickTopic('🌹 Rayu Romantis (Flirt)', 'flirt', 'pn-btn-pink');
                pickTopic('🤝 Bicara Masa Depan / Minta Maaf', 'repair', 'pn-btn-green');
            }
            const backBtn = document.createElement('button');
            backBtn.className = 'pn-btn pn-mini-btn';
            backBtn.textContent = '← Kembali';
            backBtn.addEventListener('click', () => {
                this.openMiniNpcMenu(npc, screenX, screenY, equipped, handlers);
            });
            this.miniMenuEl.appendChild(backBtn);
        };

        const talkBtn = document.createElement('button');
        talkBtn.className = 'pn-btn pn-mini-btn';
        talkBtn.textContent = '💬 Ngobrol (Pilih Topik) ▸';
        talkBtn.addEventListener('click', showTopicPicker);
        this.miniMenuEl.appendChild(talkBtn);

        const eqId = equipped?.item_id || '';
        const isGiftable =
            !!equipped &&
            (equipped.category === 'food' ||
                eqId === 'flower' ||
                eqId === 'diamond' ||
                eqId === 'aether_crystal' ||
                eqId === 'gold_ore' ||
                eqId === 'iron_ore' ||
                eqId === 'wood' ||
                eqId === 'stone');
        if (isGiftable && equipped) {
            addBtn(`🎁 Beri ${equipped.name}`, 'pn-btn-green', handlers.onGift);
        }

        const jobLow = (npc.job || '').toLowerCase();

        // Medical Clinic services when talking to Dokter Sari!
        if (jobLow.includes('dokter') || jobLow.includes('klinik')) {
            addBtn('💊 Berobat di Klinik (35 G)', 'pn-btn-green', async () => {
                const res = await TauriBridge.clinicService('treat_illness');
                if (res.success) SoundFX.playAction('gift');
                this.showMessage(res.message, 4200);
            });
            addBtn('🩺 Cek Kehamilan Pasangan', 'pn-btn-pink', async () => {
                const res = await TauriBridge.clinicService('check_pregnancy');
                if (res.success) SoundFX.playAction('gift');
                this.showMessage(res.message, 5200);
            });
            addBtn('👶 Proses Persalinan (Melahirkan!)', 'pn-btn-pink', () => {
                this.promptBabyDelivery();
            });
        }

        // Dedicated Shopkeepers ("Penjaga Koperasi") & Builders ("Pandai Besi" / "Kontraktor") open Market & Building Store!
        if (jobLow.includes('koperasi') || jobLow.includes('pedagang') || jobLow.includes('pandai besi') || jobLow.includes('kontraktor')) {
            const openNow = this.isShopOpenNow() || this.isFestivalDay();
            const shopTitle = jobLow.includes('pandai besi') || jobLow.includes('kontraktor')
                ? (openNow ? '🧱 Toko Bahan Bangunan & Pasar' : '🧱 Toko Bangunan (Tutup • 08:00-18:00)')
                : (openNow ? '🏪 Buka Pasar, Koperasi & Bisnis' : '🏪 Koperasi Desa (Tutup • 08:00-18:00)');
            addBtn(
                shopTitle,
                openNow ? 'pn-btn-green' : '',
                () => {
                    if (!openNow) {
                        this.showMessage('🏪 Pasar / Koperasi sedang TUTUP! Jam buka: 08:00 - 18:00 (24 jam saat Hari Festival!).', 3200);
                    } else {
                        handlers.onOpenShop();
                    }
                }
            );
        }

        // Hand-holding / Follow together!
        const isFamily = npc.relationship_status === 'Keluarga' || npc.relationship_status === 'Anak';
        const canFollow =
            isCreative ||
            npc.following_player ||
            hearts >= 2 ||
            npc.relationship_status === 'Pacar' ||
            npc.relationship_status === 'Pasangan' ||
            isFamily;
        if (canFollow) {
            addBtn(
                npc.following_player ? '👋 Lepas Gandengan [G]' : '🤝 Gandeng Tangan [G]',
                npc.following_player ? '' : 'pn-btn-green',
                handlers.onToggleFollow
            );
        }

        // Hug
        const canHug =
            isCreative ||
            hearts >= 5 ||
            npc.relationship_status === 'Pacar' ||
            npc.relationship_status === 'Pasangan' ||
            isFamily;
        if (canHug) {
            addBtn('🤗 Peluk [H]', '', handlers.onHug);
        }

        // Kiss (never for Family or Children!)
        if (!isFamily && npc.age_stage === 'adult' && (isCreative || npc.relationship_status === 'Pacar' || npc.relationship_status === 'Pasangan')) {
            addBtn('💋 Cium [K]', 'pn-btn-pink', handlers.onKiss);
        }

        // Dating / Marriage quick triggers (never for Family or Children!)
        if (!isFamily && npc.age_stage === 'adult' && !npc.spouse_id && npc.relationship_status !== 'Pacar' && (isCreative || hearts >= 5)) {
            addBtn(isCreative ? '💕 Pacaran Instan ✨' : '💕 Ajak Pacaran', 'pn-btn-pink', handlers.onDate);
        }
        if (!isFamily && npc.age_stage === 'adult' && !npc.spouse_id && (isCreative || (npc.relationship_status === 'Pacar' && hearts >= 8))) {
            addBtn(isCreative ? '💍 Nikah Instan ✨' : '💍 Lamar / Nikahi', 'pn-btn-pink', handlers.onMarry);
        }

        // Consensual Polygamy Discussion (only for existing Pacar/Pasangan who haven't consented yet!)
        if (isPartner && !npc.polygamy_consent) {
            addBtn('💬 Diskusikan Poligami', '', async () => {
                const res = await TauriBridge.discussPolygamy(npc.entity_id);
                if (res.success) SoundFX.playAction('gift');
                this.showMessage(res.message, 5200);
            });
        }

        // Married-Only Intimate Interactions (with realistic random conception chance!)
        if (npc.spouse_id === 'player' && npc.age_stage === 'adult') {
            addBtn('🔥 Bercinta / Seks (18+)', 'pn-btn-18', () => handlers.onIntimate('woohoo'));
            addBtn('💋 Ciuman Mesra 💕', 'pn-btn-pink', () => handlers.onIntimate('deep_kiss'));
            addBtn('🕯️ Kencan Malam Lilin 🍷', 'pn-btn-pink', () => handlers.onIntimate('romantic_dinner'));
        }

        addBtn('✕ Tutup', '', () => {});

        // Position cleanly near NPC while clamping inside viewport
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const left = Math.max(14, Math.min(vw - 245, screenX + 26));
        const top = Math.max(14, Math.min(vh - 320, screenY - 60));
        this.miniMenuEl.style.left = `${left}px`;
        this.miniMenuEl.style.top = `${top}px`;
        this.miniMenuEl.classList.add('open');
    }

    /** Opens the Medical Clinic Service Menu directly when interacting with the Clinic door! */
    openClinicMenu(clinicName: string, screenX: number, screenY: number) {
        this.closeModal();
        this.miniMenuOpen = true;
        this.miniMenuEl.innerHTML = '';

        const title = document.createElement('div');
        title.className = 'pn-mini-title';
        title.innerHTML = `<span>🏥 ${clinicName}</span><span style="font-size:11px;color:#86efac;">Dokter Sari</span>`;
        this.miniMenuEl.appendChild(title);

        const addBtn = (label: string, cls: string, onClick: () => void) => {
            const b = document.createElement('button');
            b.className = `pn-btn pn-mini-btn ${cls}`;
            b.textContent = label;
            b.addEventListener('click', () => {
                this.closeMiniNpcMenu();
                onClick();
            });
            this.miniMenuEl.appendChild(b);
        };

        addBtn('💊 Berobat / Beli Obat (35 G)', 'pn-btn-green', async () => {
            const res = await TauriBridge.clinicService('treat_illness');
            if (res.success) SoundFX.playAction('gift');
            this.showMessage(res.message, 4200);
        });
        addBtn('🩺 Cek Kehamilan Pasangan', 'pn-btn-pink', async () => {
            const res = await TauriBridge.clinicService('check_pregnancy');
            if (res.success) SoundFX.playAction('gift');
            this.showMessage(res.message, 5200);
        });
        addBtn('👶 Proses Persalinan (Melahirkan!)', 'pn-btn-pink', () => {
            this.promptBabyDelivery();
        });
        addBtn('✕ Tutup', '', () => {});

        const left = Math.max(14, Math.min(window.innerWidth - 260, screenX + 20));
        const top = Math.max(14, Math.min(window.innerHeight - 280, screenY - 40));
        this.miniMenuEl.style.left = `${left}px`;
        this.miniMenuEl.style.top = `${top}px`;
        this.miniMenuEl.classList.add('open');
    }

    /** Heartwarming Birth & Baby Naming Card when delivering a baby at the Clinic! */
    private promptBabyDelivery() {
        this.closeModal();
        this.celebrationEl.innerHTML = `
            <div class="pn-panel pn-celebration-card" style="background:linear-gradient(180deg,#4c1d45 0%,#2b1028 100%);border-color:#f9a8d4 !important;">
                <div style="font-size:44px;margin-bottom:6px;">🏥👶✨💕</div>
                <div style="font-size:21px;font-weight:700;color:#fde68a;margin-bottom:8px;">
                    Persalinan di Klinik Dokter Sari
                </div>
                <div style="font-size:13px;color:#fce7f3;margin-bottom:12px;">
                    Beri nama untuk buah hati kalian (kosongkan jika ingin nama acak):
                </div>
                <input id="pn-baby-name-input" type="text" maxlength="22" placeholder="Contoh: Kirana, Arya, Bintang..." style="width:100%;padding:8px 10px;border-radius:6px;border:2px solid #f472b6;background:#1c0c1a;color:#fff6e5;font-family:'Pixelify Sans',monospace;font-size:14px;margin-bottom:14px;" />
                <div style="display:flex;gap:8px;justify-content:center;">
                    <button id="pn-baby-cancel" class="pn-btn" style="padding:8px 16px;">Batal</button>
                    <button id="pn-baby-go" class="pn-btn pn-btn-pink" style="padding:8px 20px;">👶 Sambut Kelahiran!</button>
                </div>
            </div>
        `;
        this.celebrationEl.classList.add('open');
        const input = this.celebrationEl.querySelector('#pn-baby-name-input') as HTMLInputElement | null;
        input?.focus();
        this.celebrationEl.querySelector('#pn-baby-cancel')?.addEventListener('click', () => {
            this.celebrationEl.classList.remove('open');
        });
        this.celebrationEl.querySelector('#pn-baby-go')?.addEventListener('click', async () => {
            const chosen = input?.value?.trim() || undefined;
            const res = await TauriBridge.clinicService('deliver_baby', chosen);
            if (!res.success) {
                this.celebrationEl.classList.remove('open');
                this.showMessage(res.message, 4600);
                return;
            }
            SoundFX.playAction('complete');
            this.celebrationEl.innerHTML = `
                <div class="pn-panel pn-celebration-card" style="background:linear-gradient(180deg,#5c3a21 0%,#3a2212 100%);border-color:#fde047 !important;">
                    <div style="font-size:48px;margin-bottom:6px;">👨‍👩‍👶🎉✨</div>
                    <div style="font-size:22px;font-weight:700;color:#fde047;margin-bottom:8px;">
                        Selamat Datang, ${res.npc_name || 'Buah Hati'}!
                    </div>
                    <div style="font-size:14px;color:#fff6e5;line-height:1.45;margin-bottom:14px;">
                        Bayi kalian lahir dengan sehat dan selamat! <b>Boks Bayi</b> sudah otomatis disiapkan di dalam rumahmu — pulanglah untuk menggendongnya! ♥
                    </div>
                    <button id="pn-baby-ok" class="pn-btn pn-btn-green" style="font-size:15px;padding:8px 22px;">♥ Bahagia Sekali!</button>
                </div>
            `;
            this.celebrationEl.querySelector('#pn-baby-ok')?.addEventListener('click', () => {
                this.celebrationEl.classList.remove('open');
            });
        });
    }

    closeMiniNpcMenu() {
        this.miniMenuOpen = false;
        this.miniMenuEl.classList.remove('open');
    }

    openShopMenu() {
        this.closeMiniNpcMenu();
        this.koperasiMode = true;
        this.menuOpen = true;
        this.tabBagBtn.style.display = 'none';
        this.tabSocialBtn.style.display = 'none';
        this.tabQuestBtn.style.display = 'none';
        this.tabCreativeBtn.style.display = 'none';
        this.tabShopBtn.style.display = 'inline-block';
        this.modalEl.classList.add('open');
        this.switchTab('shop');
    }

    toggleFullMap() {
        if (this.fullMapOpen) {
            this.closeFullMap();
        } else {
            this.closeModal();
            this.fullMapOpen = true;
            this.fullMapModal.classList.add('open');
            this.centerFullMapOnPlayer();
            this.renderFullMap();
        }
    }

    closeFullMap() {
        this.fullMapOpen = false;
        this.isDraggingMap = false;
        this.fullMapModal.classList.remove('open');
    }

    /** Smooth Google-Maps-style zoom keeping `(pivotX, pivotY)` locked on the exact same world tile! */
    private zoomMapAt(factor: number, pivotX: number, pivotY: number) {
        const oldTilePx = 6 * this.mapZoom;
        const worldX = (pivotX - this.mapPanX) / oldTilePx;
        const worldY = (pivotY - this.mapPanY) / oldTilePx;

        this.mapZoom = Math.max(0.25, Math.min(10, this.mapZoom * factor));
        const newTilePx = 6 * this.mapZoom;
        this.mapPanX = pivotX - worldX * newTilePx;
        this.mapPanY = pivotY - worldY * newTilePx;
        if (this.fullMapZoomEl) {
            this.fullMapZoomEl.textContent = `${this.mapZoom.toFixed(1)}x`;
        }
        this.renderFullMap();
    }

    private centerFullMapOnPlayer() {
        const rect = this.fullMapCanvas.parentElement?.getBoundingClientRect();
        const cw = rect?.width || 800;
        const ch = rect?.height || 600;
        this.fullMapCanvas.width = Math.max(200, Math.floor(cw));
        this.fullMapCanvas.height = Math.max(200, Math.floor(ch));
        const tilePx = 6 * this.mapZoom;
        this.mapPanX = this.fullMapCanvas.width / 2 - this.lastPlayerX * tilePx;
        this.mapPanY = this.fullMapCanvas.height / 2 - this.lastPlayerY * tilePx;
        if (this.fullMapZoomEl) {
            this.fullMapZoomEl.textContent = `${this.mapZoom.toFixed(1)}x`;
        }
    }

    private readonly MINIMAP_TILE_COLORS: Record<number, string> = {
        0: '#6cac44', // Grass
        1: '#3e94cc', // Water
        2: '#e8ca8a', // Sand
        3: '#7a7672', // Mountain
        4: '#a47244', // Dirt
        5: '#2a70a8', // DeepWater
        6: '#c4a272', // Road
        7: '#b6804e', // Floor
        8: '#a8483a', // Wall
        9: '#3a3e46',  // City Asphalt
        10: '#cbd5e1', // City Sidewalk
        11: '#7cd95b', // Sakura Meadow
        12: '#2e7d46', // Bamboo Highlands
        13: '#c4a64b', // Golden Savanna
        14: '#c45b35', // Red Canyon Clay
        15: '#4d4a32', // Emerald Swamp Mud
        16: '#a8421d', // Red Canyon Mesa Cliff
    };

    /** Registers a streamed 16x16 chunk into the sparse infinite minimap cache! */
    registerMinimapChunk(chunk: StreamedChunk) {
        this.minimapChunkTiles.set(`${chunk.cx},${chunk.cy}`, chunk.tiles.slice());
        this.lastMinimapDrawTime = 0;
    }

    /** Clears minimap exploration state when starting a fresh world. */
    resetMinimap() {
        this.minimapChunkTiles.clear();
        this.exploredChunks.clear();
        this.exploredCount = 0;
        this.lastMinimapDrawTime = 0;
    }

    private isTileExplored(wx: number, wy: number): boolean {
        const cx = Math.floor(wx / 16);
        const cy = Math.floor(wy / 16);
        const exp = this.exploredChunks.get(`${cx},${cy}`);
        if (!exp) return false;
        const lx = ((wx % 16) + 16) % 16;
        const ly = ((wy % 16) + 16) % 16;
        return exp[ly * 16 + lx] === 1;
    }

    private getMinimapTile(wx: number, wy: number): number | undefined {
        const cx = Math.floor(wx / 16);
        const cy = Math.floor(wy / 16);
        const tiles = this.minimapChunkTiles.get(`${cx},${cy}`);
        if (!tiles) return undefined;
        const lx = ((wx % 16) + 16) % 16;
        const ly = ((wy % 16) + 16) % 16;
        return tiles[ly * 16 + lx];
    }

    /** Reveals circular Fog of War around player (radius = 9 tiles, works at any negative/positive infinite coord!). */
    private revealFogAround(px: number, py: number, radius: number = 9) {
        const r2 = radius * radius;
        for (let y = py - radius; y <= py + radius; y++) {
            for (let x = px - radius; x <= px + radius; x++) {
                const dx = x - px;
                const dy = y - py;
                if (dx * dx + dy * dy <= r2) {
                    const cx = Math.floor(x / 16);
                    const cy = Math.floor(y / 16);
                    const key = `${cx},${cy}`;
                    let exp = this.exploredChunks.get(key);
                    if (!exp) {
                        exp = new Uint8Array(256);
                        this.exploredChunks.set(key, exp);
                    }
                    const lx = ((x % 16) + 16) % 16;
                    const ly = ((y % 16) + 16) % 16;
                    const idx = ly * 16 + lx;
                    if (exp[idx] === 0) {
                        exp[idx] = 1;
                        this.exploredCount++;
                    }
                }
            }
        }
    }

    /** O(1) surgical single-tile update on minimap cache (e.g. Hoe tilling Grass -> Dirt). */
    updateSingleMinimapTile(wx: number, wy: number, tileType: number) {
        const cx = Math.floor(wx / 16);
        const cy = Math.floor(wy / 16);
        const tiles = this.minimapChunkTiles.get(`${cx},${cy}`);
        if (!tiles) return;
        const lx = ((wx % 16) + 16) % 16;
        const ly = ((wy % 16) + 16) % 16;
        tiles[ly * 16 + lx] = tileType;
        this.lastMinimapDrawTime = 0;
    }

    /** Renders the top-right LOCAL radar around the player (26x26 tiles) with Fog of War (throttled for 60fps!). */
    updateMinimap(px: number, py: number, allNpcs: NpcState[]) {
        const now = performance.now();
        const moved = px !== this.lastPlayerX || py !== this.lastPlayerY;
        if (!moved && now - this.lastMinimapDrawTime < 220) {
            this.lastAllNpcs = allNpcs;
            return;
        }
        this.lastMinimapDrawTime = now;
        this.lastPlayerX = px;
        this.lastPlayerY = py;
        this.lastAllNpcs = allNpcs;

        this.revealFogAround(px, py, 9);

        const ctx = this.minimapCtx;
        const cw = this.minimapCanvas.width;
        const ch = this.minimapCanvas.height;
        const viewTiles = 26;
        const half = viewTiles / 2;
        const tilePx = cw / viewTiles;

        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, cw, ch);

        const startX = Math.floor(px - half);
        const startY = Math.floor(py - half);

        for (let ty = startY; ty <= startY + viewTiles; ty++) {
            for (let tx = startX; tx <= startX + viewTiles; tx++) {
                if (!this.isTileExplored(tx, ty)) continue;
                const tid = this.getMinimapTile(tx, ty);
                if (tid === undefined) continue;
                const sx = (tx - (px - half)) * tilePx;
                const sy = (ty - (py - half)) * tilePx;
                ctx.fillStyle = this.MINIMAP_TILE_COLORS[tid] || '#6cac44';
                ctx.fillRect(sx, sy, Math.ceil(tilePx), Math.ceil(tilePx));
            }
        }

        // Draw nearby NPCs/animals/slimes inside explored radar
        for (const n of allNpcs) {
            if (!this.isTileExplored(n.x, n.y)) continue;
            const sx = (n.x - (px - half)) * tilePx;
            const sy = (n.y - (py - half)) * tilePx;
            if (sx < -4 || sy < -4 || sx > cw + 4 || sy > ch + 4) continue;

            if (n.definition_id.includes('slime')) ctx.fillStyle = '#ef4444';
            else if (n.is_animal) ctx.fillStyle = '#fef08a';
            else if (n.relationship_status === 'Pasangan' || n.relationship_status === 'Pacar') ctx.fillStyle = '#f472b6';
            else ctx.fillStyle = '#4ade80';

            ctx.fillRect(sx, sy, Math.max(4, tilePx), Math.max(4, tilePx));
        }

        // Player bright centered marker
        const pcx = cw / 2;
        const pcy = ch / 2;
        ctx.fillStyle = '#000000';
        ctx.fillRect(pcx - 4, pcy - 4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pcx - 2.5, pcy - 2.5, 5, 5);

        if (this.fullMapOpen) {
            this.renderFullMap();
        }
    }

    /** Renders the Full-Screen Zoomable & Pannable Infinite World Map with Fog of War! */
    private renderFullMap() {
        if (!this.fullMapOpen) return;
        const rect = this.fullMapCanvas.parentElement?.getBoundingClientRect();
        if (rect && (this.fullMapCanvas.width !== Math.floor(rect.width) || this.fullMapCanvas.height !== Math.floor(rect.height))) {
            this.fullMapCanvas.width = Math.max(200, Math.floor(rect.width));
            this.fullMapCanvas.height = Math.max(200, Math.floor(rect.height));
        }

        const ctx = this.fullMapCtx;
        const cw = this.fullMapCanvas.width;
        const ch = this.fullMapCanvas.height;
        const tilePx = 6 * this.mapZoom;

        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, cw, ch);

        const minTx = Math.floor(-this.mapPanX / tilePx) - 1;
        const maxTx = Math.ceil((cw - this.mapPanX) / tilePx) + 1;
        const minTy = Math.floor(-this.mapPanY / tilePx) - 1;
        const maxTy = Math.ceil((ch - this.mapPanY) / tilePx) + 1;

        // Iterate ONLY over explored chunks that intersect the current map viewport (super fast!)
        const minCX = Math.floor(minTx / 16);
        const maxCX = Math.floor(maxTx / 16);
        const minCY = Math.floor(minTy / 16);
        const maxCY = Math.floor(maxTy / 16);

        for (const [key, exp] of this.exploredChunks.entries()) {
            const [cxStr, cyStr] = key.split(',');
            const cx = parseInt(cxStr, 10);
            const cy = parseInt(cyStr, 10);
            if (cx < minCX || cx > maxCX || cy < minCY || cy > maxCY) continue;

            const tiles = this.minimapChunkTiles.get(key);
            if (!tiles) continue;
            const startX = cx * 16;
            const startY = cy * 16;

            for (let ly = 0; ly < 16; ly++) {
                const ty = startY + ly;
                if (ty < minTy || ty > maxTy) continue;
                const sy = this.mapPanY + ty * tilePx;
                for (let lx = 0; lx < 16; lx++) {
                    const idx = ly * 16 + lx;
                    if (exp[idx] === 0) continue;
                    const tx = startX + lx;
                    if (tx < minTx || tx > maxTx) continue;
                    const sx = this.mapPanX + tx * tilePx;
                    ctx.fillStyle = this.MINIMAP_TILE_COLORS[tiles[idx]] || '#6cac44';
                    ctx.fillRect(sx, sy, Math.ceil(tilePx), Math.ceil(tilePx));
                }
            }
        }

        // Draw explored NPCs, animals, and slimes
        for (const n of this.lastAllNpcs) {
            if (!this.isTileExplored(n.x, n.y)) continue;
            const sx = this.mapPanX + n.x * tilePx;
            const sy = this.mapPanY + n.y * tilePx;
            if (sx < -10 || sy < -10 || sx > cw + 10 || sy > ch + 10) continue;

            if (n.definition_id.includes('slime')) ctx.fillStyle = '#ef4444';
            else if (n.is_animal) ctx.fillStyle = '#fef08a';
            else if (n.relationship_status === 'Pasangan' || n.relationship_status === 'Pacar') ctx.fillStyle = '#f472b6';
            else ctx.fillStyle = '#4ade80';

            const dot = Math.max(5, tilePx * 0.9);
            ctx.fillRect(sx, sy, dot, dot);
        }

        // Draw Player marker
        const psx = this.mapPanX + this.lastPlayerX * tilePx;
        const psy = this.mapPanY + this.lastPlayerY * tilePx;
        const pDot = Math.max(8, tilePx * 1.15);
        ctx.fillStyle = '#000000';
        ctx.fillRect(psx - 2, psy - 2, pDot + 4, pDot + 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(psx, psy, pDot, pDot);

        this.fullMapPctEl.textContent = `∞ Dunia Tak Terbatas • ${this.exploredCount.toLocaleString()} petak terbuka`;
    }

    updateGoldAndWeather(gold: number, weather: string) {
        this.playerGold = gold;
        this.goldEl.textContent = `🪙 ${gold} G`;
        const wMap: Record<string, string> = {
            sunny: '☀️ Cerah',
            rain: '🌧️ Hujan',
            storm: '⛈️ Badai',
            breeze: '🌸 Sakura',
        };
        this.weatherEl.textContent = wMap[weather] || '☀️ Cerah';
    }

    isModalOpen(): boolean {
        return this.menuOpen || this.fullMapOpen || this.miniMenuOpen || this.celebrationEl.classList.contains('open');
    }

    /** True only for full-screen modals (Bag/Map/Celebration), NOT the lightweight Mini Hover Menu. */
    isBlockingModalOpen(): boolean {
        return this.menuOpen || this.fullMapOpen || this.celebrationEl.classList.contains('open');
    }

    isMiniMenuOpen(): boolean {
        return this.miniMenuOpen;
    }

    closeModal() {
        this.menuOpen = false;
        this.koperasiMode = false;
        this.fullMapOpen = false;
        this.miniMenuOpen = false;
        this.isDraggingMap = false;
        this.clearHeldItem(false);
        this.tabBagBtn.style.display = 'inline-block';
        this.tabSocialBtn.style.display = 'inline-block';
        this.tabQuestBtn.style.display = 'inline-block';
        this.tabCreativeBtn.style.display = this.gameMode === 'creative' ? 'inline-block' : 'none';
        this.tabShopBtn.style.display = 'none';
        if (this.activeTab === 'shop') {
            this.activeTab = 'bag';
        }
        this.modalEl.classList.remove('open');
        this.fullMapModal.classList.remove('open');
        this.miniMenuEl.classList.remove('open');
        this.celebrationEl.classList.remove('open');
        this.renderHotbar();
    }

    setVisible(visible: boolean) {
        this.root.style.display = visible ? 'block' : 'none';
    }

    getSelectedSlot(): number {
        return this.selectedSlot;
    }

    getEquippedItem(): InventorySlot | null {
        return this.inventory[this.selectedSlot] || null;
    }

    toggleMenu() {
        if (this.menuOpen) {
            this.closeModal();
        } else {
            this.koperasiMode = false;
            this.menuOpen = true;
            this.swapFromSlot = null;
            this.tabBagBtn.style.display = 'inline-block';
            this.tabSocialBtn.style.display = 'inline-block';
            this.tabQuestBtn.style.display = 'inline-block';
            this.tabCreativeBtn.style.display = this.gameMode === 'creative' ? 'inline-block' : 'none';
            this.tabShopBtn.style.display = 'none';
            this.modalEl.classList.add('open');
            this.renderHotbar();
            if (this.activeTab === 'shop') {
                this.switchTab('bag');
            } else {
                this.switchTab(this.activeTab);
            }
        }
    }

    switchTab(tab: 'bag' | 'social' | 'quest' | 'shop' | 'creative') {
        if (tab !== 'bag') {
            this.clearHeldItem(false);
        }
        this.activeTab = tab;
        this.tabBagBtn.classList.toggle('active', tab === 'bag');
        this.tabSocialBtn.classList.toggle('active', tab === 'social');
        this.tabQuestBtn.classList.toggle('active', tab === 'quest');
        this.tabShopBtn.classList.toggle('active', tab === 'shop');
        this.tabCreativeBtn.classList.toggle('active', tab === 'creative');
        this.splitContainer.style.display = tab === 'bag' ? 'grid' : 'none';
        this.modalSocialBody.style.display = tab === 'social' ? 'flex' : 'none';
        this.modalQuestBody.style.display = tab === 'quest' ? 'flex' : 'none';
        this.modalShopBody.style.display = tab === 'shop' ? 'flex' : 'none';
        this.modalCreativeBody.style.display = tab === 'creative' ? 'flex' : 'none';
        if (tab === 'social') {
            this.renderSocialBody();
        } else if (tab === 'quest') {
            this.renderQuestBody();
        } else if (tab === 'shop') {
            this.renderShopBody();
        } else if (tab === 'creative') {
            this.renderCreativeBody();
        } else {
            this.renderModalBody();
        }
    }

    private renderCreativeBody() {
        this.modalCreativeBody.innerHTML = '';
        const header = document.createElement('div');
        header.className = 'pn-inv-section-title';
        header.innerHTML = '✨ <b>Katalog Creative (Ala Minecraft)</b> — Klik item apa saja untuk langsung mengambilnya gratis ke tasmu!';
        this.modalCreativeBody.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'pn-creative-grid';
        for (const item of this.allItems) {
            const card = document.createElement('div');
            card.className = 'pn-recipe-row';
            const iconUrl = ITEM_ICONS[item.item_id];
            card.innerHTML = `
                <div style="display:flex;align-items:center;gap:8px;flex:1;">
                    ${iconUrl ? `<img src="${iconUrl}" style="width:26px;height:26px;image-rendering:pixelated;" />` : ''}
                    <div>
                        <div style="font-weight:700;font-size:13px;color:#ffe6a8;">${item.name}</div>
                        <div style="font-size:10px;color:#d8be98;">${item.category}</div>
                    </div>
                </div>
            `;
            const btns = document.createElement('div');
            btns.style.cssText = 'display:flex;gap:4px;';

            const b1 = document.createElement('button');
            b1.className = 'pn-btn pn-btn-green';
            b1.style.padding = '3px 7px';
            b1.textContent = '+1';
            b1.addEventListener('click', async () => {
                const res = await TauriBridge.creativeGiveItem(item.item_id, 1);
                if (res.success) SoundFX.playAction('shop');
                this.showMessage(res.message, 2000);
            });
            btns.appendChild(b1);

            if (item.max_stack > 1) {
                const b16 = document.createElement('button');
                b16.className = 'pn-btn';
                b16.style.padding = '3px 7px';
                b16.textContent = '+16';
                b16.addEventListener('click', async () => {
                    const res = await TauriBridge.creativeGiveItem(item.item_id, 16);
                    if (res.success) SoundFX.playAction('shop');
                    this.showMessage(res.message, 2000);
                });
                btns.appendChild(b16);
            }

            card.appendChild(btns);
            grid.appendChild(card);
        }
        this.modalCreativeBody.appendChild(grid);
    }

    private async renderShopBody() {
        this.modalShopBody.innerHTML = '';

        const portfolio = await TauriBridge.getBusinessPortfolio().catch(() => null);
        const isFest = portfolio?.market.is_festival || this.isFestivalDay();
        const openNow = this.isShopOpenNow() || isFest;
        const statusBadge = isFest
            ? `<span style="color:#fde047;font-weight:700;">🏮 PASAR MALAM FESTIVAL (24 JAM • DISKON 25%!)</span>`
            : openNow
                ? `<span style="color:#86efac;font-weight:700;">🟢 BUKA (08:00 – 18:00)</span>`
                : `<span style="color:#fca5a5;font-weight:700;">🔴 TUTUP (Buka 08:00 – 18:00)</span>`;

        const header = document.createElement('div');
        header.className = 'pn-inv-section-title';
        header.innerHTML = `🏪 <b>Pasar, Koperasi &amp; Bisnis</b> ${statusBadge} • 🪙 Koin: <b style="color:#ffd859;">${this.playerGold} G</b>`;
        this.modalShopBody.appendChild(header);

        // Live Daily Market Trend Banner!
        if (portfolio) {
            const trendBox = document.createElement('div');
            trendBox.style.cssText = isFest
                ? 'background:rgba(146,64,14,0.65);border:2px solid #facc15;border-radius:6px;padding:8px 10px;margin-bottom:8px;font-size:12px;color:#fef08a;'
                : 'background:rgba(20,83,45,0.55);border:1px solid #4ade80;border-radius:6px;padding:8px 10px;margin-bottom:8px;font-size:12px;color:#dcfce7;';
            trendBox.innerHTML = `<b>${portfolio.market.title}</b><br/>${portfolio.market.description}`;
            this.modalShopBody.appendChild(trendBox);

            // Business & Rental Passive Income Section (Path to Tycoon!)
            const bizTitle = document.createElement('div');
            bizTitle.className = 'pn-col-title';
            bizTitle.innerHTML = `💼 Bisnis &amp; Sewa Properti — <span style="color:#86efac;">Pendapatan Pasif: +${portfolio.total_daily_income} G / hari</span>`;
            this.modalShopBody.appendChild(bizTitle);

            const rentInfo = document.createElement('div');
            rentInfo.className = 'pn-npc-sub';
            rentInfo.style.marginBottom = '6px';
            rentInfo.innerHTML = `🏠 <b>Kontrakan Rumah Cetak Biru [B]:</b> ${portfolio.rented_houses} rumah layak huni → <b style="color:#ffd859;">+${portfolio.daily_rental_income} G / hari</b> (+150 G/rumah)!`;
            this.modalShopBody.appendChild(rentInfo);

            for (const b of portfolio.businesses) {
                const owned = portfolio.owned_ids.includes(b.business_id);
                const row = document.createElement('div');
                row.className = 'pn-recipe-row';
                row.innerHTML = `
                    <div class="pn-recipe-icon" style="font-size:20px;">${b.icon}</div>
                    <div class="pn-recipe-info">
                        <div class="pn-recipe-title">${b.name} — <span style="color:#86efac;">+${b.daily_income} G/hari</span></div>
                        <div class="pn-recipe-desc">${b.description}</div>
                    </div>
                `;
                const btn = document.createElement('button');
                btn.className = owned ? 'pn-btn' : 'pn-btn pn-btn-green';
                btn.textContent = owned ? '✅ Dimiliki' : `Buka (${b.cost} G)`;
                btn.disabled = owned || (!this.isCreativeMode() && this.playerGold < b.cost);
                btn.addEventListener('click', async () => {
                    const res = await TauriBridge.investBusiness(b.business_id);
                    if (res.success) SoundFX.playAction('complete');
                    this.showMessage(res.message, 4200);
                    this.renderShopBody();
                });
                row.appendChild(btn);
                this.modalShopBody.appendChild(row);
            }
        }

        // Buy section (Koperasi Benih + Toko Bahan Bangunan!)
        const buyTitle = document.createElement('div');
        buyTitle.className = 'pn-col-title';
        buyTitle.style.marginTop = '10px';
        buyTitle.textContent = isFest ? '🛒 Koperasi Benih & Toko Bangunan (🏮 DISKON 25%!)' : '🛒 Koperasi Benih & Toko Bahan Bangunan';
        this.modalShopBody.appendChild(buyTitle);

        const disc = portfolio?.market.buy_discount_pct || 0;
        for (const o of this.shopOffers) {
            const effPrice = disc > 0 ? Math.max(1, Math.floor((o.buy_price * (100 - disc)) / 100)) : o.buy_price;
            const row = document.createElement('div');
            row.className = 'pn-recipe-row';
            const iconUrl = ITEM_ICONS[o.item_id];
            row.innerHTML = `
                <div class="pn-recipe-icon">${iconUrl ? `<img src="${iconUrl}" />` : '📦'}</div>
                <div class="pn-recipe-info">
                    <div class="pn-recipe-title">${o.name} — <span style="color:#ffd859;">${effPrice} G</span>${disc > 0 ? ` <small style="color:#86efac;text-decoration:line-through;">${o.buy_price} G</small>` : ''}</div>
                    <div class="pn-recipe-desc">${o.description}</div>
                </div>
            `;
            const btn = document.createElement('button');
            btn.className = 'pn-btn pn-btn-green';
            btn.textContent = 'Beli';
            btn.disabled = this.playerGold < effPrice;
            btn.addEventListener('click', async () => {
                const res = await TauriBridge.buyShopItem(o.item_id);
                if (res.success) SoundFX.playAction('shop');
                this.showMessage(res.message, 2600);
            });
            row.appendChild(btn);
            this.modalShopBody.appendChild(row);
        }

        // Sell section (all non-tool items currently in inventory — ONLY at Koperasi Desa!)
        const sellTitle = document.createElement('div');
        sellTitle.className = 'pn-col-title';
        sellTitle.style.marginTop = '10px';
        sellTitle.textContent = '💰 Jual Hasil Panen, Produk Ternak, Ikan & Tambang ke Koperasi';
        this.modalShopBody.appendChild(sellTitle);

        const sellPrices = portfolio?.sell_prices || {};
        const basePrices = portfolio?.base_sell_prices || {};
        const bonusPct = portfolio?.market.sell_bonus_pct || 0;

        const sellable = new Map<string, { name: string; qty: number }>();
        for (const s of this.inventory) {
            if (s && s.category !== 'tool') {
                const unitPrice = sellPrices[s.item_id] ?? 0;
                if (unitPrice <= 0 && Object.keys(sellPrices).length > 0) continue;
                const prev = sellable.get(s.item_id);
                sellable.set(s.item_id, { name: s.name, qty: (prev?.qty || 0) + s.quantity });
            }
        }

        if (sellable.size === 0) {
            const empty = document.createElement('div');
            empty.className = 'pn-npc-sub';
            empty.textContent = 'Belum ada hasil panen / ternak di tasmu. Tanam benih, panen susu/telur/wol, atau memancing lalu bawa ke Koperasi!';
            this.modalShopBody.appendChild(empty);
            return;
        }

        for (const [itemId, info] of sellable.entries()) {
            const unitPrice = sellPrices[itemId] || 0;
            const basePrice = basePrices[itemId] || unitPrice;
            const isBoosted = unitPrice > basePrice;
            const totalPrice = unitPrice * info.qty;
            const priceLine = unitPrice > 0
                ? `<div class="pn-recipe-desc"><span style="color:#ffd859;font-weight:700;">${unitPrice} G / unit</span> (Total: <b>${totalPrice} G</b>)${isBoosted ? ` <span style="color:#86efac;font-weight:700;">📈 +${bonusPct}% Tren Pasar!</span>` : ''}</div>`
                : '';

            const row = document.createElement('div');
            row.className = 'pn-recipe-row';
            const iconUrl = ITEM_ICONS[itemId];
            row.innerHTML = `
                <div class="pn-recipe-icon">${iconUrl ? `<img src="${iconUrl}" />` : '📦'}</div>
                <div class="pn-recipe-info">
                    <div class="pn-recipe-title">${info.name} (x${info.qty})</div>
                    ${priceLine}
                </div>
            `;
            const btn1 = document.createElement('button');
            btn1.className = 'pn-btn';
            btn1.textContent = unitPrice > 0 ? `Jual 1 (+${unitPrice}G)` : 'Jual 1';
            btn1.disabled = !openNow && !this.isCreativeMode();
            btn1.addEventListener('click', async () => {
                const res = await TauriBridge.sellInventoryItem(itemId, 1);
                if (res.success) SoundFX.playAction('shop');
                this.showMessage(res.message, 2600);
            });
            const btnAll = document.createElement('button');
            btnAll.className = 'pn-btn pn-btn-green';
            btnAll.textContent = unitPrice > 0 ? `Jual Semua (+${totalPrice}G)` : 'Jual Semua';
            btnAll.disabled = !openNow && !this.isCreativeMode();
            btnAll.addEventListener('click', async () => {
                const res = await TauriBridge.sellInventoryItem(itemId, info.qty);
                if (res.success) SoundFX.playAction('shop');
                this.showMessage(res.message, 2600);
            });
            row.appendChild(btn1);
            row.appendChild(btnAll);
            this.modalShopBody.appendChild(row);
        }
    }

    private renderQuestBody() {
        this.modalQuestBody.innerHTML = '';
        const tip = document.createElement('div');
        tip.className = 'pn-inv-section-title';
        tip.textContent = '📜 Misi Desa & Add-On: Kumpulkan item yang diminta lalu klik "Klaim Hadiah"! Mod bisa menambahkan misi baru di quests.json.';
        this.modalQuestBody.appendChild(tip);

        for (const q of this.quests) {
            const have = this.countItem(q.target_item);
            const ready = have >= q.target_qty;

            const card = document.createElement('div');
            card.className = 'pn-npc-card';

            const main = document.createElement('div');
            main.className = 'pn-npc-main';
            main.innerHTML = `
                <div class="pn-npc-name">${q.title} <span class="pn-npc-badge">${q.source_mod}</span></div>
                <div class="pn-npc-sub">${q.description}</div>
                <div class="pn-npc-sub">Target: <span class="${ready ? 'pn-ing-ok' : 'pn-ing-miss'}">${q.target_item_name} (${have}/${q.target_qty})</span> • Hadiah: <b>${q.reward_qty}x ${q.reward_item_name}</b></div>
            `;
            card.appendChild(main);

            const btn = document.createElement('button');
            btn.className = 'pn-btn pn-btn-green';
            btn.textContent = 'Klaim Hadiah';
            btn.disabled = !ready;
            btn.addEventListener('click', async () => {
                const res = await TauriBridge.claimQuest(q.quest_id);
                this.showMessage(res.message, 3400);
            });
            card.appendChild(btn);
            this.modalQuestBody.appendChild(card);
        }
    }

    updateNpcs(npcs: NpcState[]) {
        const villagers = npcs.filter((n) => !n.is_animal);
        const fp = JSON.stringify(
            villagers.map((n) => [
                n.entity_id,
                n.relationship_points,
                n.relationship_status,
                n.spouse_name,
                n.children_count,
                n.age_stage,
                n.job,
                n.current_activity,
                n.following_player,
                Math.round(n.intimacy ?? 60),
                Math.round(n.passion ?? 55),
                Math.round(n.commitment ?? 60),
                n.mood_state,
                n.partner_desire_text,
                n.crisis_days,
                Math.round(n.jealousy_level ?? 0),
                n.polygamy_consent,
            ])
        );
        if (fp === this.lastNpcFingerprint) return;
        this.lastNpcFingerprint = fp;
        this.npcs = villagers;

        if (this.menuOpen && this.activeTab === 'social') {
            this.renderSocialBody();
        }
    }

    private formatMoodEmoji(mood: string): string {
        switch (mood) {
            case 'Bahagia': return '🥰 Bahagia';
            case 'Mesra': return '🔥 Mesra';
            case 'Kesepian': return '🥺 Kesepian';
            case 'Merajuk': return '😤 Merajuk';
            case 'Cemburu': return '💢 Cemburu';
            default: return '✨ Nyaman';
        }
    }

    /** Computes Sternberg Love Type + Gender & Attachment-Aware Educational Relationship Insight! */
    private buildPsychologyInsight(n: NpcState): { loveType: string; coreProfile: string; suggestion: string } {
        const i = Math.round(n.intimacy ?? 60);
        const p = Math.round(n.passion ?? 55);
        const c = Math.round(n.commitment ?? 60);
        const ll = n.love_language || 'Sentuhan Fisik';
        const gender = n.gender || 'Perempuan';
        const attach = n.attachment_style || 'Aman';

        let loveType = '🌱 Cinta Bertumbuh';
        if (i >= 75 && p >= 75 && c >= 75) loveType = '👑 Cinta Sempurna (Consummate Love)';
        else if (i >= 70 && p >= 70) loveType = '🌹 Cinta Romantis (Romantic Love)';
        else if (i >= 70 && c >= 70) loveType = '🏡 Cinta Persahabatan (Companionate Love)';
        else if (p >= 70 && c < 50) loveType = '🔥 Cinta Bergelora (Infatuation)';
        else if (i < 40 || c < 40) loveType = '🌧️ Butuh Perhatian';

        // Accurate real-world psychology core profile combining Gender + Attachment Style (Bowlby/Gottman)
        const genderNote =
            gender === 'Perempuan'
                ? 'Butuh validasi emosi, rasa aman, & didengarkan penuh empati (+15% Keintiman saat Ngobrol & Peluk).'
                : 'Butuh apresiasi, rasa dipercaya, & kebersamaan aksi (+15% Komitmen saat Gandeng Tangan & Penuhi Keinginan).';
        const attachNote =
            attach === 'Cemas'
                ? 'Tipe Cemas (Anxious): sensitif jika diabaikan, sangat luluh oleh kepastian kata & pelukan (+25% respons).'
                : attach === 'Menghindar'
                    ? 'Tipe Menghindar (Avoidant): butuh kepercayaan tenang tanpa tekanan, paling hangat lewat waktu berkualitas (+25%).'
                    : 'Tipe Aman (Secure): stabil, mudah terbuka, & cepat pulih lewat komunikasi sehat.';
        const coreProfile = `${attachNote} ${genderNote}`;

        let suggestion = '';
        if (n.mood_state === 'Merajuk' || i < 35) {
            suggestion =
                gender === 'Perempuan'
                    ? `⚠️ <b>Repair Attempt (Gottman):</b> ${n.name} sedang terluka emosional (${i}%). Jangan langsung ajak 18+! Validasi perasaannya dulu lewat <b>Ngobrol + Peluk [H]</b> atau <b>Kencan Malam</b> agar rasa amannya pulih.`
                    : `⚠️ <b>Repair Attempt (Gottman):</b> ${n.name} merasa kurang dihargai (${i}%). Hindari memaksa 18+ dulu — tunjukkan apresiasi lewat <b>Ngobrol + Hadiah Favorit</b> atau <b>Kencan Malam</b> untuk memulihkan kepercayaannya.`;
        } else if (n.mood_state === 'Kesepian' || i < 55) {
            suggestion =
                attach === 'Cemas'
                    ? `💗 <b>Kebutuhan Kelekatan Cemas:</b> ${n.name} takut kamu menjauh! Beri kepastian segera lewat <b>Ngobrol + Peluk [H]</b> — efeknya +25% lebih kuat!`
                    : `🥺 <b>${n.name} butuh koneksi emosional.</b> Ajak <b>Gandeng Tangan [G]</b> jalan bersama atau <b>Peluk [H]</b> agar Keintiman naik cepat.`;
        } else if (p < 55) {
            suggestion = `✨ <b>Gairah mulai turun (${p}%).</b> Berikan <b>Ciuman [K]</b> atau <b>Bercinta [18+]</b> untuk menyalakan kembali percikan romantis & bonus <i>Afterglow</i> (+80 G & Roti Hangat)!`;
        } else if (i >= 75 && p >= 75 && c >= 75) {
            suggestion = `👑 <b>Rasio Positif Gottman (5:1) Tercapai!</b> Bahasa Cintanya <b>${ll}</b> (bonus 1.7x). Pertahankan perhatian kecil tiap hari agar hubungan tetap di puncak Cinta Sempurna!`;
        } else {
            suggestion = `💡 <b>Strategi Bahasa Cinta (${ll} — 1.7x):</b> Penuhi keinginannya di atas untuk lonjakan besar Keintiman & Komitmen + hadiah spesial darinya!`;
        }

        return { loveType, coreProfile, suggestion };
    }

    private renderSocialBody() {
        this.modalSocialBody.innerHTML = '';

        const tip = document.createElement('div');
        tip.className = 'pn-inv-section-title';
        tip.textContent = '💡 Tips: Klik Kanan warga untuk ngobrol (+25 poin) atau beri hadiah favorit sambil memegang item (+1 Hati penuh!). 5♥ = Pacaran, 8♥ + Bunga/Selai = Menikah, Menikah = Punya Anak!';
        this.modalSocialBody.appendChild(tip);

        for (const n of this.npcs) {
            const hearts = Math.min(10, Math.floor((n.relationship_points || 0) / 100));
            const fullH = '♥'.repeat(hearts);
            const emptyH = '♡'.repeat(10 - hearts);

            const card = document.createElement('div');
            card.className = 'pn-npc-card';

            const main = document.createElement('div');
            main.className = 'pn-npc-main';

            const stageTag =
                n.age_stage === 'baby'
                    ? '👶 Bayi (Di Boks)'
                    : n.age_stage === 'child'
                        ? '👧 Anak'
                        : '🧑 Dewasa';
            const gBadge = (n.gender || 'Perempuan') === 'Perempuan' ? '♀' : '♂';
            const ageTxt = `${n.age_years ?? (n.age_stage === 'child' ? 5 : 24)} thn`;
            let familyLine = '';
            if (n.spouse_name) familyLine += ` • 💍 Pasangan: ${n.spouse_name}`;
            if (n.parent_a && n.parent_b) familyLine += ` • 👨‍👩‍👧 Orang tua: ${n.parent_a} & ${n.parent_b}`;
            if (n.children_count > 0) familyLine += ` • 👶 Anak: ${n.children_count}`;

            const homeInfo = n.home_name ? ` • 🏠 ${n.home_name}${n.is_indoors ? ' (Di dalam)' : ''}` : '';
            main.innerHTML = `
                <div class="pn-npc-name">${n.name} <span class="pn-npc-badge">${gBadge} ${ageTxt}</span> <span class="pn-npc-badge">${n.relationship_status}</span> <span class="pn-npc-badge">${stageTag}</span></div>
                <div class="pn-npc-hearts">${fullH}<span class="empty">${emptyH}</span> <span style="font-size:11px;color:#ffe8c2;">(${hearts}/10)</span></div>
                <div class="pn-npc-sub">💼 ${n.job || 'Warga Desa'} • 🕒 ${n.current_activity || 'Jalan-jalan'} • Sifat: ${n.trait_name}</div>
                <div class="pn-npc-sub">🎁 Favorit: <b>${n.favorite_gift_name}</b>${homeInfo} • Lokasi: (${n.x}, ${n.y})${familyLine}</div>
            `;

            // UNLOCKED EXCLUSIVELY WHEN DATING (Pacar) OR MARRIED (Pasangan):
            // Full Real-World Relationship Psychology Dynamics, Mood, Partner Desires & Coach Suggestions!
            if (n.relationship_status === 'Pacar' || n.relationship_status === 'Pasangan') {
                const intimacy = Math.round(n.intimacy ?? 60);
                const passion = Math.round(n.passion ?? 55);
                const commitment = Math.round(n.commitment ?? 60);
                const genderIcon = (n.gender || 'Perempuan') === 'Perempuan' ? '♀ Perempuan' : '♂ Laki-laki';
                const attachLabel = n.attachment_style || 'Aman';
                const { loveType, coreProfile, suggestion } = this.buildPsychologyInsight(n);

                const psychBox = document.createElement('div');
                psychBox.className = 'pn-psych-box';
                psychBox.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;">
                        <span><b>${genderIcon}</b> • 🛡️ Kelekatan: <b>${attachLabel}</b></span>
                        <span><b>Emosi:</b> ${this.formatMoodEmoji(n.mood_state || 'Nyaman')}</span>
                        <span style="color:#f9a8d4;font-weight:700;">${loveType}</span>
                        <span style="color:#fde68a;">🗣️ Bahasa Cinta: <b>${n.love_language || 'Sentuhan Fisik'}</b></span>
                    </div>
                    <div style="font-size:11px;color:#e9d5ff;line-height:1.35;">🎓 <i>${coreProfile}</i></div>
                    <div class="pn-psych-bars">
                        <div class="pn-psych-col">
                            <span>💖 Keintiman: <b>${intimacy}%</b></span>
                            <div class="pn-psych-track"><div class="pn-psych-fill" style="width:${intimacy}%;background:#ec4899;"></div></div>
                        </div>
                        <div class="pn-psych-col">
                            <span>🔥 Gairah: <b>${passion}%</b></span>
                            <div class="pn-psych-track"><div class="pn-psych-fill" style="width:${passion}%;background:#ef4444;"></div></div>
                        </div>
                        <div class="pn-psych-col">
                            <span>🤝 Komitmen: <b>${commitment}%</b></span>
                            <div class="pn-psych-track"><div class="pn-psych-fill" style="width:${commitment}%;background:#f59e0b;"></div></div>
                        </div>
                    </div>
                `;

                if (n.partner_desire_text) {
                    const desireDiv = document.createElement('div');
                    desireDiv.className = 'pn-desire-box';
                    const dText = document.createElement('span');
                    dText.innerHTML = `💌 <b>Keinginan Pasangan:</b> ${n.partner_desire_text}`;
                    desireDiv.appendChild(dText);

                    if (n.partner_desire_kind === 'item') {
                        const btnGive = document.createElement('button');
                        btnGive.className = 'pn-btn pn-btn-green';
                        btnGive.style.padding = '3px 9px';
                        btnGive.textContent = '✅ Penuhi';
                        btnGive.addEventListener('click', async () => {
                            const res = await TauriBridge.fulfillPartnerDesire(n.entity_id);
                            if (res.success) SoundFX.playAction('gift');
                            this.showMessage(res.message, 4000);
                        });
                        desireDiv.appendChild(btnGive);
                    }
                    psychBox.appendChild(desireDiv);
                }

                const tipDiv = document.createElement('div');
                tipDiv.className = 'pn-coach-tip';
                tipDiv.innerHTML = `🧠 ${suggestion}`;
                psychBox.appendChild(tipDiv);

                if (n.pregnancy_stage) {
                    const pBox = document.createElement('div');
                    pBox.style.cssText = 'background:rgba(131,24,67,0.6);border:1px solid #f472b6;border-radius:6px;padding:7px 9px;font-size:11.5px;color:#fce7f3;line-height:1.4;';
                    const month = Math.max(1, Math.min(9, n.pregnancy_days || 1));
                    let pInfo = '';
                    if (n.pregnancy_stage === 'early_signs') {
                        pInfo = `🩺 <b>Tanda Awal (Mual Pagi):</b> ${n.name} merasa mual! Bawa & periksakan ke <b>Klinik (Dokter Sari)</b> untuk memastikan kehamilan.`;
                    } else if (n.pregnancy_stage === 'labor') {
                        pInfo = `🚨🏥 <b>SIAP MELAHIRKAN (Bulan 9/9)!</b> Segera bawa ke <b>Klinik</b> untuk proses persalinan buah hati kalian!`;
                    } else {
                        const tri = n.pregnancy_stage === 'trimester_1'
                            ? 'Trimester 1 — Hormon sensitif & mual: dengarkan keluhan, beri buah segar, & peluk menenangkan.'
                            : n.pregnancy_stage === 'trimester_2'
                                ? 'Trimester 2 — Masa ngidam & butuh dukungan: penuhi ngidam hangat & ajak jalan santai bergandengan.'
                                : 'Trimester 3 — Menjelang persalinan: sering lelah & cemas, temani istirahat & beri rasa aman.';
                        pInfo = `🤰 <b>Hamil Bulan ke-${month}/9</b> • ${tri}`;
                    }
                    pBox.innerHTML = pInfo;
                    psychBox.appendChild(pBox);
                }

                if ((n.jealousy_level ?? 0) >= 15) {
                    const jDiv = document.createElement('div');
                    jDiv.style.cssText = 'background:rgba(154,52,18,0.65);border:1px solid #fb923c;border-radius:5px;padding:6px 8px;font-size:11px;color:#ffedd5;font-weight:700;';
                    jDiv.innerHTML = `💢 Tingkat Cemburu: <b>${Math.round(n.jealousy_level ?? 0)}%</b> — Tenangkan ${n.name} lewat Ngobrol, Peluk [H], atau Hadiah favoritnya!`;
                    psychBox.appendChild(jDiv);
                }

                // Consensual Polygamy Status / Discussion Box
                const polyRow = document.createElement('div');
                polyRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(30,41,59,0.65);border:1px solid #64748b;border-radius:5px;padding:6px 8px;font-size:11px;color:#e2e8f0;';
                if (n.polygamy_consent) {
                    polyRow.innerHTML = `<span>💛 <b>Persetujuan Poligami:</b> Sudah setuju secara terbuka &amp; sehat (tanpa cemburu)</span>`;
                } else {
                    const cd = n.polygamy_cooldown_days ?? 0;
                    const note = cd > 0 ? `Tunggu ${cd} hari` : 'Syarat: 9♥, Keintiman ≥78, Komitmen ≥78, Cemburu ≤15%';
                    polyRow.innerHTML = `<span>💬 <b>Poligami Konsensual:</b> ${note}</span>`;
                    const pBtn = document.createElement('button');
                    pBtn.className = 'pn-btn';
                    pBtn.style.cssText = 'font-size:11px;padding:3px 9px;white-space:nowrap;';
                    pBtn.textContent = '💬 Diskusikan';
                    pBtn.addEventListener('click', async () => {
                        const res = await TauriBridge.discussPolygamy(n.entity_id);
                        if (res.success) SoundFX.playAction('gift');
                        this.showMessage(res.message, 5200);
                    });
                    polyRow.appendChild(pBtn);
                }
                psychBox.appendChild(polyRow);

                if ((n.crisis_days ?? 0) >= 1 || n.mood_state === 'Merajuk' || n.mood_state === 'Cemburu') {
                    const crisisDiv = document.createElement('div');
                    crisisDiv.style.cssText = 'background:rgba(153,27,27,0.75);border:1px solid #ef4444;border-radius:5px;padding:6px 8px;font-size:11px;color:#fecaca;font-weight:700;';
                    const risk = n.relationship_status === 'Pasangan' ? 'MINTA CERAI 💔' : 'MINTA PUTUS 💔';
                    crisisDiv.innerHTML = `🚨 PERINGATAN KRISIS: ${n.name} sedang terluka & bisa <b>${risk}</b> besok jika kamu tidak segera memperbaiki Keintiman &amp; Komitmen (Ngobrol, Peluk [H], Hadiah, atau Kencan Malam)!`;
                    psychBox.appendChild(crisisDiv);
                }

                main.appendChild(psychBox);
            }

            card.appendChild(main);

            const actions = document.createElement('div');
            actions.className = 'pn-npc-actions';
            const isCreative = this.isCreativeMode();

            // Creative Mode: free +/- Heart editor!
            if (isCreative) {
                const heartRow = document.createElement('div');
                heartRow.style.cssText = 'display:flex;gap:4px;';
                const btnMinus = document.createElement('button');
                btnMinus.className = 'pn-btn';
                btnMinus.style.padding = '3px 7px';
                btnMinus.textContent = '-1♥';
                btnMinus.addEventListener('click', async () => {
                    const res = await TauriBridge.creativeSetAffinity(n.entity_id, -100);
                    this.showMessage(res.message, 2200);
                });
                const btnPlus = document.createElement('button');
                btnPlus.className = 'pn-btn pn-btn-green';
                btnPlus.style.padding = '3px 7px';
                btnPlus.textContent = '+1♥';
                btnPlus.addEventListener('click', async () => {
                    const res = await TauriBridge.creativeSetAffinity(n.entity_id, 100);
                    this.showMessage(res.message, 2200);
                });
                const btnMax = document.createElement('button');
                btnMax.className = 'pn-btn pn-btn-pink';
                btnMax.style.padding = '3px 7px';
                btnMax.textContent = '10♥';
                btnMax.addEventListener('click', async () => {
                    const res = await TauriBridge.creativeSetAffinity(n.entity_id, 1000);
                    this.showMessage(res.message, 2200);
                });
                heartRow.append(btnMinus, btnPlus, btnMax);
                actions.appendChild(heartRow);
            }

            // Hand-holding / Follow together!
            const isFamily = n.relationship_status === 'Keluarga' || n.relationship_status === 'Anak';
            const canFollow =
                isCreative ||
                n.following_player ||
                hearts >= 2 ||
                n.relationship_status === 'Pacar' ||
                n.relationship_status === 'Pasangan' ||
                isFamily;
            if (canFollow) {
                const btnFollow = document.createElement('button');
                btnFollow.className = `pn-btn ${n.following_player ? '' : 'pn-btn-green'}`;
                btnFollow.textContent = n.following_player ? '👋 Lepas Gandeng' : '🤝 Gandeng';
                btnFollow.addEventListener('click', async () => {
                    const res = await TauriBridge.toggleFollowPlayer(n.entity_id);
                    if (res.success) SoundFX.playAction('gift');
                    this.showMessage(res.message, 3200);
                });
                actions.appendChild(btnFollow);
            }

            const canHug =
                isCreative ||
                n.relationship_status === 'Pasangan' ||
                n.relationship_status === 'Pacar' ||
                isFamily ||
                hearts >= 5;
            if (canHug) {
                const btnHug = document.createElement('button');
                btnHug.className = 'pn-btn';
                btnHug.textContent = '🤗 Peluk [H]';
                btnHug.addEventListener('click', async () => {
                    const res = await TauriBridge.hugNpc(n.entity_id);
                    this.showMessage(res.message, 3400);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnHug);
            }

            if (!isFamily && n.age_stage === 'adult' && (isCreative || n.relationship_status === 'Pacar' || n.relationship_status === 'Pasangan')) {
                const btnKiss = document.createElement('button');
                btnKiss.className = 'pn-btn pn-btn-pink';
                btnKiss.textContent = '💋 Cium [K]';
                btnKiss.addEventListener('click', async () => {
                    const res = await TauriBridge.kissNpc(n.entity_id);
                    this.showMessage(res.message, 3400);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnKiss);
            }

            if (!isFamily && n.age_stage === 'adult' && !n.spouse_id && n.relationship_status !== 'Pacar') {
                const btnDate = document.createElement('button');
                btnDate.className = 'pn-btn pn-btn-pink';
                btnDate.textContent = isCreative ? '💕 Pacaran ✨' : '💕 Ajak Pacaran';
                btnDate.addEventListener('click', async () => {
                    const res = await TauriBridge.proposeDating(n.entity_id);
                    this.showMessage(res.message, 3800);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnDate);
            }
            if (!isFamily && n.age_stage === 'adult' && !n.spouse_id && (isCreative || n.relationship_status === 'Pacar')) {
                const btnMarry = document.createElement('button');
                btnMarry.className = 'pn-btn pn-btn-pink';
                btnMarry.textContent = isCreative ? '💍 Nikah ✨' : '💍 Lamar / Nikahi';
                btnMarry.addEventListener('click', async () => {
                    const res = await TauriBridge.proposeMarriage(n.entity_id);
                    this.showMessage(res.message, 4200);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnMarry);
            }
            if (n.spouse_id === 'player') {
                const btnWoohoo = document.createElement('button');
                btnWoohoo.className = 'pn-btn pn-btn-18';
                btnWoohoo.textContent = '🔥 Bercinta / Seks (18+)';
                btnWoohoo.addEventListener('click', async () => {
                    const res = await TauriBridge.intimateWithSpouse(n.entity_id, 'woohoo');
                    this.showMessage(res.message, 4000);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnWoohoo);

                const btnDinner = document.createElement('button');
                btnDinner.className = 'pn-btn pn-btn-pink';
                btnDinner.textContent = '🕯️ Kencan Lilin';
                btnDinner.addEventListener('click', async () => {
                    const res = await TauriBridge.intimateWithSpouse(n.entity_id, 'romantic_dinner');
                    this.showMessage(res.message, 4000);
                    if (res.success) {
                        this.closeModal();
                        this.onCelebrationCb?.(res);
                    }
                });
                actions.appendChild(btnDinner);
            }

            card.appendChild(actions);
            this.modalSocialBody.appendChild(card);
        }
    }

    updateStats(hp: number, maxHp: number, hunger: number, maxHunger: number) {
        const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
        const huPct = Math.max(0, Math.min(100, (hunger / Math.max(1, maxHunger)) * 100));
        this.hpFill.style.width = `${hpPct}%`;
        this.hpText.textContent = `${Math.ceil(hp)}/${Math.ceil(maxHp)}`;
        this.hungerFill.style.width = `${huPct}%`;
        this.hungerText.textContent = `${Math.ceil(hunger)}/${Math.ceil(maxHunger)}`;
    }

    isFestivalDay(): boolean {
        return this.currentDay >= 7 && this.currentDay % 7 === 0;
    }

    getCurrentHour(): number {
        return this.currentHour;
    }

    updateTimeAndCoords(timeStr: string, day: number, period: string, x: number, y: number) {
        this.currentDay = day;
        const seasonIdx = Math.floor((Math.max(1, day) - 1) / 7) % 4;
        const seasonTag = ['🌸 Semi', '☀️ Panas', '🍂 Gugur', '❄️ Dingin'][seasonIdx];
        const festTag = this.isFestivalDay() ? ' 🏮 FESTIVAL!' : '';
        this.timeEl.textContent = `${seasonTag} • Hari ${day} • ${timeStr} [${period}]${festTag}`;
        this.coordsEl.textContent = `(${x}, ${y})`;
    }

    updateVehicleStatus(vehicle: import('../utils/TauriBridge').VehicleState | null | undefined) {
        const row = this.root.querySelector('#pn-vehicle-row') as HTMLElement | null;
        if (!row) return;
        if (!vehicle) {
            row.style.display = 'none';
            return;
        }
        row.style.display = 'flex';
        const icon = vehicle.kind === 'car' ? '🚗' : vehicle.kind === 'motorbike' ? '🛵' : '🐎';
        const pct = Math.max(0, Math.min(100, Math.round((vehicle.energy / Math.max(1, vehicle.max_energy)) * 100)));
        const fuelName = vehicle.kind === 'horse' ? 'Stamina' : 'Bensin';
        const lbl = this.root.querySelector('#pn-vehicle-label');
        const nrg = this.root.querySelector('#pn-vehicle-energy') as HTMLElement | null;
        if (lbl) lbl.textContent = `${icon} ${vehicle.name} ([V] Parkir • [R] Isi)`;
        if (nrg) {
            nrg.textContent = `${fuelName} ${pct}%`;
            nrg.style.color = pct <= 20 ? '#f87171' : '#fde047';
        }
    }

    updateInventory(inv: Array<InventorySlot | null>, selectedSlot: number) {
        const fp = JSON.stringify({ inv, selectedSlot });
        if (fp === this.lastInvFingerprint) return;
        this.lastInvFingerprint = fp;

        this.inventory = inv;
        this.selectedSlot = selectedSlot;
        this.renderHotbar();

        if (this.menuOpen) {
            if (this.activeTab === 'quest') this.renderQuestBody();
            else if (this.activeTab === 'shop') this.renderShopBody();
            else if (this.activeTab === 'bag') this.renderModalBody();
        }
    }

    showMessage(msg: string, duration: number = 2800) {
        this.toastEl.textContent = msg;
        this.toastEl.classList.add('visible');
        if (this.toastTimer !== null) {
            window.clearTimeout(this.toastTimer);
        }
        this.toastTimer = window.setTimeout(() => {
            this.toastEl.classList.remove('visible');
            this.toastTimer = null;
        }, duration);
    }

    /** Updates the dynamic context-sensitive action suggestion box in the bottom-right corner. */
    updateActionHints(hints: Array<{ key: string; label: string }>) {
        const fp = hints.map((h) => `${h.key}|${h.label}`).join(';');
        if (fp === this.lastHintText) return;
        this.lastHintText = fp;

        if (hints.length === 0) {
            this.actionHintEl.classList.remove('visible');
            this.actionHintEl.innerHTML = '';
            return;
        }
        this.actionHintEl.innerHTML = hints
            .map((h) => `<div class="pn-hint-row"><span class="pn-key-badge">${h.key}</span><span>${h.label}</span></div>`)
            .join('');
        this.actionHintEl.classList.add('visible');
    }

    private countItem(itemId: string): number {
        let total = 0;
        for (const s of this.inventory) {
            if (s && s.item_id === itemId) total += s.quantity;
        }
        return total;
    }

    private renderSlot(slot: InventorySlot | null, index: number, showNum: boolean): HTMLDivElement {
        const el = document.createElement('div');
        el.className = 'pn-slot';
        if (showNum && index === this.selectedSlot) el.classList.add('selected');
        if (this.swapFromSlot === index) el.classList.add('swap-source');

        if (showNum) {
            const num = document.createElement('span');
            num.className = 'pn-slot-num';
            num.textContent = String(index + 1);
            el.appendChild(num);
        }

        if (slot) {
            el.title = `${slot.name} (${slot.quantity})`;
            const iconUrl = ITEM_ICONS[slot.item_id];
            if (iconUrl) {
                const img = document.createElement('img');
                img.src = iconUrl;
                img.alt = slot.name;
                el.appendChild(img);
            } else {
                // Clean Lego fallback badge for custom Mod items without a built-in PNG
                const badge = document.createElement('span');
                badge.style.fontSize = '15px';
                badge.textContent = slot.category === 'food' ? '🥧' : slot.category === 'tool' ? '⛏️' : '📦';
                el.appendChild(badge);
            }
            if (slot.quantity > 1) {
                const qty = document.createElement('span');
                qty.className = 'pn-slot-qty';
                qty.textContent = String(slot.quantity);
                el.appendChild(qty);
            }
        }
        return el;
    }

    private renderHotbar() {
        this.hotbarEl.innerHTML = '';
        for (let i = 0; i < 9; i++) {
            const slot = this.inventory[i] || null;
            const el = this.renderSlot(slot, i, true);
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                this.onSelectSlotCb(i);
            });
            this.hotbarEl.appendChild(el);
        }

        // Three-dot [...] expand button right beside the hotbar (Minecraft Bedrock style)
        const expandBtn = document.createElement('button');
        expandBtn.className = `pn-slot-expand${this.menuOpen ? ' active' : ''}`;
        expandBtn.title = 'Buka Tas & Crafting (E)';
        expandBtn.innerHTML = `<span class="pn-dots">•••</span><span class="pn-dots-key">E</span>`;
        expandBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleMenu();
        });
        this.hotbarEl.appendChild(expandBtn);

        const active = this.inventory[this.selectedSlot];
        this.equippedNameEl.textContent = active
            ? `${active.name}${active.quantity > 1 ? ` (x${active.quantity})` : ''}`
            : 'Tangan Kosong';
    }

    private renderModalBody() {
        // Left Column: Tas + Hotbar
        this.modalInvBody.innerHTML = '';

        const koperasiHint = document.createElement('div');
        koperasiHint.style.cssText = 'font-size:11px;color:#fde68a;background:rgba(92,58,33,0.55);border:1px dashed #d97706;border-radius:5px;padding:5px 8px;margin-bottom:8px;';
        koperasiHint.innerHTML = '🏪 <b>Info Pasar:</b> Beli benih &amp; jual hasil panen/ternak dilakukan langsung di <b>Koperasi Desa</b> (bukan di menu Tas).';
        this.modalInvBody.appendChild(koperasiHint);

        const bagTitle = document.createElement('div');
        bagTitle.className = 'pn-inv-section-title';
        bagTitle.textContent = 'Tas (Slot 10–27)';
        this.modalInvBody.appendChild(bagTitle);

        const bagGrid = document.createElement('div');
        bagGrid.className = 'pn-inv-grid';
        for (let i = 9; i < 27; i++) {
            const el = this.renderSlot(this.inventory[i] || null, i, false);
            el.dataset.slotIdx = String(i);
            el.addEventListener('pointerdown', (e) => this.handleSlotMouseDown(e, i));
            bagGrid.appendChild(el);
        }
        this.modalInvBody.appendChild(bagGrid);

        const hotTitle = document.createElement('div');
        hotTitle.className = 'pn-inv-section-title';
        hotTitle.textContent = 'Hotbar (Slot 1–9)';
        this.modalInvBody.appendChild(hotTitle);

        const hotGrid = document.createElement('div');
        hotGrid.className = 'pn-inv-grid';
        for (let i = 0; i < 9; i++) {
            const el = this.renderSlot(this.inventory[i] || null, i, true);
            el.dataset.slotIdx = String(i);
            el.addEventListener('pointerdown', (e) => this.handleSlotMouseDown(e, i));
            hotGrid.appendChild(el);
        }
        this.modalInvBody.appendChild(hotGrid);

        // Right Column: Crafting Recipes
        this.modalCraftBody.innerHTML = '';
        const list = document.createElement('div');
        list.className = 'pn-recipe-list';

        for (const r of this.recipes) {
            const canCraft = r.ingredients.every((ing) => this.countItem(ing.item_id) >= ing.quantity);

            const row = document.createElement('div');
            row.className = 'pn-recipe-row';

            const iconBox = document.createElement('div');
            iconBox.className = 'pn-recipe-icon';
            const iconUrl = ITEM_ICONS[r.output_id];
            if (iconUrl) {
                const img = document.createElement('img');
                img.src = iconUrl;
                iconBox.appendChild(img);
            }
            row.appendChild(iconBox);

            const info = document.createElement('div');
            info.className = 'pn-recipe-info';
            info.innerHTML = `
                <div class="pn-recipe-title">${r.output_name} ${r.output_qty > 1 ? `x${r.output_qty}` : ''}</div>
                <div class="pn-recipe-desc">${r.description}</div>
            `;

            const ingsEl = document.createElement('div');
            ingsEl.className = 'pn-recipe-ings';
            for (const ing of r.ingredients) {
                const have = this.countItem(ing.item_id);
                const span = document.createElement('span');
                span.className = have >= ing.quantity ? 'pn-ing-ok' : 'pn-ing-miss';
                span.textContent = `${ing.name}: ${have}/${ing.quantity}`;
                ingsEl.appendChild(span);
            }
            info.appendChild(ingsEl);
            row.appendChild(info);

            const btn = document.createElement('button');
            btn.className = 'pn-btn pn-btn-green';
            btn.textContent = 'Craft';
            btn.disabled = !canCraft;
            btn.addEventListener('click', async () => {
                try {
                    const res = await TauriBridge.craftItem(r.recipe_id);
                    this.showMessage(res.message, 2400);
                    if (res.success) {
                        this.onCraftSuccessCb(res.message);
                    }
                } catch (err) {
                    console.error(err);
                }
            });
            row.appendChild(btn);

            list.appendChild(row);
        }

        this.modalCraftBody.appendChild(list);
    }

    private findSlotElementAt(clientX: number, clientY: number): HTMLElement | null {
        const hit = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
        if (!hit) return null;
        const slotEl = hit.closest('#pn-modal-inv .pn-slot[data-slot-idx]') as HTMLElement | null;
        return slotEl;
    }

    private showHeldGhost(slot: InventorySlot, clientX: number, clientY: number) {
        const iconUrl = ITEM_ICONS[slot.item_id];
        const iconHtml = iconUrl
            ? `<img src="${iconUrl}" alt="${slot.name}" />`
            : `<span style="font-size:24px;">${slot.category === 'food' ? '🥧' : slot.category === 'tool' ? '⛏️' : '📦'}</span>`;
        const qtyHtml = slot.quantity > 1 ? `<span class="pn-ghost-qty">${slot.quantity}</span>` : '';
        this.dragGhostEl.innerHTML = `${iconHtml}${qtyHtml}`;
        this.dragGhostEl.style.left = `${clientX}px`;
        this.dragGhostEl.style.top = `${clientY}px`;
        this.dragGhostEl.style.display = 'flex';
    }

    private clearHeldItem(rerender: boolean) {
        const hadHeld = this.swapFromSlot !== null;
        this.swapFromSlot = null;
        this.isPressDraggingItem = false;
        if (this.hoveredDropEl) {
            this.hoveredDropEl.classList.remove('drop-hover');
            this.hoveredDropEl = null;
        }
        if (this.dragGhostEl) {
            this.dragGhostEl.style.display = 'none';
            this.dragGhostEl.innerHTML = '';
        }
        if (rerender && hadHeld && this.menuOpen && this.activeTab === 'bag') {
            this.renderModalBody();
        }
    }

    private handleSlotMouseDown(e: MouseEvent, index: number) {
        if (e.button === 2) {
            e.preventDefault();
            this.clearHeldItem(true);
            return;
        }
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        // Case 1: Not holding an item yet -> pick up item from this slot (if non-empty)
        if (this.swapFromSlot === null) {
            const slot = this.inventory[index];
            if (!slot) return;
            this.swapFromSlot = index;
            this.isPressDraggingItem = true;
            this.itemDragStartX = e.clientX;
            this.itemDragStartY = e.clientY;
            this.showHeldGhost(slot, e.clientX, e.clientY);
            this.renderModalBody();
            return;
        }

        // Case 2: Already holding an item -> clicking target slot places / swaps / merges it
        const from = this.swapFromSlot;
        this.isPressDraggingItem = false;
        if (from === index) {
            this.clearHeldItem(true);
            return;
        }
        void this.commitSlotMove(from, index);
    }

    private async commitSlotMove(from: number, to: number) {
        this.clearHeldItem(false);
        try {
            const updated = await TauriBridge.swapInventorySlots(from, to);
            this.lastInvFingerprint = '';
            this.updateInventory(updated, this.selectedSlot);
        } catch (err) {
            console.error(err);
            this.renderModalBody();
        }
    }

    destroy() {
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        if (this.boundMapKeyDown) window.removeEventListener('keydown', this.boundMapKeyDown);
        if (this.boundItemDragMove) window.removeEventListener('pointermove', this.boundItemDragMove);
        if (this.boundItemDragUp) window.removeEventListener('pointerup', this.boundItemDragUp);
        if (this.boundItemDragCancel) window.removeEventListener('contextmenu', this.boundItemDragCancel);
        if (this.dragGhostEl) this.dragGhostEl.remove();
        this.root.remove();
        this.styleEl.remove();
    }
}
