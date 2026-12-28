#!/usr/bin/env python3
"""
Stardew Valley-inspired 16-bit Pixel Art Asset Generator for Pinenova.
Generates crisp, pixel-perfect PNG tilesets, vegetation/props, and
4-direction x 4-frame animated character & NPC spritesheets.
"""

import os
import random
from PIL import Image, ImageDraw

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "stardew")


def ensure_dir(path: str):
    os.makedirs(path, exist_ok=True)


def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))


def px(img: Image.Image, x: int, y: int, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)


def rect(img: Image.Image, x: int, y: int, w: int, h: int, color):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            px(img, xx, yy, color)


def ellipse_fill(img: Image.Image, cx: float, cy: float, rx: float, ry: float, color):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if rx > 0 and ry > 0:
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    px(img, x, y, color)


# =====================================================================
# 1. TERRAIN TILES (32x32)
# =====================================================================

def generate_grass_tiles():
    """Warm, vibrant Stardew Valley meadow grass with 4 organic variants."""
    base_colors = [
        (114, 179, 72, 255),   # main warm grass
        (106, 170, 65, 255),   # mid tone
        (124, 189, 78, 255),   # sunlit tone
        (96, 158, 59, 255),    # shadow blade
        (138, 202, 86, 255),   # highlight tip
    ]
    flower_colors = [
        (255, 232, 102, 255),  # buttercup yellow
        (255, 168, 198, 255),  # soft pink
        (250, 250, 240, 255),  # daisy white
        (130, 195, 255, 255),  # forget-me-not blue
    ]

    for v in range(4):
        rng = random.Random(100 + v * 37)
        img = Image.new("RGBA", (32, 32), base_colors[0])

        # Subtle mottled organic patches (2x2 pixel clusters)
        for y in range(0, 32, 2):
            for x in range(0, 32, 2):
                r = rng.random()
                if r < 0.25:
                    rect(img, x, y, 2, 2, base_colors[1])
                elif r < 0.42:
                    rect(img, x, y, 2, 2, base_colors[2])

        # Crisp grass tufts
        tuft_count = 5 + v
        for _ in range(tuft_count):
            tx = rng.randint(2, 28)
            ty = rng.randint(3, 28)
            # Shadow base
            px(img, tx, ty, base_colors[3])
            px(img, tx + 1, ty, base_colors[3])
            # Blades going up
            px(img, tx - 1, ty - 1, base_colors[3])
            px(img, tx + 1, ty - 1, base_colors[4])
            px(img, tx + 2, ty - 1, base_colors[3])
            px(img, tx, ty - 2, base_colors[4])

        # Variant 2 & 3 get tiny clover / wildflower specks
        if v == 2:
            for _ in range(2):
                fx = rng.randint(4, 26)
                fy = rng.randint(4, 26)
                fc = rng.choice(flower_colors)
                px(img, fx, fy + 1, (76, 134, 48, 255))
                px(img, fx, fy, fc)
                px(img, fx + 1, fy, fc)
                px(img, fx, fy - 1, fc)
        elif v == 3:
            fx, fy = rng.randint(6, 24), rng.randint(6, 24)
            fc = (255, 232, 102, 255)
            px(img, fx, fy + 1, (76, 134, 48, 255))
            px(img, fx - 1, fy, fc)
            px(img, fx + 1, fy, fc)
            px(img, fx, fy - 1, fc)
            px(img, fx, fy, (255, 255, 230, 255))

        img.save(os.path.join(OUT_DIR, f"grass_{v}.png"))


def generate_water_tiles():
    """Bright Stardew-style sky-blue water with wave highlights."""
    for v in range(2):
        rng = random.Random(200 + v * 19)
        img = Image.new("RGBA", (32, 32), (62, 148, 204, 255))

        # Horizontal gentle depth bands
        for y in range(32):
            for x in range(32):
                if (x + y * 2 + v * 3) % 11 == 0:
                    px(img, x, y, (54, 136, 192, 255))
                elif rng.random() < 0.08:
                    px(img, x, y, (72, 158, 214, 255))

        # Shimmer ripples
        ripples = [(5, 7), (18, 15), (9, 25), (22, 4)] if v == 0 else [(7, 7), (20, 15), (11, 25), (24, 4)]
        for rx, ry in ripples:
            for dx in range(5):
                px(img, (rx + dx) % 32, ry, (132, 206, 238, 255))
            px(img, (rx + 1) % 32, ry - 1, (190, 236, 252, 255))
            px(img, (rx + 2) % 32, ry - 1, (190, 236, 252, 255))
            px(img, (rx + 1) % 32, ry + 1, (48, 122, 176, 255))
            px(img, (rx + 2) % 32, ry + 1, (48, 122, 176, 255))

        img.save(os.path.join(OUT_DIR, f"water_{v}.png"))


