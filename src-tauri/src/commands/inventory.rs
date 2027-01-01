use rand::Rng;
use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::inventory::{
    self, CraftRecipe, InventorySlot, ShopOffer,
};
use crate::game::state::GameState;
use crate::models::entity::EntityInstance;
use crate::models::tilemap::TileType;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ActionResult {
    pub success: bool,
    pub message: String,
    pub world_changed: bool,
    pub action_kind: String, // "chop" | "mine" | "till" | "plant" | "harvest" | "eat" | "place" | "swing"
    pub target_x: i32,
    pub target_y: i32,
    pub item_used: String,
    pub popup_text: String,
    pub removed_entity_id: Option<String>,
    pub added_entity: Option<EntityInstance>,
    pub updated_entity: Option<EntityInstance>,
    pub changed_tile: Option<(i32, i32, i32)>,
}

fn make_result(
    success: bool,
    message: impl Into<String>,
    world_changed: bool,
    action_kind: &str,
    target_x: i32,
    target_y: i32,
    item_used: &str,
    popup_text: impl Into<String>,
) -> ActionResult {
    ActionResult {
        success,
        message: message.into(),
        world_changed,
        action_kind: action_kind.to_string(),
        target_x,
        target_y,
        item_used: item_used.to_string(),
        popup_text: popup_text.into(),
        removed_entity_id: None,
        added_entity: None,
        updated_entity: None,
        changed_tile: None,
    }
}

/// Select active hotbar slot (0..8).
#[tauri::command]
pub fn select_hotbar_slot(slot: usize, state: State<'_, GameState>) -> usize {
    let clamped = slot.min(8);
    *state.selected_slot.lock().unwrap() = clamped;
    clamped
}

/// Swap or Minecraft-style merge two inventory slots (0..26).
#[tauri::command]
pub fn swap_inventory_slots(from: usize, to: usize, state: State<'_, GameState>) -> Vec<Option<InventorySlot>> {
    let mut inv = state.inventory.lock().unwrap();
    if from < inv.len() && to < inv.len() && from != to {
        let same_stackable = match (&inv[from], &inv[to]) {
            (Some(a), Some(b)) => a.item_id == b.item_id && b.max_stack > 1 && b.quantity < b.max_stack,
            _ => false,
        };
        if same_stackable {
            let add_amt = {
                let src = inv[from].as_ref().unwrap();
                let dst = inv[to].as_ref().unwrap();
                src.quantity.min(dst.max_stack - dst.quantity)
            };
            if add_amt > 0 {
                inv[to].as_mut().unwrap().quantity += add_amt;
                let left = inv[from].as_ref().unwrap().quantity - add_amt;
                if left <= 0 {
                    inv[from] = None;
                } else {
                    inv[from].as_mut().unwrap().quantity = left;
                }
                return inv.clone();
            }
        }
        inv.swap(from, to);
    }
    inv.clone()
}

/// Returns all crafting recipes for the UI.
#[tauri::command]
pub fn get_crafting_recipes() -> Vec<CraftRecipe> {
    inventory::get_all_recipes()
}

/// Returns every item in the game (built-in + Mod items) for the Creative Mode Catalog.
#[tauri::command]
pub fn get_all_items() -> Vec<inventory::ItemDef> {
    inventory::get_all_items()
}

/// Creative Mode: instantly gives `qty` of any item into the player's inventory!
#[tauri::command]
pub fn creative_give_item(item_id: String, qty: i32, state: State<'_, GameState>) -> ActionResult {
    let mode = state.game_mode.lock().unwrap().clone();
    if mode != "creative" {
        return make_result(false, "Hanya tersedia di Mode Creative!", false, "none", 0, 0, "", "");
    }
    let Some(def) = inventory::get_item_def(&item_id) else {
        return make_result(false, "Item tidak ditemukan.", false, "none", 0, 0, "", "");
    };
    let amount = qty.clamp(1, 99);
    let mut inv = state.inventory.lock().unwrap();
    if !inventory::add_item(&mut inv, &item_id, amount) {
        return make_result(false, "Tas penuh! Kosongkan 1 slot dulu.", false, "none", 0, 0, "", "");
    }
    make_result(
        true,
        format!("✨ Creative: +{}x {} ditambahkan ke tas!", amount, def.name),
        false,
        "shop",
        0,
        0,
        &item_id,
        format!("+{} {}", amount, def.name),
    )
}

/// Crafts a recipe by ID if ingredients are available.
#[tauri::command]
pub fn craft_item(recipe_id: String, state: State<'_, GameState>) -> ActionResult {
    let recipes = inventory::get_all_recipes();
    let recipe = match recipes.into_iter().find(|r| r.recipe_id == recipe_id) {
        Some(r) => r,
        None => {
            return make_result(false, "Resep tidak ditemukan.", false, "none", 0, 0, "", "");
        }
    };

    let mut inv = state.inventory.lock().unwrap();
    for ing in &recipe.ingredients {
        if inventory::count_item(&inv, &ing.item_id) < ing.quantity {
            return make_result(
                false,
                format!("Bahan kurang: butuh {} {}.", ing.quantity, ing.name),
                false,
                "none",
                0,
                0,
                "",
                "",
            );
        }
    }

    for ing in &recipe.ingredients {
        inventory::consume_item(&mut inv, &ing.item_id, ing.quantity);
    }
    inventory::add_item(&mut inv, &recipe.output_id, recipe.output_qty);

    make_result(
        true,
        format!("Berhasil craft {}x {}!", recipe.output_qty, recipe.output_name),
        false,
        "craft",
        0,
        0,
        &recipe.output_id,
        format!("+{} {}", recipe.output_qty, recipe.output_name),
    )
}

/// Helper: advances watered/rain-fed/pollinated crop stages (`stage_0 -> stage_1 -> stage_2`).
/// Unwatered (`_dry`) crops wait patiently until watered, rained on, or fertilized!
pub fn advance_crops(entities: &mut Vec<EntityInstance>, is_new_day_wet: bool) -> bool {
    let flowers: Vec<(i32, i32)> = entities
        .iter()
        .filter(|e| e.definition_id.contains("flower"))
        .map(|e| (e.x, e.y))
        .collect();

    let mut any_changed = false;
    for e in entities.iter_mut() {
        if !e.definition_id.contains("crop") {
            continue;
        }
        let cur_stage = if e.state.contains('2') {
            2
        } else if e.state.contains('1') {
            1
        } else {
            0
        };
        if cur_stage >= 2 {
            if e.state != "stage_2" {
                e.state = "stage_2".to_string();
                any_changed = true;
            }
            continue;
        }

        let was_watered = e.state.contains("wet") || !e.state.contains("dry");
        let pollinated = flowers.iter().any(|&(fx, fy)| (fx - e.x).abs() <= 4 && (fy - e.y).abs() <= 4);

        // Realistic Stardew-paced overnight growth: AT MOST +1 stage per day (never skips stage_0 -> stage_2 in 1 night!)
        let mut next_stage = cur_stage;
        if was_watered || is_new_day_wet || pollinated {
            next_stage = (cur_stage + 1).min(2);
        }

        let next_state = if next_stage >= 2 {
            "stage_2".to_string()
        } else if is_new_day_wet {
            format!("stage_{}_wet", next_stage)
        } else {
            format!("stage_{}_dry", next_stage)
        };

        if e.state != next_state {
            e.state = next_state;
            any_changed = true;
        }
    }
    any_changed
}

/// Slow real-time daylight growth tick (~every 3.5 minutes of active daytime play).
/// Only fast-growing veggies (`wheat`, `carrot`, `cabbage`, `chili`) advance during the same day;
/// premium fruiting/vine crops mature patiently overnight when watered (or instantly with Pupuk Kompos)!
pub fn tick_watered_crops(entities: &mut Vec<EntityInstance>, is_raining: bool) -> bool {
    let mut changed = false;
    for e in entities.iter_mut() {
        if !e.definition_id.contains("crop") || e.state.contains('2') {
            continue;
        }
        if is_raining && e.state.contains("dry") {
            let st = if e.state.contains('1') { 1 } else { 0 };
            e.state = format!("stage_{}_wet", st);
            changed = true;
            continue;
        }
        let is_fast_crop = e.definition_id.contains("wheat")
            || e.definition_id.contains("carrot")
            || e.definition_id.contains("cabbage")
            || e.definition_id.contains("chili");
        if is_fast_crop && e.state.contains("wet") {
            let next_stage = if e.state.contains('1') { 2 } else { 1 };
            e.state = if next_stage >= 2 {
                "stage_2".to_string()
            } else if is_raining {
                "stage_1_wet".to_string()
            } else {
                "stage_1_dry".to_string()
            };
            changed = true;
        }
    }
    changed
}

