#!/usr/bin/env python3
"""
Pinenova v1.0.0 — Vibrant HD-2D Natural Palette & Architecture Pixel-Art Generator.
- Fresh Vibrant Grass (#58C42A), Clear Turquoise Water (#4CC2E0), Warm Cream Cobblestone (#DFD1B4).
- Houses & Clinics feature realistic sunlit sky-glass windows by day (warm amber glow is rendered
  dynamically by LivingAtmosphere only during dusk & night!).
"""
import math
import os
import random
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew")


def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))


def shade(rgb, factor):
    return (clamp(rgb[0] * factor), clamp(rgb[1] * factor), clamp(rgb[2] * factor))


def blend(c1, c2, t):
    return (
        clamp(c1[0] + (c2[0] - c1[0]) * t),
        clamp(c1[1] + (c2[1] - c1[1]) * t),
        clamp(c1[2] + (c2[2] - c1[2]) * t),
    )


def put(px, x, y, col, w, h):
    if 0 <= x < w and 0 <= y < h:
        if len(col) == 3:
            px[x, y] = (col[0], col[1], col[2], 255)
        else:
            a = col[3] / 255.0
            if a <= 0:
                return
            if a >= 0.999:
                px[x, y] = col
            else:
                bg = px[x, y]
                ba = bg[3] / 255.0
                out_a = a + ba * (1.0 - a)
                if out_a <= 0:
                    return
                r = int((col[0] * a + bg[0] * ba * (1.0 - a)) / out_a)
                g = int((col[1] * a + bg[1] * ba * (1.0 - a)) / out_a)
                b = int((col[2] * a + bg[2] * ba * (1.0 - a)) / out_a)
                px[x, y] = (r, g, b, clamp(out_a * 255))


# ---------------------------------------------------------------------------
# 1. VIBRANT NATURAL TERRAIN TILES (32x32)
# ---------------------------------------------------------------------------
def make_grass(variant: int):
    """Natural Studio Ghibli countryside meadow grass — painterly sunlit sage-emerald, zero crayon neon!"""
    rng = random.Random(1000 + variant * 137)
    base = (111, 158, 76)      # #6F9E4C natural Ghibli meadow green
    rich = (84, 128, 62)       # cool mossy shadow green
    bright = (142, 184, 94)    # warm sunlit olive-grass tips
    im = Image.new("RGBA", (32, 32), (*base, 255))
    px = im.load()

    for y in range(32):
        for x in range(32):
            wave = (
                math.sin(x * math.pi * 2 / 32.0 + variant * 1.1)
                * math.cos(y * math.pi * 2 / 32.0 + variant * 0.7)
            )
            n = rng.uniform(-0.028, 0.028) + wave * 0.045
            if n < -0.022:
                c = blend(base, rich, min(1.0, (-n - 0.022) * 8.5))
            elif n > 0.022:
                c = blend(base, bright, min(1.0, (n - 0.022) * 7.5))
            else:
                c = shade(base, 1.0 + n)
            px[x, y] = (*c, 255)

    # Delicate gouache grass blades
    tuft_count = 9 + variant * 2
    for _ in range(tuft_count):
        tx = rng.randint(2, 29)
        ty = rng.randint(3, 29)
        put(px, tx, ty, (76, 114, 56), 32, 32)
        put(px, tx, ty - 1, (136, 178, 92), 32, 32)
        if rng.random() < 0.65:
            put(px, tx + rng.choice([-1, 1]), ty - 1, (154, 192, 104), 32, 32)

    if variant == 2:
        for _ in range(2):
            fx, fy = rng.randint(4, 27), rng.randint(4, 27)
            put(px, fx, fy, (242, 224, 142), 32, 32)
            put(px, fx + 1, fy, (250, 246, 224), 32, 32)
            put(px, fx, fy + 1, (72, 110, 54), 32, 32)
    elif variant == 3:
        for _ in range(2):
            fx, fy = rng.randint(4, 27), rng.randint(4, 27)
            put(px, fx, fy, (236, 186, 194), 32, 32)
            put(px, fx + 1, fy, (246, 234, 174), 32, 32)
            put(px, fx, fy + 1, (72, 110, 54), 32, 32)

    im.save(os.path.join(OUT, f"grass_{variant}.png"))


