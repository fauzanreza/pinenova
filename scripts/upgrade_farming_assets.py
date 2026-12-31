#!/usr/bin/env python3
"""
Pinenova — Mature Agriculture Asset Generator.
Generates crisp, vibrant, Stardew/HD-2D-grade pixel art (soft colored outlines, zero harsh black blobs) for:
- 7 crops x 3 growth stages (32x32): wheat, strawberry, corn, coffee, carrot, tomato, pumpkin
- 14 item icons (16x16): seeds + harvested veggies/fruits for all 7 crops
- Rich dark wet-soil tilled overlay texture (32x32)
"""
import math
import os
import random
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew")
ITEMS = os.path.join(OUT, "items")
os.makedirs(ITEMS, exist_ok=True)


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
    xi, yi = int(round(x)), int(round(y))
    if 0 <= xi < w and 0 <= yi < h:
        if len(col) == 3:
            px[xi, yi] = (col[0], col[1], col[2], 255)
        else:
            a = col[3] / 255.0
            if a <= 0:
                return
            if a >= 0.999:
                px[xi, yi] = col
            else:
                bg = px[xi, yi]
                ba = bg[3] / 255.0
                out_a = a + ba * (1.0 - a)
                if out_a <= 0:
                    return
                r = int((col[0] * a + bg[0] * ba * (1.0 - a)) / out_a)
                g = int((col[1] * a + bg[1] * ba * (1.0 - a)) / out_a)
                b = int((col[2] * a + bg[2] * ba * (1.0 - a)) / out_a)
                px[xi, yi] = (r, g, b, clamp(out_a * 255))


def fill_ellipse(px, cx, cy, rx, ry, col_fn, w, h):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            nx = (x - cx) / max(0.5, rx)
            ny = (y - cy) / max(0.5, ry)
            d = nx * nx + ny * ny
            if d <= 1.0:
                put(px, x, y, col_fn(nx, ny, d), w, h)


