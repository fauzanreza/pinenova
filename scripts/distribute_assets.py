import os
import shutil

def distribute_assets():
    source_dir = "src/assets/tilesets/individual"
    base_dest = "src/assets"

    if not os.path.exists(source_dir):
        print(f"Error: {source_dir} not found. Please run slice_tileset.py first.")
        return

    # Mapping of tile index to destination path (relative to src/assets)
    # Estimated based on a 16-column grid of the Master Asset image.
    mapping = {
        # TERRAIN
        0:   "terrain/grass/grass_0.png",
        36:  "terrain/water/water_0.png",
        64:  "terrain/sand/sand_0.png",
        160: "terrain/stone/stone_0.png",
        128: "terrain/dirt/dirt_0.png",
        37:  "terrain/water/deepwater_0.png",
        32:  "terrain/road/road_0.png",
        161: "terrain/floor/floor_0.png",
        176: "terrain/wall/wall_0.png",
        
        # ENTITIES (Vegetation)
        8:   "vegetation/trees/tree_basic/tree.png",
        24:  "vegetation/trees/pine_basic/tree.png",
        
        # ENTITIES (Rocks)
        56:  "rock/boulder/rock.png",
        
        # ENTITIES (Furniture/Logs)
        58:  "furniture/log/log.png",
        
        # ENTITIES (Structures)
        152: "structure/walls/house_wall.png",
        154: "structure/doors/house_door.png",
        136: "structure/roofs/house_roof.png",
    }

    print("Distributing selected tiles to architectural folders...")

    success_count = 0
    for tile_idx, dest_path in mapping.items():
        src_file = os.path.join(source_dir, f"tile_{tile_idx}.png")
        dest_file = os.path.join(base_dest, dest_path)
        
        if os.path.exists(src_file):
            # Create target directory if it doesn't exist
            os.makedirs(os.path.dirname(dest_file), exist_ok=True)
            # Copy file
            shutil.copy2(src_file, dest_file)
            print(f"Copied tile_{tile_idx}.png -> {dest_path}")
            success_count += 1
        else:
            print(f"Warning: Source tile {src_file} not found!")

    print(f"\nSuccessfully distributed {success_count} core assets!")
    print("These core assets will be used by the game engine for rendering.")

if __name__ == "__main__":
    distribute_assets()
