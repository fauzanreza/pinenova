import os
from PIL import Image

def remove_green_bg(img):
    """Removes a chroma key green background (0, 255, 0) making it transparent."""
    img = img.convert("RGBA")
    data = img.getdata()
    
    new_data = []
    for item in data:
        # Check for pure green or close to it
        if item[0] < 50 and item[1] > 200 and item[2] < 50:
            new_data.append((255, 255, 255, 0)) # transparent
        else:
            new_data.append(item)
            
    img.putdata(new_data)
    return img

def slice_spritesheet(input_path, output_dir, tile_width, tile_height):
    if not os.path.exists(input_path):
        print(f"File not found: {input_path}")
        return

    os.makedirs(output_dir, exist_ok=True)
    
    img = Image.open(input_path)
    img = remove_green_bg(img)
    
    img_width, img_height = img.size
    
    cols = img_width // tile_width
    rows = img_height // tile_height
    
    # Typically, directional sprites are ordered like: Down, Left, Right, Up
    directions = ["front", "left", "right", "back"]
    
    for row in range(min(rows, 4)):
        direction = directions[row]
        for col in range(cols):
            left = col * tile_width
            upper = row * tile_height
            right = left + tile_width
            lower = upper + tile_height
            
            tile = img.crop((left, upper, right, lower))
            
            output_path = os.path.join(output_dir, f"suisei_{direction}_{col}.png")
            tile.save(output_path, "PNG")
            print(f"Saved: {output_path}")

if __name__ == "__main__":
    # Base paths assuming execution from project root
    raw_assets_dir = os.path.join("assets_raw", "sprites")
    processed_assets_dir = os.path.join("src", "assets", "sprites", "suisei")
    
    input_sprite = os.path.join(raw_assets_dir, "suisei_sprite_sheet.png")
    
    print(f"Processing: {input_sprite}")
    slice_spritesheet(input_sprite, processed_assets_dir, tile_width=32, tile_height=32)
    print("Done.")