def make_road(variant: int):
    """Weathered Ghibli countryside limestone cobblestones (#C8BDA5) with soft warm-slate mortar."""
    rng = random.Random(2000 + variant * 91)
    mortar = (134, 126, 112)
    im = Image.new("RGBA", (32, 32), (*mortar, 255))
    px = im.load()

    for y in range(32):
        for x in range(32):
            px[x, y] = (*shade(mortar, rng.uniform(0.95, 1.05)), 255)

    rows = [(0, 7), (8, 15), (16, 23), (24, 31)]
    for r_idx, (y0, y1) in enumerate(rows):
        offset = 4 if (r_idx % 2 == 1) else 0
        cx = -offset
        for _ in range(5):
            w = 8
            x0 = cx + 1
            x1 = cx + w - 1
            cx += w
            tone = rng.choice([
                (200, 189, 165),  # #C8BDA5 warm limestone
                (208, 198, 176),
                (188, 178, 156),
                (196, 186, 168),
            ])
            for py in range(y0 + 1, y1):
                for pxx in range(x0, x1):
                    wx = pxx % 32
                    if (py == y0 + 1 or py == y1 - 1) and (pxx == x0 or pxx == x1 - 1):
                        continue
                    if py == y0 + 1 or pxx == x0:
                        c = shade(tone, 1.07)
                    elif py == y1 - 1 or pxx == x1 - 1:
                        c = shade(tone, 0.85)
                    else:
                        c = shade(tone, rng.uniform(0.97, 1.03))
                    px[wx, py] = (*c, 255)

    if variant == 1:
        for _ in range(3):
            mx, my = rng.randint(1, 30), rng.choice([0, 8, 16, 24])
            put(px, mx, my, (112, 150, 78), 32, 32)

    im.save(os.path.join(OUT, f"road_{variant}.png"))


def make_dirt(variant: int):
    rng = random.Random(3000 + variant * 53)
    base = (154, 122, 88)
    im = Image.new("RGBA", (32, 32), (*base, 255))
    px = im.load()
    for y in range(32):
        for x in range(32):
            wave = math.sin(x * math.pi * 2 / 32.0) * math.cos(y * math.pi * 2 / 32.0) * 0.035
            c = shade(base, 1.0 + wave + rng.uniform(-0.035, 0.035))
            px[x, y] = (*c, 255)
    for _ in range(8):
        sx, sy = rng.randint(2, 29), rng.randint(2, 29)
        put(px, sx, sy, (180, 148, 112), 32, 32)
        put(px, sx, sy + 1, (124, 96, 68), 32, 32)
    im.save(os.path.join(OUT, f"dirt_{variant}.png"))


def make_sand(variant: int):
    rng = random.Random(4000 + variant * 41)
    base = (218, 200, 158)
    im = Image.new("RGBA", (32, 32), (*base, 255))
    px = im.load()
    for y in range(32):
        for x in range(32):
            ripple = math.sin((x + y * 0.5) * math.pi * 2 / 32.0) * 0.025
            c = shade(base, 1.0 + ripple + rng.uniform(-0.02, 0.02))
            px[x, y] = (*c, 255)
    for _ in range(5):
        sx, sy = rng.randint(3, 28), rng.randint(3, 28)
        put(px, sx, sy, (238, 224, 188), 32, 32)
    im.save(os.path.join(OUT, f"sand_{variant}.png"))


def make_water(variant: int):
    """Natural Studio Ghibli sky-reflecting cerulean mountain stream (#5496AF) — serene, never neon!"""
    base = (84, 150, 175)      # #5496AF serene Ghibli river blue-teal
    shallow = (122, 182, 202)  # sunlit sky reflection band
    deep = (64, 124, 150)      # tranquil river depth
    sparkle = (218, 242, 248)  # delicate sunlit water glint
    im = Image.new("RGBA", (32, 32), (*base, 255))
    px = im.load()
    phase = variant * math.pi
    for y in range(32):
        for x in range(32):
            w = math.sin(y * math.pi * 2 / 16.0 + math.sin(x * math.pi * 2 / 32.0 + phase) * 0.8)
            if w > 0.62:
                c = blend(base, shallow, (w - 0.62) / 0.38)
            elif w < -0.55:
                c = blend(base, deep, (-w - 0.55) / 0.45)
            else:
                c = base
            px[x, y] = (*c, 255)

    glints = [(6, 7, 5), (19, 15, 6), (10, 24, 4)] if variant == 0 else [(14, 6, 5), (4, 16, 6), (21, 25, 4)]
    for gx, gy, gl in glints:
        for i in range(gl):
            put(px, (gx + i) % 32, gy, sparkle, 32, 32)
            if i == gl // 2:
                put(px, (gx + i) % 32, gy - 1, (242, 250, 252), 32, 32)

    im.save(os.path.join(OUT, f"water_{variant}.png"))


