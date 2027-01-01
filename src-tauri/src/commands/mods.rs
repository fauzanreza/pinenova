use serde::{Deserialize, Serialize};
use tauri::State;
use crate::game::inventory;
use crate::game::mods::{self, ModSummary, QuestDef};
use crate::game::state::GameState;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ModListResponse {
    pub mods_dir: String,
    pub mods: Vec<ModSummary>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct QuestClaimResult {
    pub success: bool,
    pub message: String,
}

#[tauri::command]
pub fn list_mods() -> ModListResponse {
    ModListResponse {
        mods_dir: mods::mods_dir().to_string_lossy().to_string(),
        mods: mods::get_summaries(),
    }
}

#[tauri::command]
pub fn reload_mods() -> ModListResponse {
    ModListResponse {
        mods_dir: mods::mods_dir().to_string_lossy().to_string(),
        mods: mods::reload_all(),
    }
}

#[tauri::command]
pub fn toggle_mod(mod_id: String, enabled: bool) -> Result<ModListResponse, String> {
    let summaries = mods::toggle_mod(&mod_id, enabled)?;
    Ok(ModListResponse {
        mods_dir: mods::mods_dir().to_string_lossy().to_string(),
        mods: summaries,
    })
}

#[tauri::command]
pub fn export_mod_template() -> Result<String, String> {
    mods::export_template_addon()
}

/// Exports the 128x192 Stardew-style Skin Template PNG directly to `~/Downloads/pinenova_skin_template.png`
/// (or current working directory if Downloads doesn't exist) and returns the exact saved file path.
#[tauri::command]
pub fn export_skin_template() -> Result<String, String> {
    const SKIN_TPL_BYTES: &[u8] = include_bytes!("../../../src/assets/stardew/skins/skin_farmer.png");
    let target_dir = if cfg!(mobile) {
        crate::app_base_dir()
    } else {
        std::env::var("HOME")
            .ok()
            .map(|h| std::path::PathBuf::from(h).join("Downloads"))
            .filter(|p| p.exists())
            .unwrap_or_else(crate::app_base_dir)
    };

    let file_path = target_dir.join("pinenova_skin_template.png");
    std::fs::write(&file_path, SKIN_TPL_BYTES)
        .map_err(|e| format!("Gagal menyimpan template skin: {}", e))?;

    let abs = std::fs::canonicalize(&file_path).unwrap_or(file_path);
    Ok(abs.to_string_lossy().to_string())
}

/// Opens a file's parent directory (or folder itself) in the OS file manager (e.g. Nautilus/Dolphin on Linux).
#[tauri::command]
pub fn open_folder_path(path: String) -> Result<(), String> {
    #[cfg(mobile)]
    {
        let _ = path;
        return Err("Membuka folder sistem hanya tersedia di versi Desktop.".to_string());
    }
    #[cfg(not(mobile))]
    {
    let p = std::path::PathBuf::from(&path);
    let dir = if p.is_file() {
        p.parent().unwrap_or(&p).to_path_buf()
    } else {
        p
    };
    #[cfg(target_os = "linux")]
    let cmd = "xdg-open";
    #[cfg(target_os = "macos")]
    let cmd = "open";
    #[cfg(target_os = "windows")]
    let cmd = "explorer";

    std::process::Command::new(cmd)
        .arg(&dir)
        .spawn()
        .map_err(|e| format!("Gagal membuka folder: {}", e))?;
    Ok(())
    }
}

#[tauri::command]
pub fn get_quests() -> Vec<QuestDef> {
    mods::get_all_quests()
}

#[tauri::command]
pub fn claim_quest(quest_id: String, state: State<'_, GameState>) -> QuestClaimResult {
    let quests = mods::get_all_quests();
    let quest = match quests.into_iter().find(|q| q.quest_id == quest_id) {
        Some(q) => q,
        None => {
            return QuestClaimResult {
                success: false,
                message: "Misi tidak ditemukan.".into(),
            };
        }
    };

    let mut inv = state.inventory.lock().unwrap();
    if inventory::count_item(&inv, &quest.target_item) < quest.target_qty {
        return QuestClaimResult {
            success: false,
            message: format!(
                "Belum cukup! Butuh {} {} untuk menyelesaikan misi ini.",
                quest.target_qty, quest.target_item_name
            ),
        };
    }

    inventory::consume_item(&mut inv, &quest.target_item, quest.target_qty);
    inventory::add_item(&mut inv, &quest.reward_item, quest.reward_qty);

    QuestClaimResult {
        success: true,
        message: format!(
            "🎉 Misi '{}' selesai! Hadiah: +{} {}!",
            quest.title, quest.reward_qty, quest.reward_item_name
        ),
    }
}