/// Picks a fresh Stardew-style daily weather string.
pub fn roll_daily_weather() -> String {
    let mut rng = rand::thread_rng();
    let r: f32 = rng.gen();
    if r < 0.50 {
        "sunny".to_string()
    } else if r < 0.72 {
        "breeze".to_string()
    } else if r < 0.90 {
        "rain".to_string()
    } else {
        "storm".to_string()
    }
}

/// Village Shop: get list of buyable offers.
#[tauri::command]
pub fn get_shop_offers() -> Vec<ShopOffer> {
    inventory::get_shop_offers()
}

/// Checks that the player is physically near Koperasi Desa / Minimarket / Kafe or a Shopkeeper NPC!
fn is_near_koperasi_or_merchant(state: &GameState) -> bool {
    let player = state.player.lock().unwrap().clone();
    if state.game_mode.lock().unwrap().eq_ignore_ascii_case("creative") {
        return true;
    }
    // 1. Check nearby active shopkeeper / koperasi / pandai besi NPC within 5 tiles
    {
        let npcs = state.npcs.lock().unwrap();
        let near_merchant = npcs.iter().any(|n| {
            !n.is_animal
                && (n.x - player.x).abs() <= 5
                && (n.y - player.y).abs() <= 5
                && {
                    let jl = n.job.to_lowercase();
                    jl.contains("koperasi")
                        || jl.contains("pedagang")
                        || jl.contains("barista")
                        || jl.contains("toko")
                        || jl.contains("pandai besi")
                        || jl.contains("kontraktor")
                }
        });
        if near_merchant {
            return true;
        }
    }
    // 2. Check nearby Koperasi Desa / City Mart / City Cafe building within 6 tiles across 3x3 chunks
    let cx = player.x.div_euclid(16);
    let cy = player.y.div_euclid(16);
    for dy in -1..=1 {
        for dx in -1..=1 {
            let chunk = state.get_or_generate_chunk(cx + dx, cy + dy);
            if chunk.entities.iter().any(|e| {
                (e.definition_id.contains("shop.") || e.definition_id.contains("city_mart") || e.definition_id.contains("city_cafe"))
                    && (e.x - player.x).abs() <= 6
                    && (e.y - player.y).abs() <= 6
            }) {
                return true;
            }
        }
    }
    false
}

/// Village Shop (Koperasi Desa / Pasar): buy 1 item with Gold — applies Festival 25% discount!
/// Open 08:00 - 18:00 (or 24 hours on Festival Day every 7th day!).
#[tauri::command]
pub fn buy_shop_item(item_id: String, state: State<'_, GameState>) -> ActionResult {
    if !is_near_koperasi_or_merchant(&state) {
        return make_result(false, "🏪 Datanglah ke Koperasi Desa atau bicara dengan Petugas Koperasi untuk berbelanja!", false, "none", 0, 0, "", "");
    }
    let (hour, day) = {
        let c = state.clock.lock().unwrap();
        (c.hour, c.day)
    };
    let is_fest = crate::game::economy::get_daily_market(day).is_festival;
    if !is_fest && !(8.0..18.0).contains(&hour) {
        return make_result(false, "🏪 Koperasi Desa sedang TUTUP! Jam buka: 08:00 - 18:00.", false, "none", 0, 0, "", "");
    }
    let offers = inventory::get_shop_offers();
    let Some(offer) = offers.into_iter().find(|o| o.item_id == item_id) else {
        return make_result(false, "Barang tidak tersedia di toko.", false, "none", 0, 0, "", "");
    };

    let price = crate::game::economy::effective_buy_price(offer.buy_price, day);
    let mut player = state.player.lock().unwrap();
    if player.gold < price {
        return make_result(
            false,
            format!("Koin tidak cukup! Butuh {} G (kamu punya {} G).", price, player.gold),
            false,
            "none",
            0,
            0,
            "",
            "",
        );
    }

    let mut inv = state.inventory.lock().unwrap();
    if !inventory::add_item(&mut inv, &offer.item_id, 1) {
        return make_result(false, "Tas penuh!", false, "none", 0, 0, "", "");
    }
    player.gold -= price;

    let fest_note = if is_fest { " (🏮 Diskon Festival 25%!)" } else { "" };
    make_result(
        true,
        format!("🪙 Membeli 1x {} seharga {} G!{}", offer.name, price, fest_note),
        false,
        "shop",
        player.x,
        player.y,
        &offer.item_id,
        format!("-{} G", price),
    )
}

/// Village Market (Koperasi Desa): sell `qty` of an item for Gold with live Daily Market Trend multipliers!
#[tauri::command]
pub fn sell_inventory_item(item_id: String, qty: i32, state: State<'_, GameState>) -> ActionResult {
    if !is_near_koperasi_or_merchant(&state) {
        return make_result(false, "🏪 Hasil panen & ternak hanya bisa dijual langsung di Koperasi Desa!", false, "none", 0, 0, "", "");
    }
    let (hour, day) = {
        let c = state.clock.lock().unwrap();
        (c.hour, c.day)
    };
    let market = crate::game::economy::get_daily_market(day);
    if !market.is_festival && !(8.0..18.0).contains(&hour) {
        return make_result(false, "🏪 Pasar / Koperasi sedang TUTUP! Jam buka: 08:00 - 18:00.", false, "none", 0, 0, "", "");
    }
    let base_price = inventory::get_sell_price(&item_id);
    if base_price <= 0 || qty <= 0 {
        return make_result(false, "Item ini tidak bisa dijual.", false, "none", 0, 0, "", "");
    }
    let unit_price = crate::game::economy::effective_sell_price(&item_id, base_price, day);

    let mut inv = state.inventory.lock().unwrap();
    let have = inventory::count_item(&inv, &item_id);
    let actual_qty = qty.min(have);
    if actual_qty <= 0 {
        return make_result(false, "Item tidak ditemukan di tas.", false, "none", 0, 0, "", "");
    }

    inventory::consume_item(&mut inv, &item_id, actual_qty);
    let earned = unit_price * actual_qty;
    let mut player = state.player.lock().unwrap();
    player.gold += earned;

    let bonus_tag = if unit_price > base_price {
        format!(" (📈 Bonus Tren Pasar +{}%!)", market.sell_bonus_pct)
    } else {
        String::new()
    };
    make_result(
        true,
        format!("🪙 Terjual {}x item seharga +{} G!{}", actual_qty, earned, bonus_tag),
        false,
        "shop",
        player.x,
        player.y,
        &item_id,
        format!("+{} G", earned),
    )
}

/// Returns live Market Trend, Festival status, investable Businesses, & rental house passive income!
#[tauri::command]
pub fn get_business_portfolio(state: State<'_, GameState>) -> crate::game::economy::BusinessPortfolio {
    let day = state.clock.lock().unwrap().day;
    let market = crate::game::economy::get_daily_market(day);
    let player = state.player.lock().unwrap();
    let habitable_houses = state
        .buildings
        .lock()
        .unwrap()
        .iter()
        .filter(|b| b.is_habitable && b.phase >= 2)
        .count();
    let (biz_inc, rent_inc) = crate::game::economy::compute_daily_passive_income(&player.owned_businesses, habitable_houses);
    let mut sell_prices = std::collections::HashMap::new();
    let mut base_sell_prices = std::collections::HashMap::new();
    for item in inventory::get_all_items() {
        let base = inventory::get_sell_price(&item.item_id);
        if base > 0 {
            base_sell_prices.insert(item.item_id.clone(), base);
            let eff = crate::game::economy::effective_sell_price(&item.item_id, base, day);
            sell_prices.insert(item.item_id, eff);
        }
    }
    crate::game::economy::BusinessPortfolio {
        market,
        businesses: crate::game::economy::get_all_businesses(),
        owned_ids: player.owned_businesses.clone(),
        rented_houses: habitable_houses,
        daily_rental_income: rent_inc,
        total_daily_income: biz_inc + rent_inc,
        player_gold: player.gold,
        sell_prices,
        base_sell_prices,
    }
}