def soft_outline(im, tint=(38, 28, 18)):
    w, h = im.size
    src = im.load()
    out = im.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] < 40:
                samples = []
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 210:
                        samples.append(src[nx, ny][:3])
                if samples:
                    avg = tuple(sum(s[i] for s in samples) // len(samples) for i in range(3))
                    dark = blend(shade(avg, 0.42), tint, 0.35)
                    dst[x, y] = (*dark, 255)
    return out


def make_soil_patch(wet: bool = False):
    """Creates a neat 32x32 furrowed farmland mound (dry warm brown or dark moist watered earth)."""
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = im.load()
    rng = random.Random(777 if wet else 333)
    base = (68, 44, 28) if wet else (138, 96, 62)
    hi = (88, 60, 38) if wet else (164, 118, 78)
    sh = (46, 28, 18) if wet else (106, 70, 44)
    for y in range(5, 29):
        for x in range(3, 29):
            dx = (x - 16) / 13.0
            dy = (y - 17) / 12.0
            if dx * dx + dy * dy <= 1.05:
                furrow = (y % 5 == 0)
                c = sh if furrow else (hi if y % 5 == 2 else base)
                c = shade(c, rng.uniform(0.94, 1.06))
                put(px, x, y, (*c, 220 if wet else 190), 32, 32)
    im.save(os.path.join(OUT, "soil_wet.png" if wet else "soil_dry.png"))


def save_crop(name: str, stage: int, draw_fn):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    px = im.load()
    draw_fn(px, 32, 32)
    im = soft_outline(im)
    im.save(os.path.join(OUT, f"crop_{name}_{stage}.png"))


# Shared green palettes
G_DK = (42, 96, 40)
G_MID = (68, 146, 52)
G_HI = (118, 196, 74)
G_SUN = (164, 224, 96)


def draw_sprout(px, w, h, seed_col=(186, 154, 102), dot_col=None, big_dots=False):
    # Colored fruit/vegetable marker dots scattered clearly on the soil mound so every seed is instantly identifiable!
    dc = dot_col or seed_col
    hi = blend(dc, (255, 255, 245), 0.35)
    sh = shade(dc, 0.72)
    spots = ((10, 23), (15, 25), (21, 23), (12, 26), (19, 26))
    for sx, sy in spots:
        put(px, sx, sy, hi, w, h)
        put(px, sx + 1, sy, dc, w, h)
        put(px, sx, sy + 1, dc, w, h)
        put(px, sx + 1, sy + 1, sh, w, h)
        if big_dots:
            put(px, sx + 2, sy, sh, w, h)
    # Center delicate stem & cotyledon leaves
    for y in range(19, 25):
        put(px, 16, y, G_MID, w, h)
    fill_ellipse(px, 13, 18, 2.8, 1.8, lambda nx, ny, d: G_HI if ny < 0 else G_MID, w, h)
    fill_ellipse(px, 19, 18, 2.8, 1.8, lambda nx, ny, d: G_SUN if ny < 0 else G_HI, w, h)


def draw_wheat(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (218, 186, 104), dot_col=(244, 206, 98))
            return
        if stage == 1:
            for sx in (10, 14, 18, 22):
                for y in range(11, 28):
                    lean = int(math.sin((28 - y) * 0.2 + sx) * 1.2)
                    put(px, sx + lean, y, G_MID if y > 18 else G_HI, w, h)
                    put(px, sx + lean + 1, y, G_DK if y > 22 else G_MID, w, h)
            return
        # Stage 2: lush tall golden wheat sheaves!
        for sx in (9, 13, 17, 21, 24):
            for y in range(5, 28):
                lean = int(math.sin((28 - y) * 0.14 + sx * 0.5) * 1.4)
                if y >= 15:
                    put(px, sx + lean, y, (132, 164, 62), w, h)
                    put(px, sx + lean + 1, y, (96, 130, 48), w, h)
                else:
                    # Plump golden grain head
                    c = (250, 214, 92) if (y % 2 == 0) else (228, 176, 56)
                    put(px, sx + lean, y, c, w, h)
                    put(px, sx + lean + 1, y, (255, 236, 142) if y < 9 else (206, 152, 42), w, h)
                    if y % 3 == 0:
                        put(px, sx + lean - 1, y, (242, 198, 76), w, h)
    save_crop("wheat", stage, fn)


def draw_strawberry(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (206, 152, 112), dot_col=(252, 92, 134))
            return
        # Lush leafy bush
        for cx, cy, rx, ry in ((11, 21, 5.2, 4.4), (20, 21, 5.2, 4.4), (16, 17, 6.2, 5.0)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            # Cute white strawberry blossoms with yellow centers
            for bx, by in ((12, 17), (19, 16), (16, 21)):
                put(px, bx, by, (252, 214, 72), w, h)
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    put(px, bx + dx, by + dy, (252, 248, 242), w, h)
            return
        # Stage 2: glossy ruby-red strawberries bursting from bush!
        for bx, by in ((10, 21), (16, 18), (22, 21), (15, 24)):
            fill_ellipse(px, bx, by, 2.8, 3.2, lambda nx, ny, d: (248, 78, 86) if ny < 0 else (206, 36, 48), w, h)
            put(px, bx - 1, by - 1, (255, 196, 200), w, h)  # shine
            put(px, bx, by + 1, (248, 224, 148), w, h)      # seed
            put(px, bx, by - 3, G_HI, w, h)                 # green calyx
    save_crop("strawberry", stage, fn)


def draw_corn(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (238, 202, 78), dot_col=(255, 238, 52))
            return
        # Tall stalk
        stalk_top = 12 if stage == 1 else 5
        for y in range(stalk_top, 29):
            put(px, 15, y, G_HI, w, h)
            put(px, 16, y, G_MID, w, h)
            put(px, 17, y, G_DK, w, h)
        # Sweeping arched corn leaves
        leaf_ys = (20, 16) if stage == 1 else (23, 18, 12)
        for ly in leaf_ys:
            for i in range(7):
                put(px, 14 - i, ly - int(math.sin(i * 0.45) * 2.5), G_HI if i < 4 else G_MID, w, h)
                put(px, 14 - i, ly + 1 - int(math.sin(i * 0.45) * 2.5), G_DK, w, h)
                put(px, 18 + i, ly - int(math.sin(i * 0.45) * 2.5), G_HI if i < 4 else G_MID, w, h)
                put(px, 18 + i, ly + 1 - int(math.sin(i * 0.45) * 2.5), G_DK, w, h)
        if stage == 2:
            # Tassel on top
            for tx in (14, 16, 18):
                put(px, tx, 3, (238, 204, 118), w, h)
                put(px, tx, 4, (218, 176, 86), w, h)
            # Two bright golden corn cobs!
            for cx, cy in ((12, 16), (20, 14)):
                fill_ellipse(px, cx, cy, 2.4, 4.0, lambda nx, ny, d: (255, 224, 78) if (nx + ny) < 0 else (234, 178, 38), w, h)
                put(px, cx - 1, cy - 1, (255, 248, 182), w, h)
    save_crop("corn", stage, fn)


def draw_coffee(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (112, 74, 46), dot_col=(118, 66, 38))
            return
        # Woody trunk + deep emerald glossy bush
        for y in range(21, 29):
            put(px, 15, y, (108, 72, 46), w, h)
            put(px, 16, y, (84, 54, 34), w, h)
        c_dk, c_mid, c_hi = (28, 78, 42), (46, 118, 56), (78, 162, 76)
        for cx, cy, rx, ry in ((11, 18, 5.2, 5.2), (21, 18, 5.2, 5.2), (16, 13, 6.2, 5.6)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: c_hi if ny < -0.2 else (c_mid if ny < 0.45 else c_dk), w, h)
        if stage == 2:
            # Clusters of glossy ruby coffee cherries
            for bx, by in ((11, 15), (13, 20), (16, 11), (19, 17), (22, 15), (17, 19)):
                fill_ellipse(px, bx, by, 1.8, 1.8, lambda nx, ny, d: (224, 54, 58) if ny < 0 else (154, 28, 36), w, h)
                put(px, bx - 0.5, by - 0.5, (255, 190, 190), w, h)
    save_crop("coffee", stage, fn)


def draw_carrot(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (192, 164, 122), dot_col=(255, 162, 48))
            return
        # Feathery lush green carrot tops
        spread = 4 if stage == 1 else 6
        top_y = 14 if stage == 1 else 9
        for i in range(-spread, spread + 1, 2):
            for y in range(top_y + abs(i) // 2, 23):
                put(px, 16 + i + (1 if y < 16 and i > 0 else (-1 if y < 16 and i < 0 else 0)), y, G_HI if y < 17 else G_MID, w, h)
        if stage == 2:
            # Plump orange carrot roots peeking boldly out of the soil!
            for cx, cy in ((12, 24), (20, 24)):
                fill_ellipse(px, cx, cy, 3.0, 3.8, lambda nx, ny, d: (252, 154, 52) if nx < 0 else (218, 108, 28), w, h)
                put(px, cx - 1, cy - 1, (255, 206, 118), w, h)
            fill_ellipse(px, 16, 23, 3.4, 4.2, lambda nx, ny, d: (255, 164, 56) if nx < 0 else (226, 114, 30), w, h)
            put(px, 15, 21, (255, 224, 148), w, h)
    save_crop("carrot", stage, fn)


def draw_tomato(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (198, 174, 118), dot_col=(236, 46, 40))
            return
        # Wooden garden stake behind tomato vine
        for y in range(7, 29):
            put(px, 16, y, (148, 104, 64), w, h)
            put(px, 17, y, (112, 76, 46), w, h)
        # Vine foliage
        for cx, cy, rx, ry in ((12, 20, 4.8, 4.4), (20, 20, 4.8, 4.4), (16, 14, 5.4, 4.8)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            # Tiny yellow blossoms
            for bx, by in ((12, 16), (20, 15), (15, 21)):
                put(px, bx, by, (252, 224, 68), w, h)
                put(px, bx + 1, by, (255, 244, 148), w, h)
            return
        # Stage 2: plump glossy crimson tomatoes!
        for bx, by in ((11, 20), (16, 13), (21, 19), (15, 23)):
            fill_ellipse(px, bx, by, 2.9, 2.7, lambda nx, ny, d: (242, 62, 54) if ny < 0 else (188, 32, 30), w, h)
            put(px, bx - 1, by - 1, (255, 198, 192), w, h)
            put(px, bx, by - 2, G_HI, w, h)
    save_crop("tomato", stage, fn)


def draw_pumpkin(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (238, 222, 182), dot_col=(214, 92, 20), big_dots=True)
            return
        # Sprawling broad pumpkin leaves
        for cx, cy, rx, ry in ((9, 22, 5.2, 3.8), (23, 22, 5.2, 3.8), (16, 16, 6.2, 4.0)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            # Small golden flower + tiny green gourd
            fill_ellipse(px, 16, 23, 4.2, 3.4, lambda nx, ny, d: G_HI if ny < 0 else G_MID, w, h)
            put(px, 12, 15, (252, 214, 62), w, h)
            put(px, 13, 15, (255, 240, 136), w, h)
            return
        # Stage 2: plump ribbed golden-orange harvest pumpkin!
        fill_ellipse(px, 11, 22, 4.4, 5.4, lambda nx, ny, d: (242, 134, 38) if nx < 0 else (196, 94, 24), w, h)
        fill_ellipse(px, 21, 22, 4.4, 5.4, lambda nx, ny, d: (242, 134, 38) if nx < 0 else (196, 94, 24), w, h)
        fill_ellipse(px, 16, 22, 4.6, 5.8, lambda nx, ny, d: (255, 164, 52) if ny < -0.1 else (228, 118, 30), w, h)
        put(px, 14, 19, (255, 224, 148), w, h)
        # Curled woody green stem
        for sx, sy in ((16, 14), (16, 15), (17, 13), (18, 13)):
            put(px, sx, sy, (72, 114, 46), w, h)
    save_crop("pumpkin", stage, fn)


def draw_cabbage(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (134, 239, 172), dot_col=(134, 239, 172))
            return
        if stage == 1:
            for cx, cy, rx, ry in ((11, 22, 4.8, 3.6), (21, 22, 4.8, 3.6), (16, 19, 5.4, 4.2)):
                fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: (134, 224, 142) if ny < 0 else (68, 162, 86), w, h)
            return
        # Stage 2: plump layered fresh green cabbage head!
        for cx, cy, rx, ry in ((9, 22, 5.2, 4.2), (23, 22, 5.2, 4.2), (16, 24, 6.2, 4.4)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: (96, 194, 108) if ny < 0 else (48, 132, 66), w, h)
        fill_ellipse(px, 16, 20, 6.0, 5.6, lambda nx, ny, d: (178, 242, 174) if d < 0.35 else ((124, 218, 132) if ny < 0.2 else (72, 168, 86)), w, h)
        for vx, vy in ((13, 18), (15, 17), (18, 18), (16, 21)):
            put(px, vx, vy, (220, 252, 214), w, h)
    save_crop("cabbage", stage, fn)


def draw_eggplant(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (168, 85, 247), dot_col=(168, 85, 247))
            return
        for cx, cy, rx, ry in ((11, 20, 5.0, 4.6), (21, 20, 5.0, 4.6), (16, 15, 5.8, 5.0)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            for bx, by in ((12, 16), (20, 17), (16, 20)):
                put(px, bx, by, (216, 180, 254), w, h)
                put(px, bx + 1, by, (192, 132, 252), w, h)
            return
        # Stage 2: glossy deep-purple hanging eggplants!
        for bx, by in ((11, 21), (16, 18), (21, 21)):
            fill_ellipse(px, bx, by, 2.7, 4.0, lambda nx, ny, d: (147, 51, 234) if nx < 0 else (88, 28, 135), w, h)
            put(px, bx - 1, by - 1, (233, 213, 255), w, h)
            put(px, bx, by - 4, G_HI, w, h)
    save_crop("eggplant", stage, fn)


def draw_chili(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (255, 59, 48), dot_col=(255, 59, 48))
            return
        for cx, cy, rx, ry in ((12, 21, 4.8, 4.4), (20, 21, 4.8, 4.4), (16, 16, 5.5, 4.8)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            for bx, by in ((13, 17), (19, 16), (16, 21)):
                put(px, bx, by, (255, 250, 240), w, h)
                put(px, bx, by + 1, (254, 240, 138), w, h)
            return
        # Stage 2: bright fiery hanging red chili peppers!
        for bx, by in ((10, 21), (15, 19), (21, 20), (18, 24)):
            for dy in range(5):
                curve = 1 if dy >= 3 else 0
                put(px, bx + curve, by + dy - 2, (255, 68, 52) if dy < 3 else (210, 28, 28), w, h)
                if dy < 3:
                    put(px, bx + 1, by + dy - 2, (235, 36, 32), w, h)
            put(px, bx, by - 2, (255, 186, 168), w, h)
            put(px, bx, by - 3, G_HI, w, h)
    save_crop("chili", stage, fn)


def draw_watermelon(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (251, 113, 133), dot_col=(251, 113, 133), big_dots=True)
            return
        for cx, cy, rx, ry in ((9, 22, 5.2, 3.8), (23, 22, 5.2, 3.8), (16, 16, 6.2, 4.0)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            fill_ellipse(px, 16, 23, 4.0, 3.4, lambda nx, ny, d: (74, 186, 86) if ny < 0 else (38, 124, 52), w, h)
            put(px, 11, 15, (253, 224, 71), w, h)
            return
        # Stage 2: giant glossy striped summer watermelon!
        def melon_col(nx, ny, d):
            stripe = abs(math.sin((nx * 3.8))) > 0.62
            if stripe:
                return (22, 92, 42) if ny > -0.2 else (36, 126, 56)
            return (96, 206, 98) if ny < -0.15 else (52, 162, 68)
        fill_ellipse(px, 16, 22, 7.2, 5.8, melon_col, w, h)
        put(px, 13, 19, (206, 252, 198), w, h)
        put(px, 14, 18, (206, 252, 198), w, h)
        put(px, 16, 15, (72, 124, 48), w, h)
    save_crop("watermelon", stage, fn)


def draw_blueberry(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (59, 130, 246), dot_col=(59, 130, 246))
            return
        b_dk, b_mid, b_hi = (34, 88, 56), (54, 132, 78), (94, 178, 108)
        for cx, cy, rx, ry in ((11, 20, 5.2, 4.8), (21, 20, 5.2, 4.8), (16, 15, 6.4, 5.2)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: b_hi if ny < -0.2 else (b_mid if ny < 0.45 else b_dk), w, h)
        if stage == 1:
            for bx, by in ((12, 16), (19, 15), (16, 20)):
                put(px, bx, by, (238, 246, 255), w, h)
                put(px, bx + 1, by, (191, 219, 254), w, h)
            return
        # Stage 2: clusters of bright royal-blue blueberries!
        for bx, by in ((10, 19), (13, 22), (16, 14), (19, 18), (22, 21), (16, 21)):
            fill_ellipse(px, bx, by, 2.0, 2.0, lambda nx, ny, d: (96, 165, 250) if ny < 0 else (37, 99, 235), w, h)
            put(px, bx - 1, by - 1, (219, 234, 254), w, h)
    save_crop("blueberry", stage, fn)


def draw_grape(stage):
    def fn(px, w, h):
        if stage == 0:
            draw_sprout(px, w, h, (124, 58, 237), dot_col=(124, 58, 237))
            return
        # Wooden vineyard trellis
        for y in range(6, 29):
            put(px, 11, y, (142, 98, 60), w, h)
            put(px, 21, y, (124, 84, 50), w, h)
        for x in range(10, 23):
            put(px, x, 10, (152, 106, 66), w, h)
            put(px, x, 17, (132, 90, 56), w, h)
        for cx, cy, rx, ry in ((12, 14, 4.6, 4.0), (20, 14, 4.6, 4.0), (16, 11, 5.4, 4.2)):
            fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: G_HI if ny < -0.2 else (G_MID if ny < 0.45 else G_DK), w, h)
        if stage == 1:
            return
        # Stage 2: hanging clusters of rich violet grapes!
        for cx, cy in ((12, 19), (19, 18)):
            for dx, dy in ((-1, 0), (1, 0), (0, 1), (-1, 2), (1, 2), (0, 3), (0, 4)):
                put(px, cx + dx, cy + dy, (168, 85, 247) if dy < 2 else (109, 40, 217), w, h)
            put(px, cx - 1, cy, (233, 213, 255), w, h)
    save_crop("grape", stage, fn)


# ---------------------------------------------------------------------------
# 16x16 Crisp Item Icons (Seed packets + Harvested Crops)
# ---------------------------------------------------------------------------
def save_seed_icon(name: str, accent: tuple):
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = im.load()
    # Cute cream paper seed packet with folded top & crop emblem color
    for y in range(2, 15):
        for x in range(3, 13):
            if y <= 4:
                c = shade(accent, 1.12 if y == 2 else 0.92)
            elif 6 <= y <= 11 and 5 <= x <= 10:
                c = accent
            else:
                c = (244, 232, 206) if x < 11 else (218, 200, 168)
            put(px, x, y, c, 16, 16)
    put(px, 7, 7, shade(accent, 1.35), 16, 16)
    im = soft_outline(im, (52, 38, 26))
    im.save(os.path.join(ITEMS, f"{name}_seed.png"))


def save_icon(filename: str, draw_fn):
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = im.load()
    draw_fn(px)
    im = soft_outline(im)
    im.save(os.path.join(ITEMS, filename))


def main():
    make_soil_patch(False)
    make_soil_patch(True)
    for st in (0, 1, 2):
        draw_wheat(st)
        draw_strawberry(st)
        draw_corn(st)
        draw_coffee(st)
        draw_carrot(st)
        draw_tomato(st)
        draw_pumpkin(st)
        draw_cabbage(st)
        draw_eggplant(st)
        draw_chili(st)
        draw_watermelon(st)
        draw_blueberry(st)
        draw_grape(st)

    # Seed packets (16x16)
    save_seed_icon("wheat", (236, 192, 68))
    save_seed_icon("strawberry", (228, 58, 66))
    save_seed_icon("corn", (246, 206, 56))
    save_seed_icon("coffee", (156, 52, 46))
    save_seed_icon("carrot", (242, 134, 42))
    save_seed_icon("tomato", (232, 54, 48))
    save_seed_icon("pumpkin", (238, 128, 34))
    save_seed_icon("cabbage", (112, 214, 132))
    save_seed_icon("eggplant", (154, 62, 226))
    save_seed_icon("chili", (242, 48, 42))
    save_seed_icon("watermelon", (64, 178, 84))
    save_seed_icon("blueberry", (59, 130, 246))
    save_seed_icon("grape", (124, 58, 237))

    # Harvest icons (16x16)
    save_icon("wheat.png", lambda px: [put(px, 6 + i // 3, 13 - i, (246, 204, 72) if i > 4 else (132, 168, 54), 16, 16) for i in range(11)] + [put(px, 8 + i // 4, 13 - i, (255, 224, 102) if i > 4 else (106, 146, 46), 16, 16) for i in range(11)])
    save_icon("strawberry.png", lambda px: (fill_ellipse(px, 8, 9, 4.2, 4.5, lambda nx, ny, d: (246, 68, 76) if ny < 0 else (202, 32, 44), 16, 16), [put(px, x, 4, G_HI, 16, 16) for x in (6, 7, 8, 9, 10)], put(px, 6, 7, (255, 198, 200), 16, 16), put(px, 9, 10, (252, 224, 142), 16, 16)))
    save_icon("corn.png", lambda px: (fill_ellipse(px, 8, 8, 3.2, 5.4, lambda nx, ny, d: (255, 224, 78) if nx < 0 else (232, 174, 34), 16, 16), [put(px, 5, y, G_MID, 16, 16) for y in (9, 10, 11, 12)], [put(px, 11, y, G_MID, 16, 16) for y in (9, 10, 11, 12)], put(px, 7, 6, (255, 248, 192), 16, 16)))
    save_icon("coffee_bean.png", lambda px: (fill_ellipse(px, 8, 8, 4.2, 5.0, lambda nx, ny, d: (128, 78, 46) if nx < 0 else (84, 48, 28), 16, 16), [put(px, 8, y, (46, 26, 16), 16, 16) for y in (4, 5, 6, 7, 8, 9, 10, 11)], put(px, 6, 6, (176, 122, 82), 16, 16)))
    save_icon("carrot.png", lambda px: (fill_ellipse(px, 7, 9, 3.2, 4.8, lambda nx, ny, d: (252, 146, 44) if nx < 0 else (218, 104, 24), 16, 16), [put(px, x, y, G_HI, 16, 16) for x, y in ((6, 3), (7, 4), (8, 3), (9, 4), (7, 2))], put(px, 6, 7, (255, 214, 134), 16, 16)))
    save_icon("tomato.png", lambda px: (fill_ellipse(px, 8, 9, 4.8, 4.2, lambda nx, ny, d: (242, 62, 52) if ny < 0 else (192, 32, 28), 16, 16), [put(px, x, 4, G_HI, 16, 16) for x in (6, 7, 8, 9)], put(px, 6, 7, (255, 200, 192), 16, 16)))
    save_icon("pumpkin.png", lambda px: (fill_ellipse(px, 5, 9, 3.2, 4.2, lambda nx, ny, d: (238, 126, 32), 16, 16), fill_ellipse(px, 11, 9, 3.2, 4.2, lambda nx, ny, d: (218, 106, 24), 16, 16), fill_ellipse(px, 8, 9, 3.4, 4.6, lambda nx, ny, d: (255, 164, 52) if ny < 0 else (228, 116, 28), 16, 16), [put(px, x, y, (72, 118, 46), 16, 16) for x, y in ((8, 3), (8, 4), (9, 3))], put(px, 7, 7, (255, 224, 148), 16, 16)))
    save_icon("cabbage.png", lambda px: (fill_ellipse(px, 8, 8, 5.2, 5.0, lambda nx, ny, d: (168, 240, 164) if d < 0.4 else ((96, 198, 112) if ny < 0 else (52, 148, 72)), 16, 16), put(px, 6, 6, (224, 254, 218), 16, 16), put(px, 9, 9, (192, 248, 186), 16, 16)))
    save_icon("eggplant.png", lambda px: (fill_ellipse(px, 8, 9, 3.6, 4.8, lambda nx, ny, d: (147, 51, 234) if nx < 0 else (88, 28, 135), 16, 16), [put(px, x, 4, G_HI, 16, 16) for x in (6, 7, 8, 9)], put(px, 7, 3, G_MID, 16, 16), put(px, 6, 7, (233, 213, 255), 16, 16)))
    save_icon("chili.png", lambda px: ([put(px, 7 + (i // 3), 4 + i, (255, 58, 46) if i < 6 else (206, 24, 24), 16, 16) for i in range(9)], [put(px, 8 + (i // 3), 4 + i, (232, 34, 30), 16, 16) for i in range(7)], put(px, 7, 3, G_HI, 16, 16), put(px, 6, 3, G_MID, 16, 16), put(px, 7, 5, (255, 192, 178), 16, 16)))
    save_icon("watermelon.png", lambda px: (fill_ellipse(px, 8, 8, 5.4, 5.0, lambda nx, ny, d: (26, 98, 46) if abs(math.sin(nx * 4.0)) > 0.6 else ((98, 208, 98) if ny < 0 else (48, 158, 64)), 16, 16), put(px, 6, 6, (206, 252, 198), 16, 16)))
    save_icon("blueberry.png", lambda px: (fill_ellipse(px, 6, 9, 2.8, 2.8, lambda nx, ny, d: (96, 165, 250) if ny < 0 else (37, 99, 235), 16, 16), fill_ellipse(px, 10, 9, 2.8, 2.8, lambda nx, ny, d: (96, 165, 250) if ny < 0 else (37, 99, 235), 16, 16), fill_ellipse(px, 8, 6, 2.8, 2.8, lambda nx, ny, d: (147, 197, 253) if ny < 0 else (59, 130, 246), 16, 16), put(px, 7, 5, (239, 246, 255), 16, 16)))
    save_icon("grape.png", lambda px: ([fill_ellipse(px, gx, gy, 1.9, 1.9, lambda nx, ny, d: (168, 85, 247) if ny < 0 else (109, 40, 217), 16, 16) for gx, gy in ((6, 6), (10, 6), (8, 7), (6, 9), (10, 9), (8, 11))], put(px, 8, 3, (112, 76, 46), 16, 16), put(px, 9, 4, G_HI, 16, 16), put(px, 6, 5, (233, 213, 255), 16, 16)))

    # Ranch-to-Farm Fertilizer (Bone-meal / Organic Compost bag) + Artisan Farm-to-Table Dishes
    save_icon("fertilizer.png", lambda px: (
        fill_ellipse(px, 8, 10, 4.8, 4.2, lambda nx, ny, d: (146, 104, 68) if ny < 0 else (106, 72, 46), 16, 16),
        [put(px, x, 5, (168, 126, 84), 16, 16) for x in (6, 7, 8, 9, 10)],
        fill_ellipse(px, 8, 10, 2.2, 1.8, lambda nx, ny, d: G_SUN if ny < 0 else G_HI, 16, 16),
    ))
    save_icon("pumpkin_soup.png", lambda px: (
        fill_ellipse(px, 8, 10, 5.4, 3.6, lambda nx, ny, d: (236, 226, 210) if ny > 0.2 else (196, 182, 164), 16, 16),
        fill_ellipse(px, 8, 9, 4.4, 2.4, lambda nx, ny, d: (252, 158, 48) if ny < 0 else (224, 122, 28), 16, 16),
        put(px, 7, 8, (255, 244, 214), 16, 16),
        put(px, 9, 9, G_HI, 16, 16),
    ))
    save_icon("farm_pizza.png", lambda px: (
        fill_ellipse(px, 8, 8, 5.6, 5.6, lambda nx, ny, d: (218, 154, 72) if d > 0.68 else (252, 212, 92), 16, 16),
        [put(px, x, y, (226, 52, 46), 16, 16) for x, y in ((6, 6), (10, 7), (7, 10), (9, 9))],
        [put(px, x, y, G_HI, 16, 16) for x, y in ((8, 7), (7, 8))],
    ))
    save_icon("fresh_salad.png", lambda px: (
        fill_ellipse(px, 8, 10, 5.4, 3.4, lambda nx, ny, d: (224, 204, 174) if ny > 0.2 else (178, 152, 118), 16, 16),
        fill_ellipse(px, 8, 8, 4.8, 3.0, lambda nx, ny, d: (134, 232, 132) if ny < 0 else (62, 168, 72), 16, 16),
        put(px, 6, 7, (242, 58, 48), 16, 16),
        put(px, 10, 8, (252, 148, 42), 16, 16),
        put(px, 8, 6, (255, 232, 112), 16, 16),
    ))
    save_icon("spicy_stirfry.png", lambda px: (
        fill_ellipse(px, 8, 10, 5.4, 3.6, lambda nx, ny, d: (234, 224, 210) if ny > 0.2 else (188, 174, 158), 16, 16),
        fill_ellipse(px, 8, 8, 4.6, 2.8, lambda nx, ny, d: (218, 68, 42) if ny < 0 else (164, 38, 28), 16, 16),
        put(px, 6, 8, (147, 51, 234), 16, 16),
        put(px, 9, 7, (126, 34, 206), 16, 16),
        put(px, 10, 9, (255, 78, 52), 16, 16),
        put(px, 7, 7, G_HI, 16, 16),
    ))

    print("All 39 crop sprites (13 crops x 3 stages), soil mounds & 31 crisp item icons generated!")


if __name__ == "__main__":
    main()