def generate_sand_tiles():
    """Warm golden beach sand."""
    for v in range(2):
        rng = random.Random(300 + v * 23)
        img = Image.new("RGBA", (32, 32), (235, 206, 142, 255))
        for y in range(32):
            for x in range(32):
                r = rng.random()
                if r < 0.14:
                    px(img, x, y, (222, 190, 124, 255))
                elif r < 0.24:
                    px(img, x, y, (245, 220, 162, 255))
        # Tiny shells/pebbles
        for _ in range(3):
            sx, sy = rng.randint(3, 28), rng.randint(3, 28)
            px(img, sx, sy, (196, 162, 102, 255))
            px(img, sx + 1, sy, (248, 234, 192, 255))
        img.save(os.path.join(OUT_DIR, f"sand_{v}.png"))


def generate_dirt_and_road_tiles():
    """Warm Stardew Valley earth dirt & village cobblestone/path tiles."""
    # Rich earth dirt
    for v in range(2):
        rng = random.Random(400 + v * 31)
        img = Image.new("RGBA", (32, 32), (168, 118, 72, 255))
        for y in range(0, 32, 2):
            for x in range(0, 32, 2):
                r = rng.random()
                if r < 0.22:
                    rect(img, x, y, 2, 2, (152, 104, 62, 255))
                elif r < 0.38:
                    rect(img, x, y, 2, 2, (182, 132, 84, 255))
        for _ in range(5):
            dx, dy = rng.randint(2, 29), rng.randint(2, 29)
            px(img, dx, dy, (128, 84, 48, 255))
            px(img, dx + 1, dy - 1, (196, 148, 98, 255))
        img.save(os.path.join(OUT_DIR, f"dirt_{v}.png"))

    # Village warm packed-stone road
    for v in range(2):
        rng = random.Random(500 + v * 41)
        img = Image.new("RGBA", (32, 32), (196, 158, 108, 255))
        # Subtle packed dirt texture
        for y in range(32):
            for x in range(32):
                r = rng.random()
                if r < 0.16:
                    px(img, x, y, (180, 142, 94, 255))
                elif r < 0.28:
                    px(img, x, y, (210, 174, 124, 255))
        # Stepping stones
        stones = [(4, 4, 9, 7), (16, 6, 10, 8), (6, 16, 11, 8), (20, 18, 9, 9)] if v == 0 else [
            (3, 5, 10, 8), (17, 4, 9, 7), (12, 16, 10, 8), (2, 20, 8, 8)
        ]
        for sx, sy, sw, sh in stones:
            # Stone shadow
            rect(img, sx + 1, sy + 1, sw, sh, (138, 106, 72, 255))
            # Stone body
            rect(img, sx, sy, sw, sh, (176, 166, 152, 255))
            # Highlight top-left
            rect(img, sx + 1, sy + 1, sw - 3, 2, (206, 198, 184, 255))
            # Round corners
            for cx, cy in [(sx, sy), (sx + sw - 1, sy), (sx, sy + sh - 1), (sx + sw - 1, sy + sh - 1)]:
                px(img, cx, cy, (180, 142, 94, 255))
        img.save(os.path.join(OUT_DIR, f"road_{v}.png"))