/// Invests in a business/rental stall for permanent daily passive income!
#[tauri::command]
pub fn invest_business(business_id: String, state: State<'_, GameState>) -> ActionResult {
    let defs = crate::game::economy::get_all_businesses();
    let Some(def) = defs.into_iter().find(|b| b.business_id == business_id) else {
        return make_result(false, "Bisnis tidak ditemukan.", false, "none", 0, 0, "", "");
    };
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    let mut player = state.player.lock().unwrap();
    if player.owned_businesses.contains(&business_id) {
        return make_result(false, format!("Kamu sudah memiliki {}!", def.name), false, "none", 0, 0, "", "");
    }
    let cost = if is_creative { 0 } else { def.cost };
    if player.gold < cost {
        return make_result(
            false,
            format!("Koin belum cukup! Butuh {} G untuk membuka {} (Koinmu: {} G).", cost, def.name, player.gold),
            false,
            "none",
            0,
            0,
            "",
            "",
        );
    }
    player.gold -= cost;
    player.owned_businesses.push(business_id);
    make_result(
        true,
        format!("🎉 {} resmi dibuka! Mulai besok pagi kamu mendapat pendapatan pasif +{} G / hari!", def.name, def.daily_income),
        false,
        "shop",
        player.x,
        player.y,
        "",
        format!("+{} G/hari!", def.daily_income),
    )
}

/// Sleep until 06:30 next morning (Stardew + Minecraft bed/campfire!):
/// Restores HP & Hunger, rolls new weather, grows crops (2x if raining!), and advances village simulation.
#[tauri::command]
pub fn sleep_until_morning(state: State<'_, GameState>) -> ActionResult {
    let new_weather = roll_daily_weather();
    let is_wet = new_weather == "rain" || new_weather == "storm";

    let (px, py, new_day) = {
        let mut clock = state.clock.lock().unwrap();
        clock.day += 1;
        clock.hour = 6.5;

        let mut player = state.player.lock().unwrap();
        player.health = player.max_health;
        player.hunger = (player.hunger + 60.0).min(player.max_hunger);
        (player.x, player.y, clock.day)
    };

    *state.weather.lock().unwrap() = new_weather.clone();

    // Grow watered crops overnight (rain automatically waters crops for the new morning!)
    {
        let mut entities = state.entities.lock().unwrap();
        advance_crops(&mut entities, is_wet);
        *state.world_version.lock().unwrap() += 1;
    }
    state.chunk_cache.lock().unwrap().clear();

    // Run daily village family & contractor building construction simulation
    let mut news = {
        let (seed, terrain) = {
            let world = state.world.lock().unwrap();
            (world.seed, world.terrain_type.clone())
        };
        let mut npcs = state.npcs.lock().unwrap();
        crate::game::npc::simulate_village_day(&mut npcs, seed, &terrain)
    };
    {
        let mut buildings = state.buildings.lock().unwrap();
        let b_news = crate::game::building::advance_contractor_sites(&mut buildings);
        news.extend(b_news);
    }

    let weather_label = match new_weather.as_str() {
        "rain" => "🌧️ Hujan (tanaman otomatis tersiram!)",
        "storm" => "⛈️ Hujan Deras (tanaman otomatis tersiram!)",
        "breeze" => "🌸 Angin Sakura Cerah",
        _ => "☀️ Cerah",
    };

    let extra = if news.is_empty() {
        String::new()
    } else {
        format!(" | {}", news.join(" "))
    };

    // Auto-save to SQLite when sleeping in bed (Stardew Valley style!)
    let saved_note = match crate::commands::save::save_game(state) {
        Ok(_) => " 💾 Progress tersimpan!",
        Err(_) => "",
    };

    make_result(
        true,
        format!("🌅 Selamat Pagi Hari {}! Cuaca: {}. Nyawa pulih penuh!{}{}", new_day, weather_label, saved_note, extra),
        true,
        "eat",
        px,
        py,
        "",
        format!("Hari {} 🌅", new_day),
    )
}