def make_stone():
    rng = random.Random(6000)
    base = (146, 140, 132)
    im = Image.new("RGBA", (32, 32), (*base, 255))
    px = im.load()
    for y in range(32):
        for x in range(32):
            strata = math.sin(y * 0.5 + math.sin(x * 0.25) * 1.4) * 0.07
            c = shade(base, 1.0 + strata + rng.uniform(-0.03, 0.03))
            px[x, y] = (*c, 255)
    im.save(os.path.join(OUT, "stone_0.png"))


# ---------------------------------------------------------------------------
# 2. RUSTIC 2.5D SHADED TIMBER FENCE (32x32)
# ---------------------------------------------------------------------------
def make_fence():
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = im.load()
    for y in range(25, 31):
        for x in range(2, 30):
            dist = abs(y - 28) / 3.0
            a = int(92 * (1.0 - dist))
            put(px, x, y, (74, 101, 128, max(0, a)), 32, 32)  # #4A6580 soft contact shadow

    for ry in (11, 20):
        for x in range(0, 32):
            put(px, x, ry, (186, 142, 96), 32, 32)
            put(px, x, ry + 1, (152, 110, 72), 32, 32)
            put(px, x, ry + 2, (122, 84, 54), 32, 32)
            put(px, x, ry + 3, (82, 56, 38), 32, 32)

    for post_x in (4, 21):
        for dx in range(1, 6):
            put(px, post_x + dx, 5, (212, 168, 118), 32, 32)
        for dx in range(0, 7):
            put(px, post_x + dx, 6, (184, 140, 94), 32, 32)
        for y in range(7, 28):
            for dx in range(0, 7):
                if dx == 0:
                    c = (94, 66, 44)
                elif dx == 1:
                    c = (176, 134, 90)
                elif dx in (2, 3):
                    c = (150, 108, 72) if (y + dx) % 5 != 0 else (134, 94, 62)
                elif dx == 4:
                    c = (126, 88, 58)
                elif dx == 5:
                    c = (102, 70, 46)
                else:
                    c = (72, 48, 32)
                if y >= 25:
                    c = shade(c, 0.78)
                put(px, post_x + dx, y, c, 32, 32)
        for ry in (12, 21):
            put(px, post_x + 3, ry, (76, 82, 92), 32, 32)
            put(px, post_x + 3, ry - 1, (164, 174, 186), 32, 32)
        put(px, post_x - 1, 27, (76, 168, 38), 32, 32)
        put(px, post_x + 7, 27, (104, 198, 52), 32, 32)

    im.save(os.path.join(OUT, "prop_fence.png"))


