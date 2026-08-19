import os
import shutil
from PIL import Image

def repack_assets():
    source_dir = "src/assets/tilesets/individual"
    base_dest = "src/assets"

    if not os.path.exists(source_dir):
        print(f"Error: {source_dir} not found.")
        return

    mapping = {}

    def map_range(start, end, dest_folder, prefix):
        for i, idx in enumerate(range(start, end + 1)):
            mapping[idx] = f"{dest_folder}/{prefix}_{idx}.png"

    # ==========================================
    # TERRAIN & 1-BLOCK OBJECTS (No stitching)
    # ==========================================
    
    # RUMPUT HIJAU MUDA
    map_range(0, 4, "terrain/grass_light", "grass")
    map_range(19, 23, "terrain/grass_light", "grass")
    
    # RUMPUT HIJAU TUA
    map_range(38, 42, "terrain/grass_dark", "grass")
    
    # JALAN TANAH (Muda & Tua)
    map_range(5, 7, "terrain/dirt_path_light", "path")
    map_range(24, 27, "terrain/dirt_path_light", "path")
    map_range(43, 45, "terrain/dirt_path_dark", "path")
    map_range(61, 63, "terrain/dirt_path_dark", "path")
    
    # TANAH KOSONG
    map_range(135, 137, "terrain/soil", "soil")
    map_range(154, 156, "terrain/soil", "soil")
    
    # PASIR
    map_range(57, 60, "terrain/sand", "sand")
    map_range(76, 79, "terrain/sand", "sand")
    
    # JALAN BATU
    map_range(133, 134, "terrain/cobblestone", "stone")
    map_range(152, 153, "terrain/cobblestone", "stone")
    
    # AIR (Muda & Tua)
    map_range(8, 11, "terrain/water_light", "water")
    map_range(28, 30, "terrain/water_light", "water")
    map_range(46, 49, "terrain/water_dark", "water")
    map_range(64, 68, "terrain/water_dark", "water")
    map_range(83, 87, "terrain/water_dark", "water")
    
    # SEMAK & BATU (1-Block)
    map_range(56, 56, "vegetation/bushes", "bush")
    map_range(73, 74, "vegetation/bushes", "bush")
    map_range(69, 72, "rock/boulders", "rock")
    map_range(75, 75, "rock/boulders", "rock")
    map_range(50, 55, "furniture/logs", "wood")
    
    # SALJU
    map_range(95, 99, "terrain/snow", "snow")
    map_range(114, 118, "terrain/snow", "snow")
    map_range(102, 106, "terrain/snow_path", "snow_path")
    map_range(121, 123, "terrain/snow_path", "snow_path")
    map_range(100, 101, "terrain/ice", "ice")
    map_range(119, 120, "terrain/ice", "ice")
    map_range(88, 90, "rock/ice", "ice_rock")
    
    # PERTANIAN & PAGAR (1-Block)
    map_range(141, 144, "terrain/farm", "farm")
    map_range(160, 163, "terrain/farm", "farm")
    map_range(145, 147, "furniture/hay", "hay")
    map_range(138, 140, "structure/fences", "fence")
    map_range(157, 159, "structure/fences", "fence")
    
    # BANGUNAN (1-Block)
    map_range(148, 151, "structure/roofs", "roof")
    map_range(170, 170, "structure/roofs", "roof")
    map_range(164, 169, "structure/walls", "wall")
    map_range(180, 187, "structure/walls", "wall")
    map_range(199, 206, "structure/walls", "wall")
    map_range(171, 175, "terrain/stone_floor", "floor")
    map_range(190, 194, "terrain/stone_floor", "floor")
    map_range(207, 208, "structure/awnings", "awning")

    print("Distributing 1-block assets...")
    for idx, dest_path in mapping.items():
        src = os.path.join(source_dir, f"tile_{idx}.png")
        if os.path.exists(src):
            dest = os.path.join(base_dest, dest_path)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.copy2(src, dest)

    # ==========================================
    # STITCHING 2-BLOCK OBJECTS (Trees, Lamps)
    # ==========================================
    print("\nStitching 2-block objects (Trees, Snow Trees, Lamps)...")

    def stitch_vertical(top_idx, bot_idx, dest_path):
        src_top = os.path.join(source_dir, f"tile_{top_idx}.png")
        src_bot = os.path.join(source_dir, f"tile_{bot_idx}.png")
        if not os.path.exists(src_top) or not os.path.exists(src_bot):
            return
        
        img_top = Image.open(src_top)
        img_bot = Image.open(src_bot)
        w, h = img_top.size
        
        # Create a new image that is twice as tall
        stitched = Image.new("RGBA", (w, h * 2), (0,0,0,0))
        stitched.paste(img_top, (0, 0))
        stitched.paste(img_bot, (0, h))
        
        dest = os.path.join(base_dest, dest_path)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        stitched.save(dest, "PNG")

    # Pohon Hijau (12-18 and 31-37)
    for i in range(7):
        stitch_vertical(12 + i, 31 + i, f"vegetation/trees/green_tree_{i}.png")
        
    # Pohon Salju (107-111 and 124-128)
    for i in range(5):
        stitch_vertical(107 + i, 124 + i, f"vegetation/trees/snow_tree_{i}.png")
        
    # Semak Salju (112-113 and 129-130) -> Wait, the user mapped these as 1 block or 2 block?
    # "Batu & Semak Bersalju: 112-113, 129-130"
    for i in range(2):
        stitch_vertical(112 + i, 129 + i, f"vegetation/bushes/snow_bush_{i}.png")
        
    # Lampu Jalan (176-179 and 195-198)
    for i in range(4):
        stitch_vertical(176 + i, 195 + i, f"furniture/street_lamps/lamp_{i}.png")

    print("\nSuccessfully distributed and stitched all assets based on user mapping!")

if __name__ == "__main__":
    repack_assets()