def generate_stone_floor_wall_tiles():
    """Stone terrain, warm wood floorboards, and cozy cottage wall."""
    # Stone cliff/rock ground
    rng = random.Random(600)
    stone = Image.new("RGBA", (32, 32), (132, 134, 140, 255))
    for y in range(0, 32, 2):
        for x in range(0, 32, 2):
            r = rng.random()
            if r < 0.25:
                rect(stone, x, y, 2, 2, (112, 114, 122, 255))
            elif r < 0.45:
                rect(stone, x, y, 2, 2, (152, 154, 160, 255))
    # Cracks
    for cx, cy in [(6, 8), (7, 9), (8, 9), (20, 22), (21, 21), (22, 21)]:
        px(stone, cx, cy, (84, 86, 94, 255))
    stone.save(os.path.join(OUT_DIR, "stone_0.png"))

    # Cozy wood plank floor
    floor = Image.new("RGBA", (32, 32), (176, 122, 74, 255))
    for row in range(4):
        y = row * 8
        shade = (172, 118, 70, 255) if row % 2 == 0 else (184, 128, 78, 255)
        rect(floor, 0, y, 32, 8, shade)
        rect(floor, 0, y, 32, 1, (198, 144, 92, 255))      # top highlight
        rect(floor, 0, y + 7, 32, 1, (124, 80, 44, 255))   # plank seam
        joint_x = 12 if row % 2 == 0 else 24
        rect(floor, joint_x, y, 1, 8, (124, 80, 44, 255))
        # Nail dots
        px(floor, (joint_x + 2) % 32, y + 2, (98, 62, 34, 255))
        px(floor, (joint_x + 2) % 32, y + 5, (98, 62, 34, 255))
    floor.save(os.path.join(OUT_DIR, "floor_0.png"))

    # Cozy Stardew timber-framed cottage wall
    wall = Image.new("RGBA", (32, 32), (228, 214, 184, 255))
    # Roof shingle trim at top
    rect(wall, 0, 0, 32, 8, (162, 68, 56, 255))
    for x in range(0, 32, 4):
        rect(wall, x, 6, 3, 2, (132, 48, 40, 255))
        rect(wall, x, 2, 3, 2, (186, 86, 70, 255))
    rect(wall, 0, 8, 32, 2, (94, 58, 36, 255))
    # Timber posts
    rect(wall, 0, 10, 4, 22, (126, 82, 48, 255))
    rect(wall, 28, 10, 4, 22, (126, 82, 48, 255))
    rect(wall, 0, 26, 32, 6, (112, 108, 106, 255))  # stone foundation
    for x in range(0, 32, 8):
        rect(wall, x, 26, 7, 5, (142, 138, 134, 255))
        rect(wall, x, 26, 7, 1, (168, 164, 158, 255))
    # Cozy little window in center
    rect(wall, 11, 13, 10, 10, (94, 58, 36, 255))
    rect(wall, 12, 14, 8, 8, (126, 198, 232, 255))
    rect(wall, 12, 14, 3, 3, (186, 234, 252, 255))
    rect(wall, 15, 14, 2, 8, (94, 58, 36, 255))
    rect(wall, 12, 17, 8, 2, (94, 58, 36, 255))
    wall.save(os.path.join(OUT_DIR, "wall_0.png"))


def generate_winter_tiles():
    """Winter biome snow, snow path, and ice tiles."""
    for v in range(2):
        rng = random.Random(700 + v * 17)
        snow = Image.new("RGBA", (32, 32), (234, 242, 250, 255))
        for y in range(0, 32, 2):
            for x in range(0, 32, 2):
                r = rng.random()
                if r < 0.2:
                    rect(snow, x, y, 2, 2, (214, 226, 242, 255))
                elif r < 0.35:
                    rect(snow, x, y, 2, 2, (246, 250, 255, 255))
        snow.save(os.path.join(OUT_DIR, f"snow_{v}.png"))

    path = Image.new("RGBA", (32, 32), (186, 196, 212, 255))
    rng = random.Random(750)
    for y in range(32):
        for x in range(32):
            if rng.random() < 0.2:
                px(path, x, y, (168, 178, 196, 255))
    path.save(os.path.join(OUT_DIR, "snow_path_0.png"))

    ice = Image.new("RGBA", (32, 32), (146, 208, 236, 255))
    for i in range(6, 24):
        px(ice, i, i, (212, 244, 255, 255))
        px(ice, (i + 10) % 32, i, (186, 230, 248, 255))
    ice.save(os.path.join(OUT_DIR, "ice_0.png"))