# ---------------------------------------------------------------------------
# 3. VIBRANT HD-2D HOUSES, SHOPS & CLINIC (128x128) — Sunlit Glass Windows!
# ---------------------------------------------------------------------------
def draw_hd2d_house(
    filename: str,
    roof_base: tuple,
    roof_style: str,
    wall_base: tuple,
    timber_col: tuple,
    door_col: tuple,
    awning_colors=None,
    is_clinic: bool = False,
    barrel_side: str = "left",
):
    W, H = 128, 128
    rng = random.Random(hash(filename) & 0xFFFF)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = im.load()

    # Soft cool-slate Contact Shadow (#4A6580) directly under foundation
    for y in range(114, 125):
        for x in range(12, 118):
            dy = abs(y - 119) / 6.0
            dx = max(0.0, (abs(x - 65) - 46) / 10.0)
            a = int(105 * max(0.0, 1.0 - dy) * max(0.0, 1.0 - dx))
            put(px, x, y, (56, 78, 102, a), W, H)

    # Brick/Stone Chimney
    cx0, cx1, cy0, cy1 = 88, 104, 12, 48
    for y in range(cy0, cy1):
        for x in range(cx0, cx1):
            brick_row = (y // 4) % 2
            is_mortar = (y % 4 == 0) or ((x + brick_row * 4) % 8 == 0)
            c = (86, 76, 70) if is_mortar else shade((154, 132, 118), rng.uniform(0.92, 1.08))
            if x <= cx0 + 2:
                c = shade(c, 1.14)
            elif x >= cx1 - 3:
                c = shade(c, 0.78)
            put(px, x, y, c, W, H)
    for y in range(cy0 - 3, cy0 + 1):
        for x in range(cx0 - 2, cx1 + 2):
            c = (182, 170, 156) if y == cy0 - 3 else ((78, 70, 64) if y == cy0 else (126, 116, 108))
            put(px, x, y, c, W, H)

    # Main Front Wall + Stone Foundation
    wx0, wx1, wy0, wy1 = 18, 110, 62, 118
    for y in range(wy0, wy1):
        for x in range(wx0, wx1):
            if y >= 106:
                brow = ((y - 106) // 4) % 2
                mortar = ((y - 106) % 4 == 0) or ((x + brow * 5) % 10 == 0)
                if mortar:
                    c = (94, 86, 78)
                else:
                    c = shade((166, 158, 144), rng.uniform(0.94, 1.06))
                    if (y - 106) % 4 == 1:
                        c = shade(c, 1.12)
                    elif (y - 106) % 4 == 3:
                        c = shade(c, 0.82)
            else:
                if roof_style == "thatch":
                    seam = (y % 6 == 0)
                    c = shade(wall_base, 0.68 if seam else rng.uniform(0.95, 1.05))
                    if y % 6 == 1:
                        c = shade(c, 1.10)
                else:
                    c = shade(wall_base, rng.uniform(0.96, 1.04))

            sun_grad = 1.05 - (x - wx0) / float(wx1 - wx0) * 0.14
            c = shade(c, sun_grad)
            if y < wy0 + 8:
                shadow_t = 1.0 - (y - wy0) / 8.0
                c = shade(c, 1.0 - shadow_t * 0.36)
            if y >= wy1 - 2:
                c = shade(c, 0.76)
            put(px, x, y, c, W, H)

    # Half-timber framing beams
    beam_xs = [wx0, wx0 + 1, wx0 + 2, wx0 + 3, wx1 - 4, wx1 - 3, wx1 - 2, wx1 - 1, 50, 51, 52, 75, 76, 77]
    for y in range(wy0, 106):
        for bx in beam_xs:
            if wx0 <= bx < wx1:
                c = timber_col
                if bx in (wx0, 50, 75, wx1 - 4):
                    c = shade(timber_col, 1.16)
                elif bx in (wx0 + 3, 52, 77, wx1 - 1):
                    c = shade(timber_col, 0.78)
                if y < wy0 + 7:
                    c = shade(c, 0.74)
                put(px, bx, y, c, W, H)
    for y in range(103, 107):
        for x in range(wx0, wx1):
            put(px, x, y, shade(timber_col, 1.14 if y == 103 else (0.76 if y == 106 else 0.98)), W, H)

    # Pitched 2.5D Textured Roof
    for y in range(16, 66):
        t = (y - 16) / 50.0
        half_w = int(28 + t * 28) if roof_style == "thatch" else int(34 + t * 24)
        rx0, rx1 = 64 - half_w, 64 + half_w
        for x in range(rx0, rx1):
            light = 1.16 - t * 0.20 - ((x - rx0) / max(1.0, float(rx1 - rx0))) * 0.16
            if roof_style == "thatch":
                tier = y % 7
                bundle = math.sin(x * 1.4 + (y // 7) * 2.1) * 0.07
                c = shade(roof_base, light + bundle + (0.09 if tier == 1 else (-0.18 if tier == 6 else 0.0)))
            else:
                row_i = (y - 16) // 5
                row_y = (y - 16) % 5
                sx = (x + (row_i % 2) * 4) % 8
                c = shade(roof_base, light + rng.uniform(-0.03, 0.03))
                if row_y == 4:
                    c = shade(c, 0.66)
                elif row_y == 0:
                    c = shade(c, 1.12)
                if sx == 0:
                    c = shade(c, 0.82)
            if x <= rx0 + 2 or x >= rx1 - 3 or y >= 63:
                c = shade(timber_col, 1.12 if x <= rx0 + 2 else 0.74)
            put(px, x, y, c, W, H)

    # Ridge beam
    for y in range(14, 19):
        for x in range(34 if roof_style != "thatch" else 38, 94 if roof_style != "thatch" else 90):
            put(px, x, y, shade(timber_col, 1.24 if y == 14 else (0.76 if y == 18 else 1.0)), W, H)

    # Daytime realistic sky-glass window helper (cool reflective blue-glass — NOT yellow by day!)
    glass_top = (150, 202, 232)
    glass_bot = (92, 144, 180)

    if roof_style != "thatch" and awning_colors is None:
        dx0, dx1, dy0, dy1 = 56, 72, 28, 44
        for y in range(dy0, dy1):
            for x in range(dx0, dx1):
                if x in (dx0, dx1 - 1) or y in (dy0, dy1 - 1) or x == 64 or y == 36:
                    c = shade(timber_col, 0.88)
                else:
                    c = blend(glass_top, glass_bot, (y - dy0) / 16.0)
                    if (x - dx0) + (y - dy0) in (6, 7):
                        c = (224, 244, 255)
                put(px, x, y, c, W, H)
        for i in range(6):
            for x in range(dx0 - 2 + i, dx1 + 2 - i):
                put(px, x, dy0 - i, shade(timber_col, 1.14 if i == 5 else 0.86), W, H)

    # Recessed Oak Door + Doorstep
    for y in range(79, 118):
        for x in range(54, 74):
            if x in (54, 55, 72, 73) or y in (79, 80):
                c = shade(timber_col, 0.76)
            else:
                c = shade(door_col, 0.78 if (x % 4 == 0) else 1.0)
                if y < 84:
                    c = shade(c, 0.82)
                if (58 <= x <= 69) and ((85 <= y <= 95) or (100 <= y <= 112)):
                    if x == 58 or y in (85, 100):
                        c = shade(door_col, 0.76)
                    elif x == 69 or y in (95, 112):
                        c = shade(door_col, 1.16)
            put(px, x, y, c, W, H)
    put(px, 69, 98, (246, 214, 112), W, H)
    put(px, 70, 98, (192, 150, 62), W, H)
    for y in range(116, 121):
        for x in range(51, 77):
            c = (210, 198, 176) if y == 116 else ((166, 154, 136) if y < 120 else (106, 98, 86))
            put(px, x, y, c, W, H)

    # Unlit brass wall lantern beside door (warm glow added dynamically at dusk/night!)
    lx, ly = 78, 86
    put(px, lx, ly - 2, (74, 68, 64), W, H)
    put(px, lx + 1, ly - 2, (74, 68, 64), W, H)
    for dy in range(0, 4):
        for dx in range(0, 3):
            c = (192, 224, 240) if (dx == 1 and dy in (1, 2)) else (164, 130, 74)
            put(px, lx + dx, ly + dy, c, W, H)
    put(px, lx + 1, ly + 4, (74, 68, 64), W, H)

    # Left & Right Multi-pane Sunlit Glass Windows with Shutters & Flower Boxes
    for wx in (26, 84):
        wy = 76
        for sy in range(wy, wy + 18):
            for sx in (wx - 3, wx - 2, wx + 18, wx + 19):
                put(px, sx, sy, shade(timber_col, 1.08 if sy % 3 != 0 else 0.82), W, H)
        for py in range(wy, wy + 18):
            for pxx in range(wx, wx + 18):
                if pxx in (wx, wx + 1, wx + 16, wx + 17) or py in (wy, wy + 1, wy + 16, wy + 17):
                    c = shade(timber_col, 0.84)
                elif pxx in (wx + 8, wx + 9) or py in (wy + 8, wy + 9):
                    c = shade(timber_col, 0.94)
                else:
                    g_t = (py - wy) / 18.0
                    c = blend(glass_top, glass_bot, g_t)
                    if (pxx - wx) + (py - wy) in (7, 8):
                        c = (232, 248, 255)
                put(px, pxx, py, c, W, H)
        for py in range(wy + 18, wy + 22):
            for pxx in range(wx - 1, wx + 19):
                put(px, pxx, py, shade(timber_col, 1.12 if py == wy + 18 else 0.80), W, H)
        for fx in range(wx, wx + 18, 2):
            put(px, fx, wy + 17, (72, 168, 46), W, H)
            put(px, fx + 1, wy + 16, (104, 204, 62), W, H)
            if fx % 4 == 0:
                fcol = (255, 114, 126) if not is_clinic else (112, 224, 246)
                put(px, fx, wy + 16, fcol, W, H)

    if awning_colors:
        c1, c2 = awning_colors
        for y in range(62, 75):
            for x in range(16, 112):
                stripe = ((x - 16) // 8) % 2
                base = c1 if stripe == 0 else c2
                fac = 1.10 - (y - 62) / 13.0 * 0.22
                if y == 74:
                    fac = 0.72
                put(px, x, y, shade(base, fac), W, H)

    if is_clinic:
        for y in range(64, 76):
            for x in range(58, 70):
                put(px, x, y, (248, 250, 252), W, H)
        for i in range(61, 67):
            put(px, i, 69, (228, 56, 62), W, H)
            put(px, i, 70, (228, 56, 62), W, H)
            put(px, 63, 66 + (i - 60), (228, 56, 62), W, H)
            put(px, 64, 66 + (i - 60), (228, 56, 62), W, H)

    # Cozy Wooden Barrel beside house
    bx = 10 if barrel_side == "left" else 107
    by = 102
    for y in range(by, by + 16):
        for x in range(bx, bx + 11):
            if (y == by or y == by + 15) and (x in (bx, bx + 10)):
                continue
            hoop = y in (by + 4, by + 11)
            if hoop:
                c = (94, 102, 112) if x < bx + 5 else (64, 70, 78)
            else:
                fac = 1.14 - (x - bx) / 11.0 * 0.38
                if x % 3 == 0:
                    fac *= 0.86
                c = shade((160, 112, 72), fac)
            put(px, x, y, c, W, H)

    im.save(os.path.join(OUT, filename))


# ---------------------------------------------------------------------------
# 4. VIBRANT LUSH HD-2D TREES
# ---------------------------------------------------------------------------
def draw_hd2d_tree(filename: str, w: int, h: int, leaf_palette: tuple, pine: bool = False, fruits=None):
    rng = random.Random(hash(filename) & 0xFFFF)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()

    dark_leaf, mid_leaf, light_leaf, sun_leaf = leaf_palette
    cx = w // 2
    trunk_w = max(6, w // 7)
    trunk_top = int(h * 0.48)
    trunk_bot = h - 6

    for y in range(trunk_bot - 2, h - 1):
        for x in range(cx - trunk_w * 2, cx + trunk_w * 2):
            dx = (x - cx) / max(1.0, trunk_w * 2.0)
            dy = (y - (trunk_bot + 1)) / 4.5
            d = dx * dx + dy * dy
            if d < 1.0:
                put(px, x, y, (64, 92, 120, int(92 * (1.0 - d))), w, h)

    for y in range(trunk_top, trunk_bot + 1):
        flare = int(max(0, (y - (trunk_bot - 8)) * 0.45))
        half = trunk_w // 2 + flare
        for x in range(cx - half, cx + half + 1):
            t = (x - (cx - half)) / max(1.0, float(half * 2))
            fac = 1.18 - t * 0.46
            if (x * 3 + y // 3) % 5 == 0:
                fac *= 0.82
            if y < trunk_top + 6:
                fac *= 0.72
            put(px, x, y, shade((126, 86, 56), fac), w, h)

    clusters = []
    if pine:
        tiers = 4 if h < 90 else 5
        for i in range(tiers):
            ty = int(h * 0.14 + i * (h * 0.56 / tiers))
            rx = int((w * 0.18) + i * (w * 0.085))
            ry = int(h * 0.13)
            clusters.append((cx, ty, rx, ry))
            clusters.append((cx - rx // 2, ty + 3, rx // 2 + 2, ry - 2))
            clusters.append((cx + rx // 2, ty + 3, rx // 2 + 2, ry - 2))
    else:
        r_main = int(w * 0.34)
        clusters = [
            (cx, int(h * 0.36), r_main, int(r_main * 0.85)),
            (cx - int(w * 0.18), int(h * 0.42), int(r_main * 0.72), int(r_main * 0.68)),
            (cx + int(w * 0.18), int(h * 0.43), int(r_main * 0.72), int(r_main * 0.68)),
            (cx - int(w * 0.12), int(h * 0.24), int(r_main * 0.68), int(r_main * 0.62)),
            (cx + int(w * 0.12), int(h * 0.26), int(r_main * 0.64), int(r_main * 0.60)),
            (cx, int(h * 0.20), int(r_main * 0.56), int(r_main * 0.52)),
        ]

    for (ccx, ccy, rx, ry) in clusters:
        for y in range(ccy - ry - 1, ccy + ry + 2):
            for x in range(ccx - rx - 1, ccx + rx + 2):
                nx = (x - ccx) / max(1.0, float(rx))
                ny = (y - ccy) / max(1.0, float(ry))
                if nx * nx + ny * ny + rng.uniform(-0.16, 0.16) <= 1.0:
                    sun = -(nx * 0.62 + ny * 0.78) + rng.uniform(-0.20, 0.20)
                    if sun > 0.52:
                        c = sun_leaf
                    elif sun > 0.08:
                        c = light_leaf
                    elif sun > -0.35:
                        c = mid_leaf
                    else:
                        c = dark_leaf
                    put(px, x, y, c, w, h)

    if fruits:
        for _ in range(7):
            fx = cx + rng.randint(-int(w * 0.26), int(w * 0.26))
            fy = int(h * 0.34) + rng.randint(-int(h * 0.16), int(h * 0.14))
            if 2 <= fx < w - 2 and 2 <= fy < h - 2 and px[fx, fy][3] > 200:
                put(px, fx, fy, blend(fruits, (255, 255, 240), 0.45), w, h)
                put(px, fx + 1, fy, fruits, w, h)
                put(px, fx, fy + 1, shade(fruits, 0.78), w, h)
                put(px, fx + 1, fy + 1, shade(fruits, 0.62), w, h)

    im.save(os.path.join(OUT, filename))


def main():
    print("Generating Vibrant HD-2D Natural Palette & Daytime-Glass Architecture...")
    for i in range(4):
        make_grass(i)
    for i in range(2):
        make_road(i)
        make_dirt(i)
        make_sand(i)
        make_water(i)
    make_stone()
    make_fence()

    draw_hd2d_house("house_cabin_straw.png", (196, 162, 98), "thatch", (148, 110, 76), (102, 70, 48), (114, 78, 52), barrel_side="left")
    draw_hd2d_house("house_cottage_red.png", (174, 78, 68), "shingle", (234, 224, 204), (108, 78, 56), (124, 86, 58), barrel_side="right")
    draw_hd2d_house("house_cottage_blue.png", (78, 118, 152), "slate", (230, 226, 216), (102, 82, 64), (116, 84, 58), barrel_side="left")
    draw_hd2d_house("house_cottage_green.png", (82, 134, 86), "shingle", (236, 228, 208), (106, 76, 54), (120, 84, 56), barrel_side="right")
    draw_hd2d_house("shop_koperasi.png", (162, 98, 64), "shingle", (238, 228, 204), (104, 74, 50), (122, 84, 54), awning_colors=((188, 72, 64), (244, 238, 222)), barrel_side="left")
    draw_hd2d_house("clinic_building.png", (70, 138, 144), "slate", (240, 238, 232), (104, 114, 122), (118, 98, 80), is_clinic=True, barrel_side="right")

    # Studio Ghibli gouache foliage palettes (cool forest-teal shadow -> warm sunlit sage/gold canopy!)
    oak_pal = ((44, 86, 58), (68, 118, 66), (104, 152, 76), (154, 188, 96))
    pine_pal = ((34, 72, 64), (52, 102, 78), (78, 132, 94), (118, 162, 112))
    cherry_pal = ((154, 82, 104), (198, 124, 146), (232, 170, 188), (248, 214, 224))
    maple_pal = ((146, 62, 42), (192, 98, 54), (224, 142, 68), (242, 192, 104))

    draw_hd2d_tree("tree_oak.png", 48, 64, oak_pal)
    draw_hd2d_tree("tree_giant_oak.png", 96, 112, oak_pal)
    draw_hd2d_tree("tree_pine.png", 48, 64, pine_pal, pine=True)
    draw_hd2d_tree("tree_giant_pine.png", 80, 112, pine_pal, pine=True)
    draw_hd2d_tree("tree_apple.png", 56, 72, oak_pal, fruits=(242, 64, 58))
    draw_hd2d_tree("tree_cherry.png", 64, 80, cherry_pal)
    draw_hd2d_tree("tree_maple.png", 64, 80, maple_pal)
    print("Done! Vibrant HD-2D palette assets generated.")


if __name__ == "__main__":
    main()
