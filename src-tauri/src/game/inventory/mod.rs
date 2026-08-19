use serde::{Deserialize, Serialize};

/// Slot-based inventory item reference.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InventorySlot {
    pub definition_id: String,
    pub quantity: i32,
}

/// Attempts to add an item to the inventory.
pub fn add_item(inventory: &mut Vec<Option<String>>, definition_id: &str) -> bool {
    for slot in inventory.iter_mut() {
        if slot.is_none() {
            *slot = Some(definition_id.to_string());
            return true;
        }
    }
    false
}

/// Removes an item from a specific slot index.
pub fn remove_item(inventory: &mut Vec<Option<String>>, slot_index: usize) -> Option<String> {
    if slot_index < inventory.len() { inventory[slot_index].take() } else { None }
}