/// Uses the currently selected hotbar item (eat, fish, fight slime, open chest, chop, mine, water, till, plant, place).
/// Supports Stardew-Valley-style mouse tile aiming (`aim_x`, `aim_y`) with automatic character facing & 2-tile reach!
#[tauri::command]
pub fn use_equipped_item(
    aim_x: Option<i32>,
    aim_y: Option<i32>,
    state: State<'_, GameState>,
) -> ActionResult {
    let slot_idx = *state.selected_slot.lock().unwrap();
    let equipped = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx).and_then(|s| s.clone())
    };
    let item_id = equipped.as_ref().map(|s| s.item_id.as_str()).unwrap_or("");

    let px_py = {
        let p = state.player.lock().unwrap();
        (p.x, p.y)
    };

    // Eating food always works immediately regardless of where the mouse pointer is!
    if let Some(ref item) = equipped {
        if item.category == "food" {
            if let Some(def) = inventory::get_item_def(&item.item_id) {
                let mut player = state.player.lock().unwrap();
                let mut inv = state.inventory.lock().unwrap();
                if inventory::consume_from_slot(&mut inv, slot_idx) {
                    player.hunger = (player.hunger + def.hunger_restore).min(player.max_hunger);
                    player.health = (player.health + def.health_restore).min(player.max_health);
                    let cured_msg = if item_id == "herbal_medicine" && player.illness.is_some() {
                        player.illness = None;
                        " • 💊 Sakit sembuh total!"
                    } else {
                        ""
                    };
                    return make_result(
                        true,
                        format!(
                            "Mengonsumsi {}! (+{} Lapar, +{} Nyawa){}",
                            def.name, def.hunger_restore as i32, def.health_restore as i32, cured_msg
                        ),
                        false,
                        "eat",
                        px_py.0,
                        px_py.1,
                        item_id,
                        if !cured_msg.is_empty() { "💊 Sembuh!".into() } else { format!("+{} Lapar  +{} ♥", def.hunger_restore as i32, def.health_restore as i32) },
                    );
                }
            }
        }
    }

    let is_creative = state.game_mode.lock().unwrap().eq_ignore_ascii_case("creative");
    let max_reach = if is_creative { 6 } else { 2 };

    let (px, py, target_x, target_y, is_mouse_aim) = {
        let mut player = state.player.lock().unwrap();
        let px = player.x;
        let py = player.y;
        if let (Some(ax), Some(ay)) = (aim_x, aim_y) {
            let adx = ax - px;
            let ady = ay - py;
            if adx != 0 || ady != 0 {
                player.direction = if adx.abs() >= ady.abs() {
                    if adx > 0 { crate::models::player::Direction::East } else { crate::models::player::Direction::West }
                } else if ady > 0 {
                    crate::models::player::Direction::South
                } else {
                    crate::models::player::Direction::North
                };
            }
            if adx.abs() > max_reach || ady.abs() > max_reach {
                return make_result(
                    false,
                    "Dekati petak yang dituju terlebih dahulu (maksimal 2 petak dari karakter)!",
                    false,
                    "none",
                    ax,
                    ay,
                    item_id,
                    "Terlalu Jauh",
                );
            }
            (px, py, ax, ay, true)
        } else {
            let (dx, dy) = player.direction.to_delta();
            (px, py, px + dx, py + dy, false)
        }
    };

    // 0. Combat & Hunting vs Slimes & Wildlife Animals (Sword / Axe / Bare Hand)!
    let is_weapon = matches!(
        item_id,
        "wood_sword" | "stone_sword" | "iron_sword" | "wood_axe" | "stone_axe" | ""
    );
    if is_weapon {
        let dmg: f32 = match item_id {
            "iron_sword" => 38.0,
            "stone_sword" => 26.0,
            "wood_sword" => 18.0,
            "stone_axe" => 16.0,
            "wood_axe" => 12.0,
            _ => 8.0,
        };
        let bonus_loot = item_id == "stone_sword" || item_id == "iron_sword" || item_id == "stone_axe";
        let mut npcs = state.npcs.lock().unwrap();
        if let Some(a_idx) = npcs.iter().position(|n| {
            n.is_animal
                && (n.x - target_x).abs() + (n.y - target_y).abs() <= 1
        }) {
            npcs[a_idx].ensure_animal_hp();
            let sx = npcs[a_idx].x;
            let sy = npcs[a_idx].y;
            let is_slime = npcs[a_idx].definition_id.contains("slime");
            let species = npcs[a_idx].animal_species();
            let aname = npcs[a_idx].name.clone();
            let is_baby = npcs[a_idx].is_baby_animal;

            npcs[a_idx].animal_hp -= dmg;
            {
                let mut player = state.player.lock().unwrap();
                player.hunger = (player.hunger - 1.2).max(0.0);
            }

            if npcs[a_idx].animal_hp > 0.0 {
                // Animal survives hit -> Panic Flee AI!
                npcs[a_idx].flee_timer = 4.2;
                npcs[a_idx].in_love_timer = 0.0;
                npcs[a_idx].trigger_reaction("!", "Aduh!!", 2.0);
                let hp_left = npcs[a_idx].animal_hp.ceil() as i32;
                let hp_max = npcs[a_idx].animal_max_hp.ceil() as i32;
                return make_result(
                    true,
                    format!("⚔️ Menyerang {} (-{} HP • Sisa {}/{})", aname, dmg as i32, hp_left, hp_max),
                    false,
                    "combat",
                    sx,
                    sy,
                    item_id,
                    format!("-{} HP", dmg as i32),
                );
            }

            // Defeated! Drop species-appropriate meat, leather, wool, feather or slime gel!
            npcs.remove(a_idx);
            let mut inv = state.inventory.lock().unwrap();
            let (msg, pop) = if is_slime {
                let gel_qty = if bonus_loot { 3 } else { 2 };
                let gold_drop = if bonus_loot { 35 } else { 25 };
                inventory::add_item(&mut inv, "slime_gel", gel_qty);
                let mut player = state.player.lock().unwrap();
                player.gold += gold_drop;
                (
                    format!("⚔️ Slime dikalahkan! +{} Gel Slime  +{} G", gel_qty, gold_drop),
                    format!("+{} Gel +{} G", gel_qty, gold_drop),
                )
            } else if is_baby {
                (
                    format!("⚔️ {} dikalahkan (anak hewan tidak menjatuhkan loot).", aname),
                    "Tumbang".to_string(),
                )
            } else {
                match species {
                    "cow" => {
                        let meat = if bonus_loot { 3 } else { 2 };
                        let hide = if bonus_loot { 2 } else { 1 };
                        inventory::add_item(&mut inv, "raw_beef", meat);
                        inventory::add_item(&mut inv, "leather", hide);
                        (
                            format!("🥩 Berburu {} berhasil! +{} Daging Sapi  +{} Kulit Hewan", aname, meat, hide),
                            format!("+{} Daging +{} Kulit", meat, hide),
                        )
                    }
                    "sheep" => {
                        let meat = if bonus_loot { 2 } else { 1 };
                        let wool = if bonus_loot { 2 } else { 1 };
                        inventory::add_item(&mut inv, "raw_mutton", meat);
                        inventory::add_item(&mut inv, "wool", wool);
                        (
                            format!("🥩 Berburu {} berhasil! +{} Daging Domba  +{} Wol Domba", aname, meat, wool),
                            format!("+{} Daging +{} Wol", meat, wool),
                        )
                    }
                    "chicken" => {
                        let meat = if bonus_loot { 2 } else { 1 };
                        let feath = if bonus_loot { 2 } else { 1 };
                        inventory::add_item(&mut inv, "raw_chicken", meat);
                        inventory::add_item(&mut inv, "feather", feath);
                        (
                            format!("🍗 Berburu {} berhasil! +{} Daging Ayam  +{} Bulu Ayam", aname, meat, feath),
                            format!("+{} Ayam +{} Bulu", meat, feath),
                        )
                    }
                    "horse" => {
                        let hide = if bonus_loot { 3 } else { 2 };
                        inventory::add_item(&mut inv, "leather", hide);
                        inventory::add_item(&mut inv, "raw_beef", 1);
                        (
                            format!("🥩 Berburu {} berhasil! +{} Kulit Hewan  +1 Daging", aname, hide),
                            format!("+{} Kulit +1 Daging", hide),
                        )
                    }
                    _ => {
                        // Rabbit
                        inventory::add_item(&mut inv, "raw_chicken", 1);
                        inventory::add_item(&mut inv, "leather", 1);
                        (
                            format!("🍗 Berburu {} berhasil! +1 Daging  +1 Kulit Hewan", aname),
                            "+1 Daging +1 Kulit".to_string(),
                        )
                    }
                }
            };

            return make_result(
                true,
                msg,
                false,
                "combat",
                sx,
                sy,
                item_id,
                pop,
            );
        }
    }

    // 0.5. Fishing Rod facing Water / DeepWater!
    if item_id == "fishing_rod" {
        let tile = state.get_tile_at(target_x, target_y);
        if tile == TileType::Water || tile == TileType::DeepWater {
            let mut rng = rand::thread_rng();
            let roll: f32 = rng.gen();
            let mut inv = state.inventory.lock().unwrap();
            let mut player = state.player.lock().unwrap();
            player.hunger = (player.hunger - 1.5).max(0.0);

            if roll < 0.08 {
                player.gold += 100;
                inventory::add_item(&mut inv, "iron_ore", 2);
                return make_result(
                    true,
                    "🎣 JACKPOT! Peti Harta Karun Tenggelam! +100 G + 2 Biji Besi!",
                    false,
                    "fish",
                    target_x,
                    target_y,
                    item_id,
                    "🎁 +100 G  +2 Besi!",
                );
            } else if roll < 0.22 {
                inventory::add_item(&mut inv, "fish_golden_koi", 1);
                return make_result(
                    true,
                    "🎣 Luar biasa! Dapat Ikan Emas Langka (jual 180 G)!",
                    false,
                    "fish",
                    target_x,
                    target_y,
                    item_id,
                    "🐟 +1 Ikan Emas!",
                );
            } else if roll < 0.55 {
                inventory::add_item(&mut inv, "fish_salmon", 1);
                return make_result(
                    true,
                    "🎣 Berhasil memancing 1 Ikan Salmon!",
                    false,
                    "fish",
                    target_x,
                    target_y,
                    item_id,
                    "🐟 +1 Salmon",
                );
            } else {
                inventory::add_item(&mut inv, "fish_carp", 1);
                return make_result(
                    true,
                    "🎣 Berhasil memancing 1 Ikan Mas!",
                    false,
                    "fish",
                    target_x,
                    target_y,
                    item_id,
                    "🐟 +1 Ikan Mas",
                );
            }
        }
        return make_result(
            false,
            "Hadap ke tepi air (danau/sungai) untuk memancing!",
            false,
            "swing",
            target_x,
            target_y,
            item_id,
            "",
        );
    }

    // 1. Check entity at facing tile (or giant tree's right trunk tile, or walkable flora under player's feet!)
    //    Uses O(1) local 16x16 chunk lookup instead of scanning the entire world!
    {
        let mut nearby = state.get_entities_near(target_x, target_y);
        if target_x / 16 != px / 16 || target_y / 16 != py / 16 {
            nearby.extend(state.get_entities_near(px, py));
        }

        let found = nearby
            .iter()
            .find(|e| {
                (e.x == target_x && e.y == target_y)
                    || (e.definition_id.contains("giant") && e.x + 1 == target_x && e.y == target_y)
            })
            .or_else(|| {
                if is_mouse_aim {
                    None
                } else {
                    nearby.iter().find(|e| {
                        e.x == px
                            && e.y == py
                            && (e.definition_id.contains("flower")
                                || e.definition_id.contains("mushroom")
                                || e.definition_id.contains("fern")
                                || e.definition_id.contains("crop"))
                    })
                }
            })
            .cloned();

        let remove_ent = |ent_id: &str, ex: i32, ey: i32| {
            state.removed_entity_ids.lock().unwrap().insert(ent_id.to_string());
            state.entities.lock().unwrap().retain(|e| e.entity_id != ent_id);
            state.invalidate_chunk_at(ex, ey);
        };

        if let Some(target_ent) = found {
            let def_id = target_ent.definition_id.clone();
            let ent_id = target_ent.entity_id.clone();
            let ex = target_ent.x;
            let ey = target_ent.y;

            // Chop trees, stumps, tall bamboo stalks, or desert cacti with Axe (O(1) delta!)
            if def_id.contains("tree") || def_id.contains("stump") || def_id.contains("bamboo") || def_id.contains("cactus") {
                if item_id == "wood_axe" || item_id == "stone_axe" {
                    remove_ent(&ent_id, ex, ey);
                    let is_giant = def_id.contains("giant");
                    let is_apple = def_id.contains("apple");
                    let is_stump = def_id.contains("stump");

                    let base_wood = if is_giant { 7 } else if is_stump { 2 } else { 3 };
                    let wood_qty = if item_id == "stone_axe" { base_wood + 2 } else { base_wood };

                    let mut inv = state.inventory.lock().unwrap();
                    inventory::add_item(&mut inv, "wood", wood_qty);

                    let mut rng = rand::thread_rng();
                    let apple_qty = if is_apple || is_giant { 2 } else if !is_stump && rng.gen_bool(0.4) { 1 } else { 0 };
                    if apple_qty > 0 {
                        inventory::add_item(&mut inv, "apple", apple_qty);
                    }

                    let mut player = state.player.lock().unwrap();
                    player.hunger = (player.hunger - if is_giant { 3.5 } else { 2.0 }).max(0.0);

                    let popup = if apple_qty > 0 {
                        format!("+{} Kayu  +{} Apel", wood_qty, apple_qty)
                    } else {
                        format!("+{} Kayu", wood_qty)
                    };
                    let mut res = make_result(true, format!("Tebang berhasil! {}", popup), true, "chop", ex, ey, item_id, popup);
                    res.removed_entity_id = Some(ent_id);
                    return res;
                } else {
                    return make_result(false, "Gunakan Kapak (slot 1) untuk menebang pohon!", false, "swing", ex, ey, item_id, "");
                }
            }

            // Fill/remove a player-dug Mine Shaft when Left-Clicked with a Pickaxe
            if def_id.contains("mine_shaft") && item_id.contains("pickaxe") {
                remove_ent(&ent_id, ex, ey);
                let mut res = make_result(
                    true,
                    "⛏️ Lubang Tambang ditutup kembali menjadi tanah rata.",
                    true,
                    "mine",
                    ex,
                    ey,
                    item_id,
                    "Lubang Ditutup",
                );
                res.removed_entity_id = Some(ent_id);
                return res;
            }

            // Mine iron ore vein or boulder with Pickaxe (O(1) delta + realistic tool tier progression!)
            if def_id.contains("rock") || def_id.contains("boulder") || def_id.contains("iron") {
                if item_id.contains("pickaxe") {
                    let is_iron = def_id.contains("iron");
                    if is_iron && item_id == "wood_pickaxe" && !is_creative {
                        return make_result(
                            false,
                            "⛏️ Biji Besi terlalu keras untuk Beliung Kayu! Tambang batu biasa dulu lalu buat Beliung Batu di menu [E].",
                            false,
                            "swing",
                            ex,
                            ey,
                            item_id,
                            "Butuh Beliung Batu!",
                        );
                    }
                    remove_ent(&ent_id, ex, ey);
                    let pick_tier: i32 = match item_id {
                        "diamond_pickaxe" => 4,
                        "gold_pickaxe" => 3,
                        "iron_pickaxe" => 2,
                        "stone_pickaxe" => 1,
                        _ => 0,
                    };
                    let stone_qty = 2 + pick_tier;
                    let mut inv = state.inventory.lock().unwrap();
                    inventory::add_item(&mut inv, "stone", stone_qty);

                    let mut rng = rand::thread_rng();
                    let coal_qty = if !is_iron && rng.gen_bool(0.35) { 1 } else { 0 };
                    let iron_qty = if is_iron {
                        1 + pick_tier
                    } else if pick_tier >= 1 && rng.gen_bool(0.35) {
                        1
                    } else {
                        0
                    };
                    if coal_qty > 0 {
                        inventory::add_item(&mut inv, "coal", coal_qty);
                    }
                    if iron_qty > 0 {
                        inventory::add_item(&mut inv, "iron_ore", iron_qty);
                    }

                    let mut player = state.player.lock().unwrap();
                    player.hunger = (player.hunger - 2.2).max(0.0);

                    let mut parts = vec![format!("+{} Batu", stone_qty)];
                    if coal_qty > 0 { parts.push(format!("+{} Bara", coal_qty)); }
                    if iron_qty > 0 { parts.push(format!("+{} Besi", iron_qty)); }
                    let popup = parts.join("  ");
                    let mut res = make_result(true, format!("⛏️ Tambang berhasil! {}", popup), true, "mine", ex, ey, item_id, popup);
                    res.removed_entity_id = Some(ent_id);
                    return res;
                } else {
                    return make_result(false, "Gunakan Beliung (slot 2) untuk menambang batu!", false, "swing", ex, ey, item_id, "");
                }
            }

            // Harvest berry bush (O(1) delta!)
            if def_id.contains("bush") {
                remove_ent(&ent_id, ex, ey);
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, "berry", 3);
                let mut res = make_result(true, "Panen semak beri! +3 Beri Segar", true, "harvest", ex, ey, item_id, "+3 Beri Segar");
                res.removed_entity_id = Some(ent_id);
                return res;
            }

            // Pick wildflowers / ferns (O(1) delta!)
            if def_id.contains("flower") || def_id.contains("fern") {
                remove_ent(&ent_id, ex, ey);
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, "flower", 1);
                inventory::add_item(&mut inv, "wheat_seed", 1);
                let mut res = make_result(true, "Petik tanaman liar! +1 Bunga +1 Benih", true, "harvest", ex, ey, item_id, "+1 Bunga  +1 Benih");
                res.removed_entity_id = Some(ent_id);
                return res;
            }

            if def_id.contains("mushroom") {
                remove_ent(&ent_id, ex, ey);
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, "berry", 2);
                let mut res = make_result(true, "Ambil jamur hutan! +2 Beri Segar", true, "harvest", ex, ey, item_id, "+2 Bahan Segar");
                res.removed_entity_id = Some(ent_id);
                return res;
            }

            // Open Hidden Exploration Treasure Chest (O(1) delta!)
            if def_id.contains("chest") {
                remove_ent(&ent_id, ex, ey);
                let mut rng = rand::thread_rng();
                let gold = rng.gen_range(65..=140);
                {
                    let mut player = state.player.lock().unwrap();
                    player.gold += gold;
                }
                {
                    let mut inv = state.inventory.lock().unwrap();
                    inventory::add_item(&mut inv, "iron_ore", 2);
                    inventory::add_item(&mut inv, "strawberry_seed", 2);
                }
                let mut res = make_result(
                    true,
                    format!("🎁 Peti Harta Karun terbuka! +{} G, +2 Biji Besi, +2 Benih Stroberi!", gold),
                    true,
                    "chest",
                    ex,
                    ey,
                    item_id,
                    format!("🎁 +{} G  +2 Besi!", gold),
                );
                res.removed_entity_id = Some(ent_id);
                return res;
            }

            // A. Harvest Ripe Crop (`stage_2`) ALWAYS takes top priority (even if holding Watering Can, Fertilizer, or Seed — Stardew style!),
            //    while unripe crops can be watered, fertilized, or safely protected from accidental uprooting!
            if def_id.contains("crop") {
                let st = target_ent.state.clone();
                let is_ripe = st.contains('2');
                let is_clear_tool = item_id == "wood_hoe" || item_id.contains("pickaxe");

                let (crop_id, seed_id, crop_label, emoji, regrows) = if def_id.contains("coffee") {
                    ("coffee_bean", "coffee_seed", "Biji Kopi Premium", "☕", true)
                } else if def_id.contains("corn") {
                    ("corn", "corn_seed", "Jagung Emas", "🌽", true)
                } else if def_id.contains("strawberry") {
                    ("strawberry", "strawberry_seed", "Stroberi Manis", "🍓", true)
                } else if def_id.contains("blueberry") {
                    ("blueberry", "blueberry_seed", "Bluberi Hutan", "🫐", true)
                } else if def_id.contains("grape") {
                    ("grape", "grape_seed", "Anggur Ungu", "🍇", true)
                } else if def_id.contains("tomato") {
                    ("tomato", "tomato_seed", "Tomat Segar", "🍅", true)
                } else if def_id.contains("eggplant") {
                    ("eggplant", "eggplant_seed", "Terong Ungu", "🍆", true)
                } else if def_id.contains("chili") {
                    ("chili", "chili_seed", "Cabai Merah Pedas", "🌶️", true)
                } else if def_id.contains("watermelon") {
                    ("watermelon", "watermelon_seed", "Semangka Manis", "🍉", false)
                } else if def_id.contains("pumpkin") {
                    ("pumpkin", "pumpkin_seed", "Labu Panen", "🎃", false)
                } else if def_id.contains("cabbage") {
                    ("cabbage", "cabbage_seed", "Kubis Segar", "🥬", false)
                } else if def_id.contains("carrot") {
                    ("carrot", "carrot_seed", "Wortel Manis", "🥕", false)
                } else {
                    ("wheat", "wheat_seed", "Gandum Panen", "🌾", false)
                };

                if is_ripe {
                    let mut rng = rand::thread_rng();
                    let harvest_qty = if crop_id == "pumpkin" || crop_id == "watermelon" {
                        1 + usize::from(rng.gen_bool(0.45)) as i32
                    } else if crop_id == "blueberry" || crop_id == "chili" {
                        3 + usize::from(rng.gen_bool(0.35)) as i32
                    } else {
                        2 + usize::from(rng.gen_bool(0.35)) as i32
                    };
                    let is_raining = {
                        let w = state.weather.lock().unwrap();
                        *w == "rain" || *w == "storm"
                    };

                    let mut inv = state.inventory.lock().unwrap();
                    inventory::add_item(&mut inv, crop_id, harvest_qty);

                    if regrows {
                        let mut updated = target_ent.clone();
                        updated.state = if is_raining { "stage_1_wet".into() } else { "stage_1_dry".into() };
                        {
                            let mut extras = state.entities.lock().unwrap();
                            if let Some(pos) = extras.iter().position(|e| e.entity_id == updated.entity_id) {
                                extras[pos] = updated.clone();
                            } else {
                                extras.push(updated.clone());
                            }
                        }
                        state.invalidate_chunk_at(ex, ey);
                        let mut res = make_result(
                            true,
                            format!("{} Panen +{} {}! Tanaman tetap hidup & akan berbuah lagi setelah disiram! (Jual di Koperasi Desa)", emoji, harvest_qty, crop_label),
                            true,
                            "harvest",
                            ex,
                            ey,
                            item_id,
                            format!("+{} {} {}", harvest_qty, crop_label, emoji),
                        );
                        res.updated_entity = Some(updated);
                        return res;
                    } else {
                        remove_ent(&ent_id, ex, ey);
                        let seed_drop = if crop_id == "wheat" { 2 } else { 1 };
                        inventory::add_item(&mut inv, seed_id, seed_drop);
                        let mut res = make_result(
                            true,
                            format!("{} Panen +{} {} & +{} Benih! Jual hasil panenmu di Koperasi Desa!", emoji, harvest_qty, crop_label, seed_drop),
                            true,
                            "harvest",
                            ex,
                            ey,
                            item_id,
                            format!("+{} {} {}", harvest_qty, crop_label, emoji),
                        );
                        res.removed_entity_id = Some(ent_id);
                        return res;
                    }
                }

                // Unripe crop + Watering Can -> moisten soil (`_dry -> _wet`)
                if item_id == "watering_can" {
                    if st.contains("wet") {
                        return make_result(true, "💧 Tanah tanaman ini sudah basah & subur! Pakai Pupuk Kompos jika ingin langsung tumbuh.", false, "water", ex, ey, item_id, "💧 Sudah Basah");
                    }
                    let mut updated = target_ent.clone();
                    let stage_num = if st.contains('1') { 1 } else { 0 };
                    updated.state = format!("stage_{}_wet", stage_num);
                    {
                        let mut extras = state.entities.lock().unwrap();
                        if let Some(pos) = extras.iter().position(|e| e.entity_id == updated.entity_id) {
                            extras[pos] = updated.clone();
                        } else {
                            extras.push(updated.clone());
                        }
                    }
                    state.invalidate_chunk_at(ex, ey);
                    let mut res = make_result(true, "💧 Tanah disiram hingga basah & subur! Tanaman akan tumbuh setiap pagi / siang.", true, "water", ex, ey, item_id, "💧 Tanah Subur!");
                    res.updated_entity = Some(updated);
                    return res;
                }

                // Unripe crop + Organic Compost Fertilizer -> instant +1 stage!
                if item_id == "fertilizer" {
                    let mut inv = state.inventory.lock().unwrap();
                    if inventory::consume_from_slot(&mut inv, slot_idx) {
                        let mut updated = target_ent.clone();
                        updated.state = if st.contains('1') { "stage_2".into() } else { "stage_1_wet".into() };
                        let now_ripe = updated.state == "stage_2";
                        {
                            let mut extras = state.entities.lock().unwrap();
                            if let Some(pos) = extras.iter().position(|e| e.entity_id == updated.entity_id) {
                                extras[pos] = updated.clone();
                            } else {
                                extras.push(updated.clone());
                            }
                        }
                        state.invalidate_chunk_at(ex, ey);
                        let msg = if now_ripe {
                            "🌱✨ Pupuk Kompos bekerja! Tanaman langsung MATANG & siap dipanen!"
                        } else {
                            "🌱✨ Pupuk Kompos diserap tanah! Tanaman melompat ke Tahap Tunas Besar!"
                        };
                        let mut res = make_result(true, msg, true, "plant", ex, ey, item_id, if now_ripe { "✨ Matang!" } else { "🌱 +1 Tahap!" });
                        res.updated_entity = Some(updated);
                        return res;
                    }
                }

                if !is_clear_tool {
                    let st_num = if st.contains('1') { 2 } else { 1 };
                    let wet_note = if st.contains("wet") {
                        "Tanah sudah basah — tunggu tumbuh atau beri Pupuk Kompos!"
                    } else {
                        "Siram dengan Penyiram Air [Slot 6] atau beri Pupuk Kompos!"
                    };
                    return make_result(
                        false,
                        format!("🌱 {} masih tumbuh (Tahap {}/3). {} (Gunakan Cangkul/Beliung jika ingin mencabut)", crop_label, st_num, wet_note),
                        false,
                        "none",
                        ex,
                        ey,
                        item_id,
                        "🌱 Belum Matang",
                    );
                }

                // Deliberate clear with Hoe/Pickaxe -> refund 1 seed
                remove_ent(&ent_id, ex, ey);
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, seed_id, 1);
                let mut res = make_result(true, "Tunas dicabut dengan alat (+1 benih dikembalikan).", true, "harvest", ex, ey, item_id, "+1 Benih");
                res.removed_entity_id = Some(ent_id);
                return res;
            }
        }
    }

    // 1.5. Pickaxe -> Mine Mountains directly in Overworld (requires Stone+ Pickaxe; can uncover a Cave Entrance!)
    if item_id.contains("pickaxe") {
        if matches!(state.get_tile_at(target_x, target_y), TileType::Stone | TileType::RedCliff) {
            if item_id == "wood_pickaxe" && !is_creative {
                return make_result(
                    false,
                    "⛏️ Tebing Gunung terlalu keras untuk Beliung Kayu! Buat Beliung Batu di menu [E], atau masuk lewat Pintu Gua Tambang di utara desa!",
                    false,
                    "swing",
                    target_x,
                    target_y,
                    item_id,
                    "Butuh Beliung Batu!",
                );
            }
            state.tile_overrides.lock().unwrap().insert((target_x, target_y), TileType::Dirt as i32);
            state.invalidate_chunk_at(target_x, target_y);
            let bonus: i32 = match item_id {
                "diamond_pickaxe" => 4,
                "gold_pickaxe" => 3,
                "iron_pickaxe" => 2,
                "stone_pickaxe" => 1,
                _ => 0,
            };
            let stone_qty = 3 + bonus;
            let mut rng = rand::thread_rng();
            let coal_qty = if rng.gen_bool(0.55) { 1 + bonus / 2 } else { 0 };
            let iron_qty = if rng.gen_bool(0.40) { 1 + bonus / 2 } else { 0 };
            {
                let mut inv = state.inventory.lock().unwrap();
                inventory::add_item(&mut inv, "stone", stone_qty);
                if coal_qty > 0 { inventory::add_item(&mut inv, "coal", coal_qty); }
                if iron_qty > 0 { inventory::add_item(&mut inv, "iron_ore", iron_qty); }
            }
            {
                let mut player = state.player.lock().unwrap();
                player.hunger = (player.hunger - 2.2).max(0.0);
            }
            let mut parts = vec![format!("+{} Batu", stone_qty)];
            if coal_qty > 0 { parts.push(format!("+{} Bara", coal_qty)); }
            if iron_qty > 0 { parts.push(format!("+{} Besi", iron_qty)); }
            let joined = parts.join(" ");
            let mut res = make_result(
                true,
                format!("⛰️ Gunung berhasil ditambang & diratakan! {} (Klik Kanan pakai Beliung untuk menggali Lubang Tambang!)", joined),
                true,
                "mine",
                target_x,
                target_y,
                item_id,
                joined,
            );
            res.changed_tile = Some((target_x, target_y, TileType::Dirt as i32));
            return res;
        }
        // Stardew QOL: Pickaxe on empty tilled Dirt restores it cleanly to Grass!
        if state.get_tile_at(target_x, target_y) == TileType::Dirt {
            state.tile_overrides.lock().unwrap().insert((target_x, target_y), TileType::Grass as i32);
            state.invalidate_chunk_at(target_x, target_y);
            let mut res = make_result(
                true,
                "Petak tanah kebun dirapikan kembali menjadi rumput.",
                true,
                "till",
                target_x,
                target_y,
                item_id,
                "Dirapikan",
            );
            res.changed_tile = Some((target_x, target_y, TileType::Grass as i32));
            return res;
        }
    }

    // 2. Hoe -> till Grass into Dirt farmland (O(1) tile delta! Supports clicked tile OR tile under feet on keyboard)
    if item_id == "wood_hoe" {
        let till_target = if state.get_tile_at(target_x, target_y).is_tillable() {
            Some((target_x, target_y))
        } else if !is_mouse_aim && state.get_tile_at(px, py).is_tillable() {
            Some((px, py))
        } else {
            None
        };
        if let Some((tx, ty)) = till_target {
            let blocked_by_ent = {
                let ch = state.get_or_generate_chunk(tx.div_euclid(16), ty.div_euclid(16));
                ch.entities.iter().any(|e| e.x == tx && e.y == ty)
            };
            if blocked_by_ent {
                return make_result(false, "Bersihkan objek di petak ini terlebih dahulu sebelum mencangkul!", false, "none", tx, ty, item_id, "Terhalang");
            }
            state.tile_overrides.lock().unwrap().insert((tx, ty), TileType::Dirt as i32);
            state.invalidate_chunk_at(tx, ty);
            let mut player = state.player.lock().unwrap();
            player.hunger = (player.hunger - 1.5).max(0.0);
            let mut res = make_result(true, "Tanah berhasil dicangkul! Sekarang arahkan Benih ke petak ini.", true, "till", tx, ty, item_id, "Tanah Siap Tanam!");
            res.changed_tile = Some((tx, ty, TileType::Dirt as i32));
            return res;
        }
        return make_result(false, "Arahkan pointer ke petak rumput hijau (penanda hijau) untuk mencangkul.", false, "swing", target_x, target_y, item_id, "");
    }

    // 3. All 13 Crop Seeds -> plant on Dirt tile (O(1) entity add delta! Supports clicked Dirt tile OR Dirt tile under feet!)
    if matches!(
        item_id,
        "wheat_seed"
            | "carrot_seed"
            | "cabbage_seed"
            | "tomato_seed"
            | "chili_seed"
            | "eggplant_seed"
            | "strawberry_seed"
            | "blueberry_seed"
            | "corn_seed"
            | "grape_seed"
            | "watermelon_seed"
            | "pumpkin_seed"
            | "coffee_seed"
    ) {
        let plant_target = if state.get_tile_at(target_x, target_y) == TileType::Dirt {
            Some((target_x, target_y))
        } else if !is_mouse_aim && state.get_tile_at(px, py) == TileType::Dirt {
            Some((px, py))
        } else {
            None
        };
        if let Some((tx, ty)) = plant_target {
            // Prevent overwriting an existing crop or entity on the same dirt tile!
            let occupied = {
                let cx = tx.div_euclid(16);
                let cy = ty.div_euclid(16);
                let ch = state.get_or_generate_chunk(cx, cy);
                ch.entities.iter().any(|e| e.x == tx && e.y == ty)
            };
            if occupied {
                return make_result(false, "Petak tanah ini sudah ada tanamannya!", false, "none", tx, ty, item_id, "Sudah Ditanami");
            }

            let mut inv = state.inventory.lock().unwrap();
            if inventory::consume_from_slot(&mut inv, slot_idx) {
                let (def_id, label) = match item_id {
                    "carrot_seed" => ("vegetation.crop.carrot", "Benih Wortel Manis"),
                    "cabbage_seed" => ("vegetation.crop.cabbage", "Benih Kubis Segar"),
                    "tomato_seed" => ("vegetation.crop.tomato", "Benih Tomat Segar"),
                    "chili_seed" => ("vegetation.crop.chili", "Benih Cabai Merah"),
                    "eggplant_seed" => ("vegetation.crop.eggplant", "Benih Terong Ungu"),
                    "strawberry_seed" => ("vegetation.crop.strawberry", "Benih Stroberi"),
                    "blueberry_seed" => ("vegetation.crop.blueberry", "Benih Bluberi"),
                    "corn_seed" => ("vegetation.crop.corn", "Benih Jagung Emas"),
                    "grape_seed" => ("vegetation.crop.grape", "Benih Anggur Ungu"),
                    "watermelon_seed" => ("vegetation.crop.watermelon", "Benih Semangka"),
                    "pumpkin_seed" => ("vegetation.crop.pumpkin", "Benih Labu Panen"),
                    "coffee_seed" => ("vegetation.crop.coffee", "Benih Kopi Pinus"),
                    _ => ("vegetation.crop.wheat", "Benih Gandum"),
                };
                let is_raining = {
                    let w = state.weather.lock().unwrap();
                    *w == "rain" || *w == "storm"
                };
                let ent_id = format!("crop_{}_{}", tx, ty);
                let new_ent = EntityInstance {
                    entity_id: ent_id.clone(),
                    definition_id: def_id.into(),
                    x: tx,
                    y: ty,
                    state: if is_raining { "stage_0_wet".into() } else { "stage_0_dry".into() },
                    persistent: true,
                };
                state.removed_entity_ids.lock().unwrap().remove(&ent_id);
                {
                    let mut entities = state.entities.lock().unwrap();
                    entities.retain(|e| e.entity_id != ent_id);
                    entities.push(new_ent.clone());
                }
                state.invalidate_chunk_at(tx, ty);
                let hint = if is_raining {
                    format!("{} ditanam & otomatis tersiram air hujan! 🌧️", label)
                } else {
                    format!("{} ditanam! Siram dengan Penyiram Air [Slot 6] agar tanah subur.", label)
                };
                let mut res = make_result(
                    true,
                    hint,
                    true,
                    "plant",
                    tx,
                    ty,
                    item_id,
                    "🌱 Ditanam!",
                );
                res.added_entity = Some(new_ent);
                return res;
            }
        }
        return make_result(false, "Cangkul petak rumput dulu pakai Cangkul [Slot 3] sampai cokelat (penanda hijau), baru tanam benih!", false, "swing", target_x, target_y, item_id, "Cangkul Dulu!");
    }

    // 4. Placeable items (Fence / Torch / Campfire) (O(1) entity add delta!)
    if item_id == "fence" || item_id == "torch" || item_id == "campfire" {
        if (item_id == "fence" || item_id == "campfire") && target_x == px && target_y == py {
            return make_result(false, "Arahkan ke petak di sebelahmu agar tidak terkurung objek sendiri!", false, "none", target_x, target_y, item_id, "Geser 1 Petak");
        }
        let occupied = {
            let ch = state.get_or_generate_chunk(target_x.div_euclid(16), target_y.div_euclid(16));
            ch.entities.iter().any(|e| e.x == target_x && e.y == target_y)
        };
        if !occupied && state.get_tile_at(target_x, target_y).is_walkable() {
            let mut inv = state.inventory.lock().unwrap();
            if inventory::consume_from_slot(&mut inv, slot_idx) {
                let def_id = match item_id {
                    "fence" => "structure.fence.wood",
                    "campfire" => "structure.campfire.lit",
                    _ => "structure.torch.wood",
                };
                let label = match item_id {
                    "fence" => "Pagar Kayu",
                    "campfire" => "Api Unggun",
                    _ => "Obor",
                };
                let ent_id = format!("placed_{}_{}_{}", item_id, target_x, target_y);
                let new_ent = EntityInstance {
                    entity_id: ent_id.clone(),
                    definition_id: def_id.into(),
                    x: target_x,
                    y: target_y,
                    state: "placed".into(),
                    persistent: true,
                };
                state.removed_entity_ids.lock().unwrap().remove(&ent_id);
                {
                    let mut entities = state.entities.lock().unwrap();
                    entities.retain(|e| e.entity_id != ent_id);
                    entities.push(new_ent.clone());
                }
                state.invalidate_chunk_at(target_x, target_y);
                let mut res = make_result(
                    true,
                    format!("Memasang {}!", label),
                    true,
                    "place",
                    target_x,
                    target_y,
                    item_id,
                    "Terpasang!",
                );
                res.added_entity = Some(new_ent);
                return res;
            }
        }
    }

    // Still play tool swing animation even when swinging in open air (authentic Stardew/Minecraft feel!)
    make_result(false, "", false, "swing", target_x, target_y, item_id, "")
}

