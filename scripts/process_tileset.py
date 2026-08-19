import os
import math
from PIL import Image

def process_tileset():
    input_path = "assets_raw/items/Master Asset.jpeg"
    output_dir = "src/assets/tilesets"
    output_path = os.path.join(output_dir, "master_tileset.png")

    print(f"Processing {input_path}...")

    if not os.path.exists(input_path):
        print(f"Error: Input file '{input_path}' not found. Make sure you run this from the pinenova root directory.")
        return

    os.makedirs(output_dir, exist_ok=True)

    # Open image and ensure it has an alpha channel
    img = Image.open(input_path).convert("RGBA")
    data = img.getdata()

    new_data = []
    # Magenta background/grid color
    target_r, target_g, target_b = 255, 0, 255
    # Tolerance to handle JPEG compression artifacts around the grid lines
    tolerance = 85 

    pixels_removed = 0

    for item in data:
        r, g, b, a = item
        # Euclidean distance in RGB space
        dist = math.sqrt((r - target_r)**2 + (g - target_g)**2 + (b - target_b)**2)
        
        if dist < tolerance:
            # Replace with fully transparent pixel
            new_data.append((0, 0, 0, 0))
            pixels_removed += 1
        else:
            # Keep original pixel
            new_data.append(item)

    # Apply new data and save
    img.putdata(new_data)
    img.save(output_path, "PNG")
    print(f"Successfully processed image. Removed {pixels_removed} background pixels.")
    print(f"Saved transparent tileset to: {output_path}")

if __name__ == "__main__":
    process_tileset()
