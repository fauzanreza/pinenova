import os
import shutil

def distribute_all_assets():
    source_dir = "src/assets/tilesets/individual"
    base_dest = "src/assets"

    if not os.path.exists(source_dir):
        print(f"Error: {source_dir} not found.")
        return

    mapping = {}

    def map_range(start, end, dest_folder, prefix):
        for i, idx in enumerate(range(start, end + 1)):
            mapping[idx] = f"{dest_folder}/{prefix}_{idx}.png"

    # --- TERRAIN ---
    # Grass
    map_range(0, 3, "terrain/grass", "grass")
    map_range(18, 23, "terrain/grass", "grass")
    map_range(38, 42, "terrain/grass", "grass_dark")
    map_range(80, 80, "terrain/grass", "grass")
    map_range(82, 82, "terrain/grass", "grass")
    
    # Dirt Paths
    map_range(4, 5, "terrain/dirt_path", "path")
    map_range(24, 26, "terrain/dirt_path", "path")
    map_range(43, 45, "terrain/dirt_path", "path")
    map_range(61, 63, "terrain/dirt_path", "path")
    map_range(81, 81, "terrain/dirt_path", "path")

    # Water
    map_range(6, 10, "terrain/water", "water")
    map_range(27, 30, "terrain/water", "water_edge")
    map_range(46, 49, "terrain/water", "water_deep")
    map_range(64, 68, "terrain/water", "water_shore")
    map_range(83, 87, "terrain/water", "water")

    # Sand
    map_range(57, 60, "terrain/sand", "sand")
    map_range(76, 79, "terrain/sand", "sand")

    # Stone Floor / Roads
    map_range(140, 143, "terrain/stone_path", "stone")
    map_range(180, 183, "terrain/stone_path", "stone")

    # Dirt / Floor
    map_range(144, 147, "terrain/dirt", "dirt")

    # Farm Plots
    map_range(121, 129, "terrain/farm", "farm")
    map_range(130, 132, "terrain/farm", "farm")

    # Snow / Ice Terrain
    map_range(88, 91, "terrain/ice", "ice")
    map_range(92, 95, "terrain/snow_path", "snow_path")
    map_range(99, 101, "terrain/ice", "ice")
    map_range(102, 105, "terrain/snow_path", "snow_path")
    map_range(109, 109, "terrain/ice", "ice")
    map_range(112, 115, "terrain/snow_path", "snow_path")

    # --- ENTITIES (Vegetation) ---
    map_range(11, 14, "vegetation/trees/round", "tree")
    map_range(15, 15, "vegetation/trees/pine", "tree_pine")
    map_range(31, 31, "vegetation/trees/autumn", "tree_autumn")
    map_range(32, 33, "vegetation/trees/pine", "tree_pine")
    map_range(16, 17, "vegetation/bushes", "bush")
    map_range(34, 37, "vegetation/bushes", "bush")
    map_range(56, 56, "vegetation/bushes", "bush")
    map_range(73, 74, "vegetation/bushes", "bush")
    map_range(50, 52, "vegetation/trees/stumps", "stump")
    
    # Snow Vegetation
    map_range(96, 98, "vegetation/trees/snow", "tree_snow")
    map_range(106, 108, "vegetation/trees/snow", "tree_snow")
    map_range(116, 118, "vegetation/bushes/snow", "bush_snow")

    # --- ENTITIES (Rocks & Logs) ---
    map_range(53, 55, "furniture/logs", "log")
    map_range(69, 72, "rock/boulders", "rock")
    map_range(75, 75, "rock/flat", "rock_flat")
    map_range(110, 111, "rock/snow", "rock_snow")
    map_range(119, 120, "rock/snow", "rock_snow")

    # --- ENTITIES (Structures) ---
    # Roofs
    map_range(133, 134, "structure/roofs/straw", "roof_straw")
    map_range(135, 137, "structure/roofs/wood", "roof_wood")
    map_range(160, 163, "structure/roofs/dark", "roof_dark")
    map_range(178, 179, "structure/roofs/awning", "awning")
    
    # Walls, Windows, Doors
    map_range(150, 159, "structure/walls/plaster", "wall_plaster")
    map_range(164, 166, "structure/walls/stone", "wall_stone")
    map_range(170, 173, "structure/walls/brick", "wall_brick")
    map_range(174, 177, "structure/walls/stone_window", "wall_stone_win")
    map_range(184, 189, "structure/walls/brick_door", "wall_brick_door")
    map_range(190, 199, "structure/doors", "door")

    # Fences & Props
    map_range(138, 139, "structure/fences", "fence")
    map_range(148, 149, "structure/fences", "fence")
    map_range(167, 169, "furniture/street_lamps", "lamp")

    # Any remaining unmapped tiles go to an unsorted folder
    unmapped_dest = "unsorted_assets"

    print("Distributing ALL 209 tiles to architectural folders...")

    success_count = 0
    unmapped_count = 0

    for i in range(209):
        src_file = os.path.join(source_dir, f"tile_{i}.png")
        if not os.path.exists(src_file):
            continue

        if i in mapping:
            dest_path = mapping[i]
        else:
            dest_path = f"{unmapped_dest}/tile_{i}.png"
            unmapped_count += 1

        dest_file = os.path.join(base_dest, dest_path)
        os.makedirs(os.path.dirname(dest_file), exist_ok=True)
        shutil.copy2(src_file, dest_file)
        success_count += 1

    print(f"\nSuccessfully distributed {success_count} total assets!")
    print(f"Mapped {success_count - unmapped_count} assets to proper architectural folders.")
    if unmapped_count > 0:
        print(f"Moved {unmapped_count} unrecognized assets to src/assets/{unmapped_dest}/.")
    
    # We can also clean up the source directory to save space
    # shutil.rmtree(source_dir)

if __name__ == "__main__":
    distribute_all_assets()
