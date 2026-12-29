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

/// Swap two inventory slots (0..26).
#[tauri::command]
pub fn swap_inventory_slots(from: usize, to: usize, state: State<'_, GameState>) -> Vec<Option<InventorySlot>> {
    let mut inv = state.inventory.lock().unwrap();
    if from < inv.len() && to < inv.len() && from != to {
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

/// Helper: advances all planted crop stages (`stage_0 -> stage_1 -> stage_2`).
pub fn advance_crops(entities: &mut Vec<EntityInstance>, steps: i32) {
    // Pollination Ecology: flowers within 4 tiles accelerate nearby crop growth by +1 stage!
    let flowers: Vec<(i32, i32)> = entities
        .iter()
        .filter(|e| e.definition_id.contains("flower"))
        .map(|e| (e.x, e.y))
        .collect();

    for e in entities.iter_mut() {
        if !e.definition_id.contains("crop") {
            continue;
        }
        let mut stage = if e.state.contains("2") {
            2
        } else if e.state.contains("1") {
            1
        } else {
            0
        };
        let pollinated = flowers.iter().any(|&(fx, fy)| (fx - e.x).abs() <= 4 && (fy - e.y).abs() <= 4);
        let bonus = if pollinated { 1 } else { 0 };
        stage = (stage + steps + bonus).min(2);
        e.state = format!("stage_{}", stage);
    }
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

/// Village Shop (Koperasi Desa / Pasar): buy 1 item with Gold — applies Festival 25% discount!
/// Open 08:00 - 18:00 (or 24 hours on Festival Day every 7th day!).
#[tauri::command]
pub fn buy_shop_item(item_id: String, state: State<'_, GameState>) -> ActionResult {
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

/// Village Market (Pasar): sell `qty` of an item for Gold with live Daily Market Trend multipliers!
#[tauri::command]
pub fn sell_inventory_item(item_id: String, qty: i32, state: State<'_, GameState>) -> ActionResult {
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
    crate::game::economy::BusinessPortfolio {
        market,
        businesses: crate::game::economy::get_all_businesses(),
        owned_ids: player.owned_businesses.clone(),
        rented_houses: habitable_houses,
        daily_rental_income: rent_inc,
        total_daily_income: biz_inc + rent_inc,
        player_gold: player.gold,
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

    // Grow all crops (rain automatically waters crops for +2 stages!)
    {
        let mut entities = state.entities.lock().unwrap();
        advance_crops(&mut entities, if is_wet { 2 } else { 1 });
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
#[tauri::command]
pub fn use_equipped_item(state: State<'_, GameState>) -> ActionResult {
    let slot_idx = *state.selected_slot.lock().unwrap();
    let equipped = {
        let inv = state.inventory.lock().unwrap();
        inv.get(slot_idx).and_then(|s| s.clone())
    };
    let item_id = equipped.as_ref().map(|s| s.item_id.as_str()).unwrap_or("");

    let (px, py, target_x, target_y) = {
        let player = state.player.lock().unwrap();
        let (dx, dy) = player.direction.to_delta();
        (player.x, player.y, player.x + dx, player.y + dy)
    };

    // Eating food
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
                        px,
                        py,
                        item_id,
                        if !cured_msg.is_empty() { "💊 Sembuh!".into() } else { format!("+{} Lapar  +{} ♥", def.hunger_restore as i32, def.health_restore as i32) },
                    );
                }
            }
        }
    }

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
                nearby.iter().find(|e| {
                    e.x == px
                        && e.y == py
                        && (e.definition_id.contains("flower")
                            || e.definition_id.contains("mushroom")
                            || e.definition_id.contains("fern")
                            || e.definition_id.contains("crop"))
                })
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

            // Chop trees or stumps with Axe (O(1) delta!)
            if def_id.contains("tree") || def_id.contains("stump") {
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

            // Mine iron ore vein or boulder with Pickaxe (O(1) delta!)
            if def_id.contains("rock") || def_id.contains("boulder") || def_id.contains("iron") {
                if item_id == "wood_pickaxe" || item_id == "stone_pickaxe" {
                    remove_ent(&ent_id, ex, ey);
                    let is_iron = def_id.contains("iron");
                    let stone_qty = if item_id == "stone_pickaxe" { 5 } else { 3 };
                    let mut inv = state.inventory.lock().unwrap();
                    inventory::add_item(&mut inv, "stone", stone_qty);

                    let mut rng = rand::thread_rng();
                    let iron_qty = if is_iron {
                        if item_id == "stone_pickaxe" { 3 } else { 2 }
                    } else if rng.gen_bool(0.45) { 1 } else { 0 };
                    if iron_qty > 0 {
                        inventory::add_item(&mut inv, "iron_ore", iron_qty);
                    }

                    let mut player = state.player.lock().unwrap();
                    player.hunger = (player.hunger - 2.5).max(0.0);

                    let popup = if iron_qty > 0 {
                        format!("+{} Batu  +{} Besi", stone_qty, iron_qty)
                    } else {
                        format!("+{} Batu", stone_qty)
                    };
                    let mut res = make_result(true, format!("Tambang berhasil! {}", popup), true, "mine", ex, ey, item_id, popup);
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

            // Watering Can -> boost crop growth stage (O(1) delta!)
            if def_id.contains("crop") && item_id == "watering_can" {
                let st = target_ent.state.clone();
                if st.contains("2") {
                    return make_result(true, "Tanaman sudah matang sempurna! Klik Kiri dengan alat lain untuk panen.", false, "water", ex, ey, item_id, "✨ Siap Panen!");
                }
                let mut updated = target_ent.clone();
                updated.state = if st.contains("1") { "stage_2".into() } else { "stage_1".into() };
                {
                    let mut extras = state.entities.lock().unwrap();
                    if let Some(pos) = extras.iter().position(|e| e.entity_id == updated.entity_id) {
                        extras[pos] = updated.clone();
                    } else {
                        extras.push(updated.clone());
                    }
                }
                state.invalidate_chunk_at(ex, ey);
                let mut res = make_result(true, "💧 Tanaman disiram! Tumbuh lebih cepat!", true, "water", ex, ey, item_id, "💧 Tumbuh!");
                res.updated_entity = Some(updated);
                return res;
            }

            // Harvest planted wheat, strawberry, golden corn, or pine coffee crop (O(1) delta!)
            if def_id.contains("crop") {
                let is_ripe = target_ent.state.contains("2");
                let is_straw = def_id.contains("strawberry");
                let is_corn = def_id.contains("corn");
                let is_coffee = def_id.contains("coffee");
                remove_ent(&ent_id, ex, ey);
                let mut inv = state.inventory.lock().unwrap();
                let mut res = if is_coffee {
                    if is_ripe {
                        inventory::add_item(&mut inv, "coffee_bean", 2);
                        inventory::add_item(&mut inv, "coffee_seed", 1);
                        make_result(true, "☕ Panen Kopi Pinus matang! +2 Biji Kopi Premium +1 Benih", true, "harvest", ex, ey, item_id, "+2 Kopi ☕")
                    } else {
                        inventory::add_item(&mut inv, "coffee_seed", 1);
                        make_result(true, "Benih Kopi dicabut (+1 Benih).", true, "harvest", ex, ey, item_id, "+1 Benih")
                    }
                } else if is_corn {
                    if is_ripe {
                        inventory::add_item(&mut inv, "corn", 2);
                        inventory::add_item(&mut inv, "corn_seed", 1);
                        make_result(true, "🌽 Panen Jagung Emas matang! +2 Jagung Emas +1 Benih", true, "harvest", ex, ey, item_id, "+2 Jagung 🌽")
                    } else {
                        inventory::add_item(&mut inv, "corn_seed", 1);
                        make_result(true, "Benih Jagung dicabut (+1 Benih).", true, "harvest", ex, ey, item_id, "+1 Benih")
                    }
                } else if is_straw {
                    if is_ripe {
                        inventory::add_item(&mut inv, "strawberry", 2);
                        inventory::add_item(&mut inv, "strawberry_seed", 1);
                        make_result(true, "🍓 Panen Stroberi matang! +2 Stroberi +1 Benih", true, "harvest", ex, ey, item_id, "+2 Stroberi 🍓")
                    } else {
                        inventory::add_item(&mut inv, "strawberry_seed", 1);
                        make_result(true, "Benih Stroberi dicabut (+1 Benih).", true, "harvest", ex, ey, item_id, "+1 Benih")
                    }
                } else if is_ripe {
                    inventory::add_item(&mut inv, "wheat", 2);
                    inventory::add_item(&mut inv, "wheat_seed", 2);
                    make_result(true, "🌾 Panen Gandum matang! +2 Gandum +2 Benih", true, "harvest", ex, ey, item_id, "+2 Gandum 🌾")
                } else {
                    inventory::add_item(&mut inv, "wheat_seed", 1);
                    make_result(true, "Panen awal (+1 Benih Gandum). Siram dengan Penyiram biar matang!", true, "harvest", ex, ey, item_id, "+1 Benih")
                };
                res.removed_entity_id = Some(ent_id);
                return res;
            }
        }
    }

    // 1.5. Pickaxe -> Mine Mountains directly in Overworld (carves into walkable Dirt + drops Stone, Coal & Iron!)
    if item_id == "wood_pickaxe" || item_id == "stone_pickaxe" || item_id == "iron_pickaxe" {
        if state.get_tile_at(target_x, target_y) == TileType::Stone {
            state.tile_overrides.lock().unwrap().insert((target_x, target_y), TileType::Dirt as i32);
            state.invalidate_chunk_at(target_x, target_y);
            let bonus = if item_id == "iron_pickaxe" { 2 } else if item_id == "stone_pickaxe" { 1 } else { 0 };
            let stone_qty = 3 + bonus;
            let mut rng = rand::thread_rng();
            let coal_qty = if rng.gen_bool(0.55) { 1 + bonus / 2 } else { 0 };
            let iron_qty = if rng.gen_bool(0.35) { 1 + bonus / 2 } else { 0 };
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
                format!("⛰️ Gunung berhasil ditambang! {} (Tekan [U] untuk menggali masuk ke Gua Bawah Tanah!)", joined),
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
    }

    // 2. Hoe -> till Grass into Dirt farmland (O(1) tile delta!)
    if item_id == "wood_hoe" {
        if state.get_tile_at(target_x, target_y) == TileType::Grass {
            state.tile_overrides.lock().unwrap().insert((target_x, target_y), TileType::Dirt as i32);
            state.invalidate_chunk_at(target_x, target_y);
            let mut player = state.player.lock().unwrap();
            player.hunger = (player.hunger - 1.5).max(0.0);
            let mut res = make_result(true, "Tanah berhasil dicangkul!", true, "till", target_x, target_y, item_id, "Tanah Siap Tanam!");
            res.changed_tile = Some((target_x, target_y, TileType::Dirt as i32));
            return res;
        }
        return make_result(false, "Arahkan Cangkul ke petak rumput.", false, "swing", target_x, target_y, item_id, "");
    }

    // 3. Wheat, Strawberry, Corn, or Coffee Seed -> plant on Dirt tile (O(1) entity add delta!)
    if item_id == "wheat_seed" || item_id == "strawberry_seed" || item_id == "corn_seed" || item_id == "coffee_seed" {
        if state.get_tile_at(target_x, target_y) == TileType::Dirt {
            let mut inv = state.inventory.lock().unwrap();
            if inventory::consume_from_slot(&mut inv, slot_idx) {
                let (def_id, label) = match item_id {
                    "strawberry_seed" => ("vegetation.crop.strawberry", "Benih Stroberi"),
                    "corn_seed" => ("vegetation.crop.corn", "Benih Jagung Emas"),
                    "coffee_seed" => ("vegetation.crop.coffee", "Benih Kopi Pinus"),
                    _ => ("vegetation.crop.wheat", "Benih Gandum"),
                };
                let ent_id = format!("crop_{}_{}", target_x, target_y);
                let new_ent = EntityInstance {
                    entity_id: ent_id.clone(),
                    definition_id: def_id.into(),
                    x: target_x,
                    y: target_y,
                    state: "stage_0".into(),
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
                    format!("{} ditanam! Siram dengan Penyiram (slot 6).", label),
                    true,
                    "plant",
                    target_x,
                    target_y,
                    item_id,
                    "🌱 Ditanam!",
                );
                res.added_entity = Some(new_ent);
                return res;
            }
        }
        return make_result(false, "Cangkul rumput dulu sebelum menanam benih!", false, "swing", target_x, target_y, item_id, "");
    }

    // 4. Placeable items (Fence / Torch / Campfire) (O(1) entity add delta!)
    if item_id == "fence" || item_id == "torch" || item_id == "campfire" {
        if state.get_tile_at(target_x, target_y).is_walkable() {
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