# =====================================================================
# 2. WORLD PROPS & VEGETATION (Transparent PNG with soft pixel shadows)
# =====================================================================

def generate_oak_tree():
    """48x64 lush rounded Stardew Valley oak tree."""
    img = Image.new("RGBA", (48, 64), (0, 0, 0, 0))
    # Ground shadow
    ellipse_fill(img, 24, 59, 15, 4, (32, 54, 26, 110))

    # Trunk with bark shading
    rect(img, 19, 36, 10, 23, (112, 72, 42, 255))
    rect(img, 19, 36, 3, 23, (86, 52, 30, 255))      # left shadow
    rect(img, 26, 36, 3, 23, (138, 92, 54, 255))     # right highlight
    # Roots flare
    rect(img, 17, 56, 4, 4, (86, 52, 30, 255))
    rect(img, 27, 56, 4, 4, (124, 80, 48, 255))
    # Trunk outline
    for y in range(36, 60):
        px(img, 18, y, (52, 34, 22, 255))
        px(img, 29, y, (52, 34, 22, 255))

    # Layered lush foliage puffs (dark outline -> shadow -> mid -> bright -> sunlit)
    blobs = [(24, 24, 19, 17), (14, 27, 11, 10), (34, 27, 11, 10), (24, 14, 13, 10)]
    for cx, cy, rx, ry in blobs:
        ellipse_fill(img, cx, cy, rx + 1, ry + 1, (36, 66, 32, 255))
    for cx, cy, rx, ry in blobs:
        ellipse_fill(img, cx, cy, rx, ry, (58, 112, 46, 255))
    # Mid green clusters
    mid_blobs = [(24, 21, 16, 13), (15, 24, 9, 8), (33, 23, 9, 8), (24, 13, 11, 8)]
    for cx, cy, rx, ry in mid_blobs:
        ellipse_fill(img, cx, cy, rx, ry, (84, 148, 56, 255))
    # Sunlit top clusters
    hi_blobs = [(22, 15, 11, 7), (16, 20, 6, 5), (30, 18, 7, 5), (25, 11, 7, 4)]
    for cx, cy, rx, ry in hi_blobs:
        ellipse_fill(img, cx, cy, rx, ry, (122, 186, 68, 255))
    # Top sparkles
    for sx, sy in [(20, 10), (24, 9), (28, 12), (16, 17), (22, 15), (31, 16)]:
        rect(img, sx, sy, 2, 2, (162, 216, 92, 255))

    img.save(os.path.join(OUT_DIR, "tree_oak.png"))


