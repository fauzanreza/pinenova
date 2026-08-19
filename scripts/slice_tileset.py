import os
import math
from PIL import Image

def is_magenta(pixel):
    target_r, target_g, target_b = 255, 0, 255
    r, g, b = pixel[:3]
    return math.sqrt((r - target_r)**2 + (g - target_g)**2 + (b - target_b)**2) < 85

def slice_tileset():
    input_path = "assets_raw/items/Master Asset.jpeg"
    output_dir = "src/assets/tilesets"
    individual_dir = os.path.join(output_dir, "individual")
    clean_path = os.path.join(output_dir, "master_tileset_clean.png")

    print(f"Analyzing {input_path}...")
    if not os.path.exists(input_path):
        print(f"Error: {input_path} not found.")
        return

    os.makedirs(individual_dir, exist_ok=True)

    img = Image.open(input_path).convert("RGBA")
    width, height = img.size
    pixels = img.load()

    # 1. Detect Grid Lines (Rows & Columns that are mostly magenta)
    magenta_rows = []
    for y in range(height):
        magenta_count = sum(1 for x in range(width) if is_magenta(pixels[x, y]))
        if magenta_count > width * 0.7: # 70% magenta
            magenta_rows.append(y)

    magenta_cols = []
    for x in range(width):
        magenta_count = sum(1 for y in range(height) if is_magenta(pixels[x, y]))
        if magenta_count > height * 0.7:
            magenta_cols.append(x)

    def group_lines(lines):
        if not lines: return []
        groups = []
        current = [lines[0]]
        for l in lines[1:]:
            if l == current[-1] + 1:
                current.append(l)
            else:
                groups.append(current)
                current = [l]
        groups.append(current)
        return groups

    row_groups = group_lines(magenta_rows)
    col_groups = group_lines(magenta_cols)

    # 2. Define Tile Boundaries (Spaces between magenta lines)
    y_bounds = []
    last_y = 0
    for g in row_groups:
        if g[0] > last_y:
            y_bounds.append((last_y, g[0]))
        last_y = g[-1] + 1
    if last_y < height:
        y_bounds.append((last_y, height))

    x_bounds = []
    last_x = 0
    for g in col_groups:
        if g[0] > last_x:
            x_bounds.append((last_x, g[0]))
        last_x = g[-1] + 1
    if last_x < width:
        x_bounds.append((last_x, width))

    # 3. Crop and Clean Tiles
    tiles = []
    for y_start, y_end in y_bounds:
        for x_start, x_end in x_bounds:
            box = (x_start, y_start, x_end, y_end)
            tile = img.crop(box)
            
            if tile.width < 8 or tile.height < 8:
                continue # Skip tiny fragments

            # Clean any remaining magenta fringes inside the tile
            tile_data = tile.getdata()
            new_data = []
            for item in tile_data:
                if is_magenta(item):
                    new_data.append((0, 0, 0, 0))
                else:
                    new_data.append(item)
            tile.putdata(new_data)
            tiles.append(tile)

    if not tiles:
        print("Error: No valid tiles found. Grid detection failed.")
        return

    # Assuming most tiles are the same size, get the mode size
    from collections import Counter
    sizes = Counter([t.size for t in tiles])
    target_size = sizes.most_common(1)[0][0]

    # The AI generated tiles are 138x137, but our game engine uses 32x32 physics grids!
    # We will forcefully downscale all tiles to a uniform 32x32 to match the game engine perfectly.
    tile_w, tile_h = 32, 32

    print(f"Extracted {len(tiles)} tiles (originally {target_size[0]}x{target_size[1]}). Downscaling to {tile_w}x{tile_h} for game engine...")

    # 4. Save individual pieces
    for i, tile in enumerate(tiles):
        # Resize slightly off tiles to strictly match the grid
        tile = tile.resize((tile_w, tile_h), Image.NEAREST)
        tile.save(os.path.join(individual_dir, f"tile_{i}.png"))

    # 5. Pack into a pristine, gapless spritesheet (10 columns wide)
    cols = 10
    rows = math.ceil(len(tiles) / cols)
    clean_sheet = Image.new("RGBA", (cols * tile_w, rows * tile_h), (0,0,0,0))

    for i, tile in enumerate(tiles):
        cx = (i % cols) * tile_w
        cy = (i // cols) * tile_h
        clean_sheet.paste(tile.resize((tile_w, tile_h), Image.NEAREST), (cx, cy))

    clean_sheet.save(clean_path, "PNG")
    print(f"Individual tiles saved to: {individual_dir}")
    print(f"Gapless Spritesheet saved to: {clean_path}")

if __name__ == "__main__":
    slice_tileset()
