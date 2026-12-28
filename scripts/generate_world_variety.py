#!/usr/bin/env python3
"""
Generates rich Stardew Valley-style world variety assets:
- Giant 4-tile canopy trees (Giant Oak 96x112, Giant Pine 80x112)
- Seasonal / varied trees (Cherry Blossom 64x80, Maple 64x80, Apple Tree 56x72)
- Walkable meadow flora (Ferns, Forest Mushrooms)
- Mining & forest props (Iron Ore Vein Boulder, Mossy Tree Stump)
- 3D Stardew-style Mountain / Cliff auto-tiles (cliff face, rocky plateau, winter cliff)
- Ambient meadow butterfly sprite
"""

import os
import random
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "stardew")


def px(img: Image.Image, x: int, y: int, col):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)


def rect(img: Image.Image, x: int, y: int, w: int, h: int, col):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            px(img, xx, yy, col)


def ellipse(img: Image.Image, cx: float, cy: float, rx: float, ry: float, col):
    if rx <= 0 or ry <= 0:
        return
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                px(img, x, y, col)


def draw_leaf_tree(
    filename: str,
    w: int,
    h: int,
    pal: dict,
    fruit_col=None,
    giant: bool = False,
):
    """Draws a richly layered, shaded Stardew-style deciduous tree."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    cx = w // 2
    ground_y = h - 5

    # Soft ground shadow
    ellipse(img, cx, ground_y, w * 0.36, 7 if giant else 5, (28, 46, 22, 105))

    # Trunk with flared roots & bark texture (extends deep into canopy so ZERO gap!)
    trunk_w = 22 if giant else 12
    trunk_h = 58 if giant else 38
    tx0 = cx - trunk_w // 2
    ty0 = ground_y - trunk_h

    for y in range(ty0, ground_y + 1):
        # Flare out at the base
        flare = max(0, (y - (ground_y - 8)) // 2)
        x_start = tx0 - flare
        x_end = tx0 + trunk_w + flare
        for x in range(x_start, x_end):
            if x == x_start or x == x_end - 1:
                px(img, x, y, (46, 28, 18, 255))
            elif x < cx - trunk_w // 5:
                px(img, x, y, (88, 54, 32, 255))
            elif x > cx + trunk_w // 5:
                px(img, x, y, (142, 94, 56, 255))
            else:
                px(img, x, y, (114, 72, 42, 255))
            # Subtle vertical bark lines
            if (x - cx) % 4 == 0 and y % 5 != 0 and x_start < x < x_end - 1:
                px(img, x, y, (72, 44, 26, 255))

    # Foliage blobs (4 layers: dark outline -> deep shade -> mid -> bright -> sunlit sparkles)
    if giant:
        blobs = [
            (cx, int(h * 0.40), 36, 28),
            (cx - 22, int(h * 0.48), 22, 18),
            (cx + 22, int(h * 0.48), 22, 18),
            (cx - 14, int(h * 0.27), 22, 17),
            (cx + 15, int(h * 0.28), 21, 17),
            (cx, int(h * 0.19), 23, 15),
        ]
    else:
        blobs = [
            (cx, int(h * 0.38), int(w * 0.36), int(h * 0.25)),
            (cx - int(w * 0.2), int(h * 0.45), int(w * 0.22), int(h * 0.18)),
            (cx + int(w * 0.2), int(h * 0.45), int(w * 0.22), int(h * 0.18)),
            (cx, int(h * 0.22), int(w * 0.26), int(h * 0.17)),
        ]

    # Outline
    for bx, by, rx, ry in blobs:
        ellipse(img, bx, by, rx + 2, ry + 2, pal["outline"])
    # Deep shadow canopy
    for bx, by, rx, ry in blobs:
        ellipse(img, bx, by, rx, ry, pal["dark"])
    # Mid canopy (shifted slightly up)
    for bx, by, rx, ry in blobs:
        ellipse(img, bx, by - 3, rx * 0.86, ry * 0.82, pal["mid"])
    # Bright sunlit upper canopy
    for bx, by, rx, ry in blobs:
        ellipse(img, bx - 2, by - 6, rx * 0.65, ry * 0.56, pal["light"])

    # Dappled leaf clusters & highlights
    rng = random.Random(hash(filename) & 0xFFFF)
    sparkle_count = 36 if giant else 18
    for _ in range(sparkle_count):
        sx = rng.randint(int(w * 0.18), int(w * 0.82))
        sy = rng.randint(int(h * 0.10), int(h * 0.48))
        if img.getpixel((sx, sy))[3] > 0:
            rect(img, sx, sy, 2, 2, pal["sparkle"])

    # Optional ripe apples or blossoms
    if fruit_col is not None:
        fruit_count = 10 if giant else 7
        for _ in range(fruit_count):
            fx = rng.randint(int(w * 0.22), int(w * 0.78))
            fy = rng.randint(int(h * 0.16), int(h * 0.50))
            if img.getpixel((fx, fy))[3] > 0:
                rect(img, fx - 1, fy - 1, 4, 4, (56, 26, 20, 255))
                rect(img, fx, fy, 3, 3, fruit_col)
                px(img, fx, fy, (255, 224, 212, 255))

    img.save(os.path.join(OUT_DIR, filename))


def generate_giant_pine():
    """80x112 towering forest pine tree."""
    w, h = 80, 112
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    cx = w // 2
    ellipse(img, cx, h - 5, 26, 6, (26, 46, 26, 105))

    # Trunk
    for y in range(h - 32, h - 4):
        for x in range(cx - 7, cx + 8):
            if x == cx - 7 or x == cx + 7:
                px(img, x, y, (42, 26, 18, 255))
            elif x < cx - 2:
                px(img, x, y, (78, 48, 28, 255))
            elif x > cx + 2:
                px(img, x, y, (132, 86, 50, 255))
            else:
                px(img, x, y, (106, 68, 40, 255))

    # 6 lush pine tiers
    tiers = [
        (h - 24, 32, 20),
        (h - 38, 28, 19),
        (h - 52, 24, 18),
        (h - 66, 20, 17),
        (h - 80, 15, 16),
        (h - 92, 10, 14),
    ]
    for base_y, half_w, th in tiers:
        for dy in range(th):
            ww = int(half_w * (dy + 2) / (th + 1))
            y = base_y - th + dy
            for x in range(cx - ww - 1, cx + ww + 2):
                if x == cx - ww - 1 or x == cx + ww + 1 or dy == th - 1:
                    px(img, x, y, (24, 52, 34, 255))
                elif x < cx - ww // 3:
                    px(img, x, y, (42, 86, 54, 255))
                elif x > cx + ww // 3:
                    px(img, x, y, (84, 146, 74, 255))
                else:
                    px(img, x, y, (60, 114, 62, 255))
        for dx in range(-half_w // 2, half_w // 2 + 1, 5):
            rect(img, cx + dx, base_y - 4, 2, 2, (118, 182, 96, 255))

    img.save(os.path.join(OUT_DIR, "tree_giant_pine.png"))


def generate_flora_and_props():
    """Walkable ferns, mushrooms, iron ore boulder, tree stump, butterfly."""
    # 1. Fern tuft (walkable!)
    fern = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    fronds = [
        (16, 26, -9, -11), (16, 26, 9, -11),
        (16, 26, -11, -5), (16, 26, 11, -5),
        (16, 26, 0, -14),
    ]
    for x0, y0, dx, dy in fronds:
        for t in range(11):
            fx = int(x0 + dx * t / 10)
            fy = int(y0 + dy * t / 10)
            col = (54, 114, 42, 255) if t < 4 else (92, 162, 58, 255) if t < 8 else (136, 204, 84, 255)
            rect(fern, fx - 1, fy, 3, 2, col)
    fern.save(os.path.join(OUT_DIR, "fern_tuft.png"))

    # 2. Forest mushrooms (walkable!)
    mush = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    for mx, my, big in [(11, 24, True), (21, 26, False)]:
        # Stem
        sw, sh = (4, 6) if big else (3, 5)
        rect(mush, mx - sw // 2 - 1, my - sh, sw + 2, sh + 1, (48, 30, 20, 255))
        rect(mush, mx - sw // 2, my - sh, sw, sh, (242, 232, 212, 255))
        # Red cap with white spots
        rx, ry = (6, 4) if big else (5, 3)
        ellipse(mush, mx, my - sh - 1, rx + 1, ry + 1, (48, 30, 20, 255))
        ellipse(mush, mx, my - sh - 1, rx, ry, (214, 58, 54, 255))
        px(mush, mx - 2, my - sh - 2, (255, 250, 240, 255))
        px(mush, mx + 2, my - sh - 1, (255, 250, 240, 255))
        px(mush, mx, my - sh - 3, (255, 250, 240, 255))
    mush.save(os.path.join(OUT_DIR, "mushroom_patch.png"))

    # 3. Iron Ore Vein Boulder (32x32)
    iron = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    ellipse(iron, 16, 27, 13, 4, (28, 38, 26, 105))
    ellipse(iron, 16, 19, 12, 10, (54, 58, 66, 255))
    ellipse(iron, 16, 19, 11, 9, (106, 110, 122, 255))
    ellipse(iron, 14, 16, 8, 6, (144, 148, 160, 255))
    # Copper/Iron ore chunks glinting inside the rock
    for ox, oy in [(11, 16), (18, 14), (15, 21), (21, 20)]:
        rect(iron, ox - 1, oy - 1, 4, 4, (64, 40, 28, 255))
        rect(iron, ox, oy, 3, 3, (214, 138, 84, 255))
        px(iron, ox, oy, (252, 208, 152, 255))
    iron.save(os.path.join(OUT_DIR, "rock_iron.png"))

    # 4. Mossy Tree Stump (32x32)
    stump = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    ellipse(stump, 16, 27, 11, 4, (28, 46, 24, 100))
    rect(stump, 8, 17, 16, 10, (52, 32, 20, 255))
    rect(stump, 9, 17, 14, 9, (116, 74, 44, 255))
    rect(stump, 9, 17, 4, 9, (88, 54, 32, 255))
    ellipse(stump, 16, 17, 8, 4, (52, 32, 20, 255))
    ellipse(stump, 16, 17, 7, 3, (214, 168, 112, 255))
    ellipse(stump, 16, 17, 4, 2, (186, 138, 86, 255))
    # Little moss on side
    rect(stump, 18, 22, 4, 3, (88, 154, 56, 255))
    rect(stump, 19, 21, 2, 1, (132, 198, 78, 255))
    stump.save(os.path.join(OUT_DIR, "tree_stump.png"))

    # 5. Cute yellow/blue butterfly (16x16)
    bf = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    # Wings
    ellipse(bf, 5, 7, 3, 4, (255, 224, 92, 255))
    ellipse(bf, 11, 7, 3, 4, (255, 224, 92, 255))
    px(bf, 4, 6, (255, 252, 220, 255))
    px(bf, 12, 6, (255, 252, 220, 255))
    # Body
    rect(bf, 7, 5, 2, 6, (56, 36, 24, 255))
    bf.save(os.path.join(OUT_DIR, "butterfly.png"))


def generate_mountain_tiles():
    """Generates layered 3D Stardew Valley mountain plateau & rocky cliff face tiles (32x32)."""
    # 1. Mountain rocky plateau (2 textured variants with mossy cracks & crags)
    for v in range(2):
        rng = random.Random(800 + v * 29)
        img = Image.new("RGBA", (32, 32), (126, 122, 118, 255))
        # Stratified rocky stone clusters
        for y in range(0, 32, 2):
            for x in range(0, 32, 2):
                r = rng.random()
                if r < 0.25:
                    rect(img, x, y, 2, 2, (108, 104, 102, 255))
                elif r < 0.45:
                    rect(img, x, y, 2, 2, (148, 144, 138, 255))
        # Rocky ridges & highlight edges
        ridges = [(3, 6, 11, 5), (17, 14, 12, 6), (5, 22, 10, 6)] if v == 0 else [
            (4, 4, 12, 6), (18, 10, 11, 5), (10, 21, 13, 6)
        ]
        for rx, ry, rw, rh in ridges:
            rect(img, rx, ry, rw, rh, (142, 138, 132, 255))
            rect(img, rx, ry, rw, 1, (176, 172, 166, 255))
            rect(img, rx, ry + rh - 1, rw, 1, (82, 78, 76, 255))
        # Subtle mountain moss tufts
        for mx, my in [(6, 12), (24, 24)] if v == 0 else [(22, 6), (8, 26)]:
            rect(img, mx, my, 3, 2, (94, 138, 68, 255))
            px(img, mx + 1, my, (124, 172, 82, 255))
        img.save(os.path.join(OUT_DIR, f"mountain_top_{v}.png"))

    # 2. 3D Rocky Cliff Face (shown on south edge of mountains!)
    cliff = Image.new("RGBA", (32, 32), (88, 82, 78, 255))
    # Top mossy/grassy overhanging lip (y=0..7)
    rect(cliff, 0, 0, 32, 6, (104, 158, 66, 255))
    rect(cliff, 0, 0, 32, 2, (132, 188, 78, 255))
    for x in range(0, 32, 4):
        rect(cliff, x, 5, 3, 2, (74, 122, 48, 255))
    # Dark overhang shadow under lip
    rect(cliff, 0, 7, 32, 3, (56, 50, 48, 255))
    # Vertical striated cliff rock columns (3D faceted rock face!)
    cols = [(0, 10), (10, 11), (21, 11)]
    for cx0, cw in cols:
        rect(cliff, cx0, 10, cw, 20, (108, 100, 96, 255))
        rect(cliff, cx0, 10, 2, 20, (138, 130, 124, 255))       # sunlit left bevel
        rect(cliff, cx0 + cw - 2, 10, 2, 20, (70, 64, 62, 255))  # dark right crevice
        # Horizontal strata cracks
        rect(cliff, cx0 + 1, 16, cw - 2, 2, (76, 70, 68, 255))
        rect(cliff, cx0 + 1, 24, cw - 2, 2, (76, 70, 68, 255))
    # Base shadow blending onto meadow below
    rect(cliff, 0, 29, 32, 3, (52, 48, 46, 255))
    cliff.save(os.path.join(OUT_DIR, "mountain_cliff_face.png"))

    # 3. Winter Snowy Cliff Face & Snow Peak
    w_cliff = cliff.copy()
    rect(w_cliff, 0, 0, 32, 6, (230, 240, 250, 255))
    rect(w_cliff, 0, 0, 32, 2, (248, 252, 255, 255))
    for x in range(0, 32, 4):
        rect(w_cliff, x, 5, 3, 2, (196, 214, 234, 255))
    w_cliff.save(os.path.join(OUT_DIR, "mountain_cliff_winter.png"))

    w_peak = Image.new("RGBA", (32, 32), (206, 216, 230, 255))
    rng = random.Random(888)
    for y in range(0, 32, 2):
        for x in range(0, 32, 2):
            r = rng.random()
            if r < 0.35:
                rect(w_peak, x, y, 2, 2, (234, 242, 252, 255))
            elif r < 0.55:
                rect(w_peak, x, y, 2, 2, (162, 174, 192, 255))
    w_peak.save(os.path.join(OUT_DIR, "mountain_snow_peak.png"))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    # Giant Ancient Oak (96x112 — spans 4 tiles!)
    draw_leaf_tree("tree_giant_oak.png", 96, 112, {
        "outline": (30, 56, 26, 255),
        "dark": (50, 98, 40, 255),
        "mid": (78, 142, 52, 255),
        "light": (118, 184, 66, 255),
        "sparkle": (162, 220, 94, 255),
    }, giant=True)

    # Giant Forest Pine (80x112)
    generate_giant_pine()

    # Spring Cherry Blossom / Sakura Tree (64x80)
    draw_leaf_tree("tree_cherry.png", 64, 80, {
        "outline": (96, 44, 66, 255),
        "dark": (188, 98, 134, 255),
        "mid": (232, 142, 176, 255),
        "light": (252, 186, 210, 255),
        "sparkle": (255, 232, 242, 255),
    })

    # Golden Autumn Maple Tree (64x80)
    draw_leaf_tree("tree_maple.png", 64, 80, {
        "outline": (86, 38, 22, 255),
        "dark": (168, 72, 34, 255),
        "mid": (218, 118, 42, 255),
        "light": (244, 172, 58, 255),
        "sparkle": (255, 218, 102, 255),
    })

    # Ripe Apple Tree (56x72)
    draw_leaf_tree("tree_apple.png", 56, 72, {
        "outline": (34, 64, 30, 255),
        "dark": (56, 110, 44, 255),
        "mid": (86, 152, 56, 255),
        "light": (124, 192, 70, 255),
        "sparkle": (164, 222, 96, 255),
    }, fruit_col=(224, 52, 54, 255))

    # Flora, Iron Ore, Stump, Butterfly
    generate_flora_and_props()

    # 3D Mountain / Cliff Tiles
    generate_mountain_tiles()

    print("Generated Stardew world variety & 3D mountain assets in:", OUT_DIR)


if __name__ == "__main__":
    main()
