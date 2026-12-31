use rand::Rng;
use crate::models::entity::EntityInstance;
use crate::models::tilemap::TileType;
use crate::game::npc::NpcData;
use crate::game::world::infinite;

/// O(1) Living-World Biological & Monster Ecology Engine (invoked every ~2.5 seconds, zero 30Hz overhead!).
/// Drives realistic animal needs (graze, drink, sleep, rain-shelter, mother-child bonding, alertness),
/// monster ecology (wolves fear fire/torches & hunt wild rabbits; wisps guide toward iron/chests; slimes love rain/night),
/// and outdoor villager rain-shelter reactions.
pub fn update_ecology_behaviors(
    npcs: &mut [NpcData],
    entities: &[EntityInstance],
    player_pos: (i32, i32),
    weather: &str,
    hour: f32,
    seed: u32,
    terrain: &str,
    structure: &str,
) {
    let is_rain = weather == "rain" || weather == "storm";
    // Diurnal animals sleep from 20:30 through early morning 06:00!
    let is_diurnal_sleep = hour >= 20.5 || hour < 6.0;
    // Nocturnal creatures (Owl, Wolf, Wisp, Slime) sleep during bright daytime 06:30..18:30!
    let is_nocturnal_sleep = (6.5..=18.5).contains(&hour);
    let mut rng = rand::thread_rng();

    // Pre-collect small O(1) slice of nearby light sources (torches/campfires) & treasures/iron within 28 tiles of player
    let lights: Vec<(i32, i32)> = entities
        .iter()
        .filter(|e| {
            (e.definition_id.contains("torch") || e.definition_id.contains("campfire"))
                && (e.x - player_pos.0).abs() <= 28
                && (e.y - player_pos.1).abs() <= 28
        })
        .map(|e| (e.x, e.y))
        .collect();

    let wonders: Vec<(i32, i32)> = entities
        .iter()
        .filter(|e| {
            (e.definition_id.contains("chest") || e.definition_id.contains("iron"))
                && (e.x - player_pos.0).abs() <= 28
                && (e.y - player_pos.1).abs() <= 28
        })
        .map(|e| (e.x, e.y))
        .collect();

    let trees: Vec<(i32, i32)> = entities
        .iter()
        .filter(|e| {
            e.definition_id.contains("tree")
                && (e.x - player_pos.0).abs() <= 28
                && (e.y - player_pos.1).abs() <= 28
        })
        .map(|e| (e.x, e.y))
        .collect();

    // Snapshot positions & species for O(1) parent/prey lookup
    let snap: Vec<(String, i32, i32, bool, bool, bool)> = npcs
        .iter()
        .map(|n| (n.sprite_key.clone(), n.x, n.y, n.is_animal, n.is_baby_animal, n.is_tamed))
        .collect();

    for i in 0..npcs.len() {
        let dist_p = (npcs[i].x - player_pos.0).abs().max((npcs[i].y - player_pos.1).abs());
        if dist_p > 34 {
            continue;
        }

        // Outdoor villager realistic human psychology for Rain, Storm, & Time-of-Day!
        if !npcs[i].is_animal {
            if is_rain && !npcs[i].following_player {
                // Deterministic human personality split:
                // - In heavy storm: ~85% hurry indoors to their own home; only rugged outdoor workers briefly use an umbrella
                // - In regular rain: ~55% (children, elders, homebodies) head indoors; ~45% open an umbrella and continue outdoors!
                let hash_bit = npcs[i].entity_id.bytes().fold(0usize, |acc, b| acc.wrapping_add(b as usize));
                let trait_low = npcs[i].trait_name.to_lowercase();
                let is_outdoorsy = trait_low.contains("petualang")
                    || trait_low.contains("rajin")
                    || trait_low.contains("ceria")
                    || trait_low.contains("semangat")
                    || hash_bit % 2 == 0;
                let prefers_shelter = npcs[i].age_stage == "child"
                    || npcs[i].age_years >= 52
                    || (weather == "storm" && hash_bit % 6 != 0)
                    || !is_outdoorsy;

                if prefers_shelter {
                    npcs[i].eco_state = "shelter_home".to_string();
                } else {
                    npcs[i].eco_state = "umbrella".to_string();
                }
            } else if npcs[i].eco_state == "shelter"
                || npcs[i].eco_state == "shelter_home"
                || npcs[i].eco_state == "umbrella"
            {
                npcs[i].eco_state.clear();
            }
            continue;
        }

        let sp = npcs[i].animal_species();
        let (ax, ay) = (npcs[i].x, npcs[i].y);

        // --- MONSTER ECOLOGY ---
        if sp == "wolf" {
            // Wolves FEAR campfires & torches!
            if let Some(&(lx, ly)) = lights.iter().find(|&&(lx, ly)| (lx - ax).abs() <= 5 && (ly - ay).abs() <= 5) {
                npcs[i].eco_state = "fear_fire".to_string();
                let rx = (ax - lx).signum();
                let ry = (ay - ly).signum();
                npcs[i].target_x = ax + (if rx == 0 { 1 } else { rx }) * 5;
                npcs[i].target_y = ay + (if ry == 0 { 1 } else { ry }) * 5;
                npcs[i].flee_timer = 2.6;
                npcs[i].pause_timer = 0.0;
                continue;
            }
            if is_nocturnal_sleep && !is_rain {
                npcs[i].eco_state = "sleep".to_string();
                npcs[i].pause_timer = 4.5;
                continue;
            }
            // Nocturnal hunting: stalk nearest untamed rabbit within 10 tiles!
            if let Some(&(_, px, py, _, _, _)) = snap.iter().find(|(sk, bx, by, is_a, _, tamed)| {
                *is_a && !*tamed && sk.contains("rabbit") && (*bx - ax).abs() <= 10 && (*by - ay).abs() <= 10
            }) {
                npcs[i].eco_state = "hunt".to_string();
                npcs[i].target_x = px;
                npcs[i].target_y = py;
                npcs[i].pause_timer = 0.0;
            } else {
                npcs[i].eco_state = "prowl".to_string();
            }
            continue;
        }

        if sp == "owl" {
            // Nocturnal Forest Owl: sleeps quietly near trees during the day, active & watchful at night!
            if is_nocturnal_sleep {
                npcs[i].eco_state = "sleep".to_string();
                npcs[i].pause_timer = 5.0;
            } else {
                npcs[i].eco_state = "nocturnal_patrol".to_string();
            }
            continue;
        }

        if sp == "wisp" {
            if is_nocturnal_sleep {
                npcs[i].eco_state = "sleep".to_string();
                npcs[i].pause_timer = 5.0;
                continue;
            }
            // Peaceful Forest Wisp: drifts toward nearby chests or iron ore to guide observant players!
            npcs[i].eco_state = "guide".to_string();
            if let Some(&(wx, wy)) = wonders.iter().find(|&&(wx, wy)| (wx - ax).abs() <= 14 && (wy - ay).abs() <= 14) {
                npcs[i].target_x = wx;
                npcs[i].target_y = wy;
            }
            continue;
        }

        if sp == "slime" {
            if is_nocturnal_sleep && !is_rain {
                npcs[i].eco_state = "sleep".to_string();
                npcs[i].pause_timer = 4.0;
            } else if let Some(&(lx, ly)) = lights.iter().find(|&&(lx, ly)| (lx - ax).abs() <= 8 && (ly - ay).abs() <= 8) {
                // Slimes are curiously drawn to glowing torches/campfires at night!
                npcs[i].eco_state = "curious".to_string();
                npcs[i].target_x = lx;
                npcs[i].target_y = ly;
            } else {
                npcs[i].eco_state = if is_rain { "play_rain".to_string() } else { "bounce".to_string() };
            }
            continue;
        }

        // --- WILDLIFE & LIVESTOCK ECOLOGY ---
        // 1. Mother-Child Bond: baby animals stay snugly close to nearest adult of same species!
        if npcs[i].is_baby_animal {
            let my_sk = npcs[i].sprite_key.clone();
            if let Some(&(_, px, py, _, _, _)) = snap.iter().enumerate().find_map(|(j, s)| {
                if j != i && s.3 && !s.4 && s.0 == my_sk && (s.1 - ax).abs() <= 12 && (s.2 - ay).abs() <= 12 {
                    Some(s)
                } else {
                    None
                }
            }) {
                npcs[i].eco_state = "follow_parent".to_string();
                if (px - ax).abs() > 2 || (py - ay).abs() > 2 {
                    npcs[i].target_x = px;
                    npcs[i].target_y = py;
                    npcs[i].pause_timer = 0.0;
                }
                continue;
            }
        }

        // 2. Diurnal Night & Early-Morning Sleep Cycle (20:30..06:00)
        if is_diurnal_sleep && npcs[i].flee_timer <= 0.0 && npcs[i].in_love_timer <= 0.0 {
            npcs[i].eco_state = "sleep".to_string();
            npcs[i].pause_timer = 4.5;
            continue;
        }

        // 3. Realistic Species-Specific Weather Reactions!
        if is_rain && npcs[i].flee_timer <= 0.0 {
            if sp == "duck" {
                // Ducks LOVE rain and splash happily!
                npcs[i].eco_state = "play_rain".to_string();
                continue;
            }
            npcs[i].eco_state = "shelter".to_string();
            if sp == "cat" {
                // Cats strongly dislike rain and hurry straight back to dry home porch!
                npcs[i].target_x = npcs[i].home_x;
                npcs[i].target_y = npcs[i].home_y;
            } else if let Some(&(tx, ty)) = trees.iter().find(|&&(tx, ty)| (tx - ax).abs() <= 9 && (ty - ay).abs() <= 9) {
                npcs[i].target_x = tx;
                npcs[i].target_y = ty + 1;
            }
            continue;
        }

        // 3.5. Evening Wind-Down (18:00..20:30): farm & village animals naturally drift back toward home/barn before dusk!
        if (18.0..20.5).contains(&hour) && npcs[i].flee_timer <= 0.0 && npcs[i].in_love_timer <= 0.0 {
            let dh = (ax - npcs[i].home_x).abs() + (ay - npcs[i].home_y).abs();
            if dh > 3 {
                npcs[i].eco_state = "return_home".to_string();
                npcs[i].target_x = npcs[i].home_x;
                npcs[i].target_y = npcs[i].home_y;
                continue;
            }
        }

        // 4. Wild Alertness (Untamed Rabbits freeze with '?' at 3..5 tiles, then hop away if <= 2 tiles!)
        if sp == "rabbit" && !npcs[i].is_tamed && npcs[i].flee_timer <= 0.0 {
            if dist_p <= 2 {
                npcs[i].eco_state = "flee".to_string();
                npcs[i].flee_timer = 2.6;
                continue;
            } else if dist_p <= 5 {
                npcs[i].eco_state = "alert".to_string();
                npcs[i].face_towards(player_pos.0, player_pos.1);
                npcs[i].pause_timer = 2.0;
                continue;
            }
        }

        // 5. Natural Daytime Graze & Drink Cycle
        if rng.gen_bool(0.32) {
            // Probe for nearby water tile to drink!
            let mut found_water: Option<(i32, i32)> = None;
            'water: for dy in -5..=5 {
                for dx in -5..=5 {
                    let t = infinite::sample_base_tile_for_mode(seed, terrain, structure, ax + dx, ay + dy);
                    if !t.is_walkable() && matches!(t, TileType::Water | TileType::DeepWater) {
                        found_water = Some((ax + dx - dx.signum(), ay + dy - dy.signum()));
                        break 'water;
                    }
                }
            }
            if let Some((wx, wy)) = found_water {
                npcs[i].eco_state = "drink".to_string();
                npcs[i].target_x = wx;
                npcs[i].target_y = wy;
            } else {
                npcs[i].eco_state = "graze".to_string();
                npcs[i].pause_timer = rng.gen_range(2.0..4.5);
            }
        } else {
            npcs[i].eco_state = "graze".to_string();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_ecology_rain_shelter_night_sleep_and_wolf_fears_fire() {
        let cow = NpcData::new_animal("c1", "Sapi", "animal_cow", 2, 2, vec![]);
        let mut wolf = NpcData::new_animal("w1", "Serigala", "mob_wolf", 4, 4, vec![]);
        wolf.definition_id = "character.mob.wolf".into();

        let campfire = EntityInstance {
            entity_id: "cf1".into(),
            definition_id: "prop.campfire".into(),
            x: 5,
            y: 4,
            state: String::new(),
            persistent: true,
        };

        let mut npcs = vec![cow, wolf];
        update_ecology_behaviors(&mut npcs, &[campfire], (0, 0), "rain", 22.0, 42, "forest", "Village");
        assert_eq!(npcs[0].eco_state, "sleep"); // Night sleep
        assert_eq!(npcs[1].eco_state, "fear_fire"); // Wolf retreats from campfire!

        // Daytime rain -> cow shelters!
        update_ecology_behaviors(&mut npcs, &[], (0, 0), "rain", 13.0, 42, "forest", "Village");
        assert_eq!(npcs[0].eco_state, "shelter");
    }
}
