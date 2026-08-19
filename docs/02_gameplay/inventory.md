# Pinenova — Inventory System

## 1. Design

Slot-based inventory with a fixed number of slots (default: 20). Each slot holds one item type reference (content definition ID).

## 2. Data Model

```text
Inventory = Vec<Option<String>>
  [0] Some("item.apple")
  [1] Some("item.wood")
  [2] None          ← empty slot
  ...
  [19] None
```

## 3. Operations

| Operation | Command | Validation |
|-----------|---------|------------|
| Add item | `add_item(definition_id)` | Checks for empty slot |
| Remove item | `remove_item(slot_index)` | Checks slot exists |
| [Future] Stack | Increment quantity | Check stack limit |
| [Future] Move | Swap two slots | Both indices valid |

## 4. Ownership

Inventory state lives in `GameState.inventory` (Rust). The frontend displays it but never modifies it directly.

## 5. Future: Stacking and Quantities

```text
InventorySlot
├── definition_id: String
├── quantity: i32
└── max_stack: i32 (from definition)
```
