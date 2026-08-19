# Pinenova — Serialization

## 1. Format

All persistent data uses JSON. Binary formats are not used in MVP for debuggability.

## 2. Serialization Library

Rust: `serde` + `serde_json` with `#[derive(Serialize, Deserialize)]`.

All models in `src-tauri/src/models/` are serializable.

## 3. Rules

- Every struct that crosses the Tauri bridge must derive `Serialize` and `Deserialize`.
- Enums use `#[serde(rename_all = "lowercase")]` for JSON compatibility.
- `Option<T>` fields serialize as `null` in JSON.
- The flat grid (`Vec<i32>`) is preferred over nested `Vec<Vec<i32>>` for compact storage.

## 4. Grid Storage

The world grid is stored as a flat array:

```text
grid[y * width + x] = tile_type
```

This is more efficient for serialization and memory layout than nested arrays.
