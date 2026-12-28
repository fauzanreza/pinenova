#!/usr/bin/env python3
"""
Generates Stardew Valley / Harvest Moon-style top-down cottage exterior sprites (128x128)
in 3 cozy roof colors (red, blue, green) AND cozy interior furniture sprites
(bed, table, bookshelf, fireplace, rug) into src/assets/stardew/.
"""

import os
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "stardew")


def px(img, x, y, col):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)


def rect(img, x, y, w, h, col):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            px(img, xx, yy, col)


def draw_cottage(filename: str, roof_hi, roof_mid, roof_dark, wall_col):
    """Draws a 128x128 (4x4 tile) cozy Stardew Valley top-down cottage with pitched roof, chimney, flower windows, and front door."""
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    O = (42, 26, 18, 255)
    WOOD1 = (164, 108, 62, 255)
    WOOD2 = (122, 76, 42, 255)
    WOOD3 = (84, 50, 28, 255)
    STONE1 = (156, 152, 146, 255)
    STONE2 = (118, 114, 110, 255)
    GLASS1 = (146, 212, 242, 255)
    GLASS2 = (206, 242, 255, 255)

    # Soft ground shadow
    rect(img, 8, 116, 112, 10, (24, 38, 20, 95))

    # --- LOWER HOUSE BODY (y=64..118, x=12..116) ---
    rect(img, 12, 64, 104, 54, O)
    rect(img, 14, 66, 100, 50, wall_col)
    # Stone foundation strip
    rect(img, 14, 106, 100, 10, STONE2)
    for x in range(14, 110, 12):
        rect(img, x + 1, 107, 10, 8, STONE1)
        rect(img, x + 1, 114, 10, 1, (82, 78, 74, 255))

    # Timber framing beams
    for bx in [14, 46, 78, 108]:
        rect(img, bx, 66, 6, 42, WOOD2)
        rect(img, bx, 66, 2, 42, WOOD1)
        rect(img, bx + 5, 66, 1, 42, WOOD3)
    rect(img, 14, 66, 100, 5, WOOD3)  # Under-eave shadow beam

    # --- FRONT WOODEN DOOR (centered at x=54..74, y=82..116) ---
    rect(img, 53, 81, 22, 36, O)
    rect(img, 55, 83, 18, 33, WOOD2)
    rect(img, 57, 85, 14, 29, WOOD1)
    # Door plank seams & golden doorknob
    rect(img, 63, 85, 2, 29, WOOD3)
    rect(img, 57, 98, 14, 2, WOOD3)
    rect(img, 68, 100, 3, 3, (248, 210, 78, 255))
    # Stone doorstep
    rect(img, 51, 116, 26, 6, O)
    rect(img, 52, 117, 24, 4, (186, 180, 168, 255))

    # --- TWO COZY WINDOWS WITH FLOWER BOXES ---
    for wx in [24, 86]:
        rect(img, wx, 78, 18, 18, O)
        rect(img, wx + 2, 80, 14, 14, GLASS1)
        rect(img, wx + 2, 80, 5, 5, GLASS2)
        rect(img, wx + 8, 80, 2, 14, WOOD2)
        rect(img, wx + 2, 86, 14, 2, WOOD2)
        # Flower box
        rect(img, wx - 1, 95, 20, 6, O)
        rect(img, wx, 96, 18, 4, WOOD2)
        for fx in range(wx + 2, wx + 16, 4):
            rect(img, fx, 93, 3, 3, (74, 144, 52, 255))
            px(img, fx + 1, 92, (252, 118, 136, 255) if fx % 8 == 0 else (255, 232, 92, 255))

    # --- CHIMNEY (brick chimney on top-right) ---
    rect(img, 90, 10, 16, 26, O)
    rect(img, 92, 12, 12, 22, (162, 76, 62, 255))
    rect(img, 88, 8, 20, 5, O)
    rect(img, 90, 9, 16, 3, (132, 128, 124, 255))

    # --- PITCHED SHINGLE ROOF (y=18..70, overhanging body cleanly!) ---
    for dy in range(52):
        y = 18 + dy
        # Gable slope: narrows at top, full width at eave
        inset = max(0, (24 - dy)) if dy < 24 else 0
        x0 = 4 + inset
        x1 = 124 - inset
        for x in range(x0, x1):
            if x <= x0 + 1 or x >= x1 - 2 or dy <= 1 or dy >= 50:
                px(img, x, y, O)
            elif dy % 8 == 0:
                px(img, x, y, roof_dark)
            elif dy % 8 == 1:
                px(img, x, y, roof_hi)
            else:
                # Subtle shingle stagger
                stagger = ((x + (dy // 8) * 4) % 8 == 0)
                px(img, x, y, roof_dark if stagger else roof_mid)

    # Roof ridge timber beam at top
    rect(img, 28, 17, 72, 4, O)
    rect(img, 29, 18, 70, 2, WOOD1)

    img.save(os.path.join(OUT_DIR, filename))


def generate_interior_furniture():
    """Generates cozy interior furniture sprites for inside houses."""
    O = (42, 26, 18, 255)
    W1, W2, W3 = (188, 132, 76, 255), (146, 94, 48, 255), (104, 62, 32, 255)

    # 1. Cozy Bed (32x48)
    bed = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    rect(bed, 2, 4, 28, 42, O)
    rect(bed, 4, 6, 24, 8, W2)        # headboard
    rect(bed, 4, 6, 24, 3, W1)
    rect(bed, 4, 14, 24, 10, (248, 244, 236, 255))  # pillow & sheet
    rect(bed, 7, 15, 18, 6, (255, 255, 255, 255))
    rect(bed, 4, 24, 24, 18, (206, 68, 74, 255))    # warm red quilt
    rect(bed, 4, 24, 24, 3, (242, 114, 116, 255))
    rect(bed, 4, 42, 24, 3, W3)        # footboard
    bed.save(os.path.join(OUT_DIR, "interior_bed.png"))

    # 2. Wooden Table (48x32)
    tbl = Image.new("RGBA", (48, 32), (0, 0, 0, 0))
    rect(tbl, 4, 22, 6, 9, O)
    rect(tbl, 38, 22, 6, 9, O)
    rect(tbl, 5, 22, 4, 8, W3)
    rect(tbl, 39, 22, 4, 8, W3)
    rect(tbl, 2, 4, 44, 20, O)
    rect(tbl, 4, 6, 40, 16, W1)
    rect(tbl, 4, 19, 40, 3, W2)
    # Little teacup & plate on table
    rect(tbl, 14, 10, 6, 6, (248, 244, 236, 255))
    rect(tbl, 28, 9, 5, 5, (118, 178, 224, 255))
    tbl.save(os.path.join(OUT_DIR, "interior_table.png"))

    # 3. Bookshelf (48x48)
    shelf = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    rect(shelf, 2, 2, 44, 44, O)
    rect(shelf, 4, 4, 40, 40, W2)
    book_cols = [(204, 64, 64, 255), (68, 122, 186, 255), (82, 158, 76, 255), (228, 182, 64, 255), (156, 84, 176, 255)]
    for row_y in [8, 20, 32]:
        rect(shelf, 6, row_y, 36, 9, (54, 34, 22, 255))
        for i, bx in enumerate(range(7, 39, 5)):
            rect(shelf, bx, row_y + 1, 4, 8, book_cols[(i + row_y) % len(book_cols)])
    shelf.save(os.path.join(OUT_DIR, "interior_bookshelf.png"))

    # 4. Cozy Fireplace (48x48)
    fp = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    rect(fp, 4, 4, 40, 42, O)
    rect(fp, 6, 6, 36, 38, (148, 142, 138, 255))
    rect(fp, 4, 16, 40, 4, W2)  # wooden mantle
    rect(fp, 12, 24, 24, 20, (32, 22, 18, 255))
    # Warm fire glow
    rect(fp, 17, 30, 14, 12, (238, 114, 42, 255))
    rect(fp, 20, 32, 8, 9, (255, 222, 88, 255))
    rect(fp, 22, 35, 4, 5, (255, 252, 214, 255))
    fp.save(os.path.join(OUT_DIR, "interior_fireplace.png"))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    draw_cottage("house_cottage_red.png", (214, 96, 82, 255), (176, 66, 56, 255), (126, 42, 38, 255), (238, 224, 194, 255))
    draw_cottage("house_cottage_blue.png", (102, 148, 204, 255), (72, 112, 168, 255), (48, 76, 122, 255), (242, 232, 210, 255))
    draw_cottage("house_cottage_green.png", (112, 172, 92, 255), (78, 134, 66, 255), (52, 94, 44, 255), (236, 218, 186, 255))
    generate_interior_furniture()
    print("Generated Stardew cottage exteriors & interior furniture in:", OUT_DIR)


if __name__ == "__main__":
    main()