/// Digs a player-created Mine Shaft (`structure.mine_shaft`) into Grass, Dirt, Sand, or Stone
/// so players can mine straight down into the underground cavern anywhere they choose (Minecraft style!).
#[tauri::command]
pub fn dig_mine_shaft(
    aim_x: Option<i32>,
    aim_y: Option<i32>,
    state: State<'_, GameState>,
) -> ActionResult {
    let slot_idx = *state.selected_slot.lock().unwrap();
    let equipped_id = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx)
            .and_then(|s| s.as_ref().map(|i| i.item_id.clone()))
            .unwrap_or_default()
    };
    let is_creative = *state.game_mode.lock().unwrap() == "creative";
    if !is_creative && !equipped_id.contains("pickaxe") {
        return make_result(
            false,
            "⛏️ Pegang Beliung (Slot 2) lalu Klik Kanan di tanah/batu untuk menggali Lubang Tambang!",
            false,
            "none",
            0,
            0,
            &equipped_id,
            "Butuh Beliung!",
        );
    }

    let (px, py, dx, dy) = {
        let p = state.player.lock().unwrap();
        let (dx, dy) = p.direction.to_delta();
        (p.x, p.y, dx, dy)
    };
    let max_reach = if is_creative { 6 } else { 2 };
    let (tx, ty) = match (aim_x, aim_y) {
        (Some(ax), Some(ay)) if (ax - px).abs() <= max_reach && (ay - py).abs() <= max_reach => (ax, ay),
        _ => (px + dx, py + dy),
    };

    let tile = state.get_tile_at(tx, ty);
    let can_dig = tile.is_walkable() || matches!(tile, TileType::Stone | TileType::RedCliff);
    if !can_dig {
        return make_result(
            false,
            "⛏️ Tidak bisa menggali lubang tambang di air atau tebing curam ini!",
            false,
            "swing",
            tx,
            ty,
            &equipped_id,
            "Tidak Bisa Digali",
        );
    }

    let occupied = {
        let ch = state.get_or_generate_chunk(tx.div_euclid(16), ty.div_euclid(16));
        ch.entities.iter().any(|e| e.x == tx && e.y == ty)
    };
    if occupied {
        return make_result(
            false,
            "⛏️ Petak ini terhalang objek! Pilih petak tanah/rumput/batu kosong.",
            false,
            "none",
            tx,
            ty,
            &equipped_id,
            "Petak Terisi",
        );
    }

    if matches!(tile, TileType::Stone | TileType::RedCliff) {
        state.tile_overrides.lock().unwrap().insert((tx, ty), TileType::Dirt as i32);
    }
    let ent_id = format!("mine_shaft_{}_{}", tx, ty);
    let new_ent = EntityInstance {
        entity_id: ent_id.clone(),
        definition_id: "structure.mine_shaft".into(),
        x: tx,
        y: ty,
        state: "Lubang Tambang".into(),
        persistent: true,
    };
    state.removed_entity_ids.lock().unwrap().remove(&ent_id);
    {
        let mut ents = state.entities.lock().unwrap();
        ents.retain(|e| e.entity_id != ent_id);
        ents.push(new_ent.clone());
    }
    state.invalidate_chunk_at(tx, ty);
    *state.world_version.lock().unwrap() += 1;

    if !is_creative {
        let mut p = state.player.lock().unwrap();
        p.hunger = (p.hunger - 2.0).max(0.0);
    }

    let mut res = make_result(
        true,
        "🕳️ Lubang Tambang berhasil digali! Jalan masuk ke lubang untuk turun ke Gua Tambang (Klik Kiri pakai Beliung untuk menutupnya).",
        true,
        "mine",
        tx,
        ty,
        &equipped_id,
        "🕳️ Lubang Tambang!",
    );
    res.added_entity = Some(new_ent);
    res
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_mature_farming_watering_and_growth_cycle() {
        let mut ents = vec![
            EntityInstance {
                entity_id: "crop_carrot_0_0".into(),
                definition_id: "resource.crop.carrot".into(),
                x: 2,
                y: 2,
                state: "stage_0_dry".into(),
                persistent: true,
            },
            EntityInstance {
                entity_id: "crop_tomato_1_0".into(),
                definition_id: "resource.crop.tomato".into(),
                x: 3,
                y: 2,
                state: "stage_0_wet".into(),
                persistent: true,
            },
        ];

        // Dry crop without rain or flowers does NOT grow overnight; watered crop grows to stage_1_dry!
        assert!(advance_crops(&mut ents, false));
        assert_eq!(ents[0].state, "stage_0_dry");
        assert_eq!(ents[1].state, "stage_1_dry");

        // Rainy day automatically waters & advances both crops!
        assert!(advance_crops(&mut ents, true));
        assert_eq!(ents[0].state, "stage_1_wet");
        assert_eq!(ents[1].state, "stage_2");

        // Real-time daylight tick advances stage_1_wet carrot to ripe stage_2!
        assert!(tick_watered_crops(&mut ents, false));
        assert_eq!(ents[0].state, "stage_2");

        // Verify Koperasi sell prices for all 7 crops & artisan farm-to-table dishes
        for id in ["wheat", "carrot", "tomato", "strawberry", "corn", "pumpkin", "coffee_bean", "pumpkin_soup", "farm_pizza"] {
            assert!(inventory::get_sell_price(id) > 0, "Missing sell price for {}", id);
        }
    }
}