def generate_pine_tree():
    """48x64 layered Stardew pine tree."""
    img = Image.new("RGBA", (48, 64), (0, 0, 0, 0))
    ellipse_fill(img, 24, 59, 14, 4, (32, 54, 26, 110))

    # Trunk
    rect(img, 20, 44, 8, 16, (104, 66, 38, 255))
    rect(img, 20, 44, 3, 16, (78, 48, 28, 255))
    rect(img, 25, 44, 3, 16, (128, 84, 48, 255))

    # 4 tiered pine boughs
    tiers = [
        (46, 18, 14),
        (36, 15, 13),
        (26, 12, 12),
        (16, 8, 11),
    ]
    for base_y, half_w, h in tiers:
        for dy in range(h):
            w = int(half_w * (dy + 2) / (h + 1))
            y = base_y - h + dy
            for x in range(24 - w - 1, 24 + w + 2):
                if x == 24 - w - 1 or x == 24 + w + 1 or dy == h - 1:
                    px(img, x, y, (28, 56, 38, 255))
                elif x < 24 - w // 3:
                    px(img, x, y, (44, 88, 56, 255))
                elif x > 24 + w // 3:
                    px(img, x, y, (82, 142, 74, 255))
                else:
                    px(img, x, y, (62, 114, 64, 255))
        # Highlight tips
        for dx in range(-half_w // 2, half_w // 2, 4):
            px(img, 24 + dx, base_y - 3, (112, 174, 92, 255))

    img.save(os.path.join(OUT_DIR, "tree_pine.png"))


def generate_rock_and_props():
    """32x32 boulder, berry bush, wildflower patch, and stump."""
    # Rock boulder
    rock = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    ellipse_fill(rock, 16, 27, 12, 4, (30, 46, 24, 100))
    ellipse_fill(rock, 16, 20, 11, 9, (62, 66, 74, 255))
    ellipse_fill(rock, 16, 20, 10, 8, (118, 122, 132, 255))
    ellipse_fill(rock, 14, 17, 7, 5, (154, 158, 168, 255))
    ellipse_fill(rock, 12, 15, 4, 2, (192, 196, 204, 255))
    # Little moss patch
    rect(rock, 19, 22, 4, 2, (92, 148, 62, 255))
    rect(rock, 20, 21, 2, 1, (124, 182, 76, 255))
    rock.save(os.path.join(OUT_DIR, "rock_boulder.png"))

    # Berry bush
    bush = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    ellipse_fill(bush, 16, 27, 12, 4, (30, 50, 24, 100))
    for cx, cy, rx, ry in [(16, 20, 11, 9), (10, 21, 7, 6), (22, 21, 7, 6)]:
        ellipse_fill(bush, cx, cy, rx + 1, ry + 1, (34, 66, 30, 255))
    for cx, cy, rx, ry in [(16, 20, 11, 9), (10, 21, 7, 6), (22, 21, 7, 6)]:
        ellipse_fill(bush, cx, cy, rx, ry, (66, 124, 48, 255))
    ellipse_fill(bush, 15, 17, 8, 5, (98, 162, 62, 255))
    ellipse_fill(bush, 14, 15, 5, 3, (132, 196, 78, 255))
    # Bright red berries
    for bx, by in [(10, 19), (16, 16), (21, 20), (14, 22), (19, 15)]:
        rect(bush, bx, by, 2, 2, (218, 54, 62, 255))
        px(bush, bx, by, (255, 138, 132, 255))
    bush.save(os.path.join(OUT_DIR, "bush_berry.png"))

    # Wildflower patch (walkable decorative feel)
    flowers = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    positions = [
        (7, 22, (255, 226, 86, 255)),
        (16, 18, (255, 148, 184, 255)),
        (24, 23, (138, 196, 255, 255)),
        (12, 26, (255, 252, 240, 255)),
        (21, 15, (255, 226, 86, 255)),
    ]
    for fx, fy, col in positions:
        # Stem & leaves
        rect(flowers, fx, fy, 1, 5, (64, 124, 44, 255))
        px(flowers, fx - 1, fy + 3, (88, 154, 54, 255))
        px(flowers, fx + 1, fy + 2, (88, 154, 54, 255))
        # Petals
        px(flowers, fx - 1, fy, col)
        px(flowers, fx + 1, fy, col)
        px(flowers, fx, fy - 1, col)
        px(flowers, fx, fy + 1, col)
        px(flowers, fx, fy, (255, 255, 220, 255))
    flowers.save(os.path.join(OUT_DIR, "flower_patch.png"))


# =====================================================================
# 3. STARDEW-STYLE CHARACTER & NPC SPRITESHEETS (128x192 -> 4x4 of 32x48)
# =====================================================================
# Row 0: South (Down)
# Row 1: West  (Left)
# Row 2: East  (Right)
# Row 3: North (Up)
# Col 0: Idle, Col 1: Walk Left Step, Col 2: Idle/Pass, Col 3: Walk Right Step

def draw_character_frame(
    img: Image.Image,
    ox: int,
    oy: int,
    direction: str,
    step: int,
    palette: dict,
):
    """Draw a single 32x48 Stardew Valley-style chibi RPG character frame."""
    outline = (42, 28, 22, 255)
    skin = palette["skin"]
    skin_sh = palette["skin_shadow"]
    hair = palette["hair"]
    hair_hi = palette["hair_hi"]
    shirt = palette["shirt"]
    shirt_sh = palette["shirt_sh"]
    pants = palette["pants"]
    pants_sh = palette["pants_sh"]
    shoes = palette["shoes"]
    accent = palette.get("accent", shirt_sh)

    # Bob up 1px on walk stride frames (step 1 and 3)
    bob = -1 if step in (1, 3) else 0

    # Ground shadow (centered near feet y=43)
    ellipse_fill(img, ox + 16, oy + 43, 8, 3, (24, 38, 20, 100))

    # Leg offsets for walk cycle
    left_leg_y = 0
    right_leg_y = 0
    left_leg_x = 0
    right_leg_x = 0
    arm_swing = 0

    if step == 1:
        left_leg_y = -2
        right_leg_y = 1
        left_leg_x = -2
        right_leg_x = 2
        arm_swing = 2
    elif step == 3:
        left_leg_y = 1
        right_leg_y = -2
        left_leg_x = 2
        right_leg_x = -2
        arm_swing = -2

    # --- LEGS & SHOES ---
    if direction in ("south", "north"):
        # Left leg
        lx, ly = ox + 11, oy + 34 + left_leg_y
        rect(img, lx - 1, ly, 6, 9, outline)
        rect(img, lx, ly, 4, 6, pants)
        rect(img, lx, ly + 6, 4, 2, shoes)
        # Right leg
        rx, ry = ox + 17, oy + 34 + right_leg_y
        rect(img, rx - 1, ry, 6, 9, outline)
        rect(img, rx, ry, 4, 6, pants_sh if step == 1 else pants)
        rect(img, rx, ry + 6, 4, 2, shoes)
    else:
        # Side view: back leg then front leg
        dir_sign = 1 if direction == "east" else -1
        # Back leg
        bx = ox + 14 + right_leg_x * dir_sign
        by = oy + 34 + (0 if step in (0, 2) else 0)
        rect(img, bx - 1, by, 6, 9, outline)
        rect(img, bx, by, 4, 6, pants_sh)
        rect(img, bx, by + 6, 4, 2, shoes)
        # Front leg
        fx = ox + 14 + left_leg_x * dir_sign
        fy = oy + 34 + (-1 if step in (1, 3) else 0)
        rect(img, fx - 1, fy, 6, 9, outline)
        rect(img, fx, fy, 4, 6, pants)
        rect(img, fx, fy + 6, 4, 2, shoes)

    # --- TORSO & ARMS ---
    ty = oy + 23 + bob
    if direction in ("south", "north"):
        # Torso outline + fill
        rect(img, ox + 9, ty - 1, 14, 13, outline)
        rect(img, ox + 10, ty, 12, 11, shirt)
        rect(img, ox + 10, ty + 8, 12, 3, shirt_sh)

        # Overalls / apron / belt accent
        if palette.get("style") == "overalls":
            rect(img, ox + 11, ty + 5, 10, 6, pants)
            rect(img, ox + 11, ty, 2, 6, pants)
            rect(img, ox + 19, ty, 2, 6, pants)
            if direction == "south":
                px(img, ox + 12, ty + 5, (238, 198, 72, 255))
                px(img, ox + 19, ty + 5, (238, 198, 72, 255))
        elif palette.get("style") == "apron":
            rect(img, ox + 12, ty + 3, 8, 9, accent)
        else:
            rect(img, ox + 10, ty + 9, 12, 2, accent)

        # Left & right arms
        la_y = ty + 1 + (arm_swing // 2)
        ra_y = ty + 1 - (arm_swing // 2)
        rect(img, ox + 6, la_y - 1, 4, 10, outline)
        rect(img, ox + 7, la_y, 2, 6, shirt)
        rect(img, ox + 7, la_y + 6, 2, 2, skin)

        rect(img, ox + 22, ra_y - 1, 4, 10, outline)
        rect(img, ox + 23, ra_y, 2, 6, shirt_sh)
        rect(img, ox + 23, ra_y + 6, 2, 2, skin_sh)
    else:
        # Side torso
        rect(img, ox + 10, ty - 1, 12, 13, outline)
        rect(img, ox + 11, ty, 10, 11, shirt)
        rect(img, ox + 11, ty + 8, 10, 3, shirt_sh)
        if palette.get("style") == "overalls":
            rect(img, ox + 12, ty + 5, 8, 6, pants)
            rect(img, ox + 14, ty, 3, 6, pants)
        elif palette.get("style") == "apron":
            rect(img, ox + 12, ty + 4, 8, 7, accent)
        # Side swinging arm
        ax = ox + 14 - arm_swing * (1 if direction == "east" else -1)
        rect(img, ax - 1, ty + 1, 5, 9, outline)
        rect(img, ax, ty + 2, 3, 5, shirt)
        rect(img, ax, ty + 7, 3, 2, skin)

    # --- HEAD (Big expressive Stardew-style head) ---
    hy = oy + 7 + bob
    # Head outline
    rect(img, ox + 8, hy, 16, 16, outline)
    rect(img, ox + 9, hy - 1, 14, 18, outline)
    # Face fill
    rect(img, ox + 9, hy + 1, 14, 14, skin)
    rect(img, ox + 9, hy + 12, 14, 3, skin_sh)

    # Hair & Facial Features by direction
    if direction == "south":
        # Hair top & bangs
        rect(img, ox + 8, hy - 1, 16, 6, outline)
        rect(img, ox + 9, hy, 14, 5, hair)
        rect(img, ox + 10, hy + 1, 10, 2, hair_hi)
        # Side hair tufts
        rect(img, ox + 8, hy + 4, 3, 6, hair)
        rect(img, ox + 21, hy + 4, 3, 6, hair)
        # Bangs over forehead
        rect(img, ox + 11, hy + 4, 4, 2, hair)
        rect(img, ox + 17, hy + 4, 3, 2, hair)
        # Eyes (crisp Stardew 2x3 eyes with white glint)
        rect(img, ox + 11, hy + 8, 2, 3, (36, 28, 34, 255))
        px(img, ox + 11, hy + 8, (255, 255, 255, 255))
        rect(img, ox + 19, hy + 8, 2, 3, (36, 28, 34, 255))
        px(img, ox + 19, hy + 8, (255, 255, 255, 255))
        # Rosy cheeks
        px(img, ox + 10, hy + 11, (242, 158, 146, 255))
        px(img, ox + 21, hy + 11, (242, 158, 146, 255))
        # Optional beard
        if palette.get("beard"):
            rect(img, ox + 11, hy + 12, 10, 3, hair)
            rect(img, ox + 13, hy + 14, 6, 2, hair)
    elif direction == "north":
        # Back of head covered in hair
        rect(img, ox + 8, hy - 1, 16, 15, outline)
        rect(img, ox + 9, hy, 14, 13, hair)
        rect(img, ox + 10, hy + 2, 12, 3, hair_hi)
        # Hair bottom trim
        rect(img, ox + 10, hy + 11, 12, 2, outline)
    elif direction == "east":
        # Hair covering top & back (left side)
        rect(img, ox + 8, hy - 1, 16, 6, outline)
        rect(img, ox + 9, hy, 14, 5, hair)
        rect(img, ox + 10, hy + 1, 9, 2, hair_hi)
        rect(img, ox + 8, hy + 3, 6, 10, hair)
        # Side eye (right side)
        rect(img, ox + 19, hy + 8, 2, 3, (36, 28, 34, 255))
        px(img, ox + 20, hy + 8, (255, 255, 255, 255))
        px(img, ox + 18, hy + 11, (242, 158, 146, 255))
        if palette.get("beard"):
            rect(img, ox + 16, hy + 12, 7, 3, hair)
    elif direction == "west":
        # Hair covering top & back (right side)
        rect(img, ox + 8, hy - 1, 16, 6, outline)
        rect(img, ox + 9, hy, 14, 5, hair)
        rect(img, ox + 13, hy + 1, 9, 2, hair_hi)
        rect(img, ox + 18, hy + 3, 6, 10, hair)
        # Side eye (left side)
        rect(img, ox + 11, hy + 8, 2, 3, (36, 28, 34, 255))
        px(img, ox + 11, hy + 8, (255, 255, 255, 255))
        px(img, ox + 13, hy + 11, (242, 158, 146, 255))
        if palette.get("beard"):
            rect(img, ox + 9, hy + 12, 7, 3, hair)

    # Optional cute hat / ribbon
    if palette.get("hat") == "straw":
        rect(img, ox + 6, hy - 1, 20, 3, outline)
        rect(img, ox + 7, hy, 18, 2, (232, 198, 104, 255))
        rect(img, ox + 10, hy - 4, 12, 4, outline)
        rect(img, ox + 11, hy - 3, 10, 3, (244, 212, 118, 255))
        rect(img, ox + 11, hy - 1, 10, 1, (198, 66, 58, 255))
    elif palette.get("hat") == "ribbon":
        rect(img, ox + 12, hy - 2, 8, 3, (226, 78, 108, 255))
        px(img, ox + 15, hy - 1, (255, 164, 184, 255))


def generate_character_sheet(filename: str, palette: dict):
    """Generates a 128x192 (4 cols x 4 rows of 32x48) spritesheet."""
    sheet = Image.new("RGBA", (128, 192), (0, 0, 0, 0))
    rows = ["south", "west", "east", "north"]
    for row_idx, direction in enumerate(rows):
        for col_idx in range(4):
            draw_character_frame(sheet, col_idx * 32, row_idx * 48, direction, col_idx, palette)
    sheet.save(os.path.join(OUT_DIR, filename))


def main():
    ensure_dir(OUT_DIR)

    # 1. Terrain
    generate_grass_tiles()
    generate_water_tiles()
    generate_sand_tiles()
    generate_dirt_and_road_tiles()
    generate_stone_floor_wall_tiles()
    generate_winter_tiles()

    # 2. World Props & Trees
    generate_oak_tree()
    generate_pine_tree()
    generate_rock_and_props()

    # 3. Main Character (Stardew Farmer with straw hat & blue overalls)
    generate_character_sheet("player_sheet.png", {
        "skin": (248, 206, 172, 255),
        "skin_shadow": (222, 174, 140, 255),
        "hair": (118, 72, 42, 255),
        "hair_hi": (152, 98, 58, 255),
        "shirt": (214, 78, 66, 255),
        "shirt_sh": (176, 56, 48, 255),
        "pants": (68, 108, 168, 255),
        "pants_sh": (52, 84, 136, 255),
        "shoes": (86, 54, 34, 255),
        "style": "overalls",
        "hat": "straw",
    })

    # 4. NPCs (3 distinct cozy villagers)
    # Maya - florist / villager
    generate_character_sheet("npc_maya.png", {
        "skin": (250, 212, 180, 255),
        "skin_shadow": (226, 182, 148, 255),
        "hair": (228, 178, 78, 255),
        "hair_hi": (248, 212, 118, 255),
        "shirt": (92, 166, 98, 255),
        "shirt_sh": (68, 134, 74, 255),
        "pants": (76, 140, 82, 255),
        "pants_sh": (58, 114, 64, 255),
        "shoes": (112, 72, 46, 255),
        "accent": (246, 238, 218, 255),
        "style": "apron",
        "hat": "ribbon",
    })

    # Bram - blacksmith / carpenter
    generate_character_sheet("npc_bram.png", {
        "skin": (232, 184, 148, 255),
        "skin_shadow": (204, 152, 118, 255),
        "hair": (74, 48, 36, 255),
        "hair_hi": (106, 72, 54, 255),
        "shirt": (182, 94, 58, 255),
        "shirt_sh": (146, 72, 42, 255),
        "pants": (78, 74, 70, 255),
        "pants_sh": (58, 54, 52, 255),
        "shoes": (58, 40, 30, 255),
        "accent": (118, 76, 46, 255),
        "style": "apron",
        "beard": True,
    })

    # Oren - village elder
    generate_character_sheet("npc_oren.png", {
        "skin": (244, 202, 172, 255),
        "skin_shadow": (218, 172, 142, 255),
        "hair": (224, 224, 232, 255),
        "hair_hi": (248, 248, 252, 255),
        "shirt": (84, 118, 168, 255),
        "shirt_sh": (62, 92, 138, 255),
        "pants": (104, 86, 68, 255),
        "pants_sh": (82, 66, 52, 255),
        "shoes": (74, 52, 38, 255),
        "accent": (162, 126, 78, 255),
        "style": "belt",
        "beard": True,
    })

    print(f"Generated Stardew-style assets in: {OUT_DIR}")
    print("Files:", sorted(os.listdir(OUT_DIR)))


if __name__ == "__main__":
    main()
