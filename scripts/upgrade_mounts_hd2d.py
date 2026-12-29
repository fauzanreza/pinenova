#!/usr/bin/env python3
"""
Pinenova v1.0.0 — Realistic RDR2-Inspired 2D Pixel Horse & Detailed 4-Angle City Vehicles.
Matches the proportions of Pinenova's 32x48 anime-chibi character sprites cleanly across
all 4 directions: Frame 0 = South, Frame 1 = West, Frame 2 = East, Frame 3 = North.
"""
import math
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew")


def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))


def shade(rgb, factor):
    return (clamp(rgb[0] * factor), clamp(rgb[1] * factor), clamp(rgb[2] * factor))


def put(px, x, y, col, w, h):
    xi, yi = int(x), int(y)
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


def add_outline(im, outline_col=(36, 22, 16, 255)):
    """Adds a crisp 1px dark harmonious pixel-art outline around opaque regions."""
    w, h = im.size
    src = im.load()
    out = im.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] < 40:
                has_opaque = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 200:
                        has_opaque = True
                        break
                if has_opaque:
                    dst[x, y] = outline_col
    return out


# ---------------------------------------------------------------------------
# 1. RDR2-INSPIRED REALISTIC 2D PIXEL BAY HORSE (256x48 -> 4x 64x48 frames)
# ---------------------------------------------------------------------------
def build_horse_sheet():
    FW, FH = 64, 48
    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))

    # Rich bay/chestnut coat palette
    coat_hi = (166, 102, 58)
    coat_mid = (130, 74, 40)
    coat_sh = (86, 46, 24)
    mane = (36, 24, 18)
    mane_hi = (66, 44, 34)
    saddle_hi = (132, 78, 40)
    saddle_dk = (78, 44, 22)
    brass = (224, 186, 92)
    blaze = (240, 232, 218)
    hoof = (38, 34, 34)
    blanket = (138, 44, 42)
    sock = (220, 206, 186)

    def coat_shade(nx, ny, _d):
        # Upper-left warm sunlight highlight, rounded muscular underbelly shading
        lum = -(nx * 0.35 + ny * 0.85)
        if lum > 0.38:
            return coat_hi
        if lum > -0.25:
            return coat_mid
        return coat_sh

    def draw_side(facing_east: bool):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = im.load()

        # Soft ground shadow beneath hooves
        fill_ellipse(px, 32, 43, 19, 3.2, lambda nx, ny, d: (32, 44, 58, int(92 * (1 - d))), FW, FH)

        # Far-side legs (slightly darker for 3D depth!)
        for lx, leg_col in ((19, shade(coat_sh, 0.82)), (42, shade(coat_sh, 0.82))):
            for y in range(28, 42):
                w = 4 if y < 35 else 3
                for dx in range(w):
                    c = sock if 37 <= y <= 39 else (hoof if y >= 40 else leg_col)
                    put(px, lx + dx, y, c, FW, FH)

        # Flowing dark tail (behind rump on left side before potential flip)
        for i in range(13):
            tx = 12 - int(i * 0.25) - int(math.sin(i * 0.5) * 1.4)
            ty = 20 + i
            for dx in range(4 - (i // 5)):
                put(px, tx + dx, ty, mane_hi if dx == 0 and i < 7 else mane, FW, FH)

        # Muscular barrel torso (rump, ribcage, chest)
        fill_ellipse(px, 20, 22, 9.5, 7.6, coat_shade, FW, FH)   # haunches
        fill_ellipse(px, 31, 23, 12.5, 6.8, coat_shade, FW, FH)  # barrel
        fill_ellipse(px, 41, 21, 8.2, 7.4, coat_shade, FW, FH)   # chest / shoulder

        # Arching proud muscular neck
        for y in range(8, 22):
            t = (y - 8) / 14.0
            nx0 = int(45 - t * 9)
            nw = int(5 + t * 8)
            for dx in range(nw):
                f = dx / max(1.0, float(nw))
                c = coat_hi if f < 0.35 else (coat_mid if f < 0.72 else coat_sh)
                put(px, nx0 + dx, y, c, FW, FH)

        # Flowing dark mane along crest of neck
        for y in range(6, 20):
            mx = int(42 - (y - 6) * 0.55)
            put(px, mx, y, mane, FW, FH)
            put(px, mx + 1, y, mane_hi if y % 3 == 0 else mane, FW, FH)
            put(px, mx + 2, y, mane, FW, FH)

        # Sculpted equine head (cranium, muzzle, jaw, ear, eye, bridle!)
        fill_ellipse(px, 49, 10, 5.2, 4.4, coat_shade, FW, FH)
        fill_ellipse(px, 55, 13, 4.0, 2.8, lambda nx, ny, d: coat_sh if ny > 0.2 else coat_mid, FW, FH)
        # White muzzle/blaze highlight
        put(px, 55, 10, blaze, FW, FH)
        put(px, 56, 11, blaze, FW, FH)
        put(px, 58, 13, (48, 38, 36), FW, FH)  # nostril
        # Alert pointed ears
        put(px, 46, 4, coat_mid, FW, FH)
        put(px, 46, 5, coat_hi, FW, FH)
        put(px, 47, 5, coat_sh, FW, FH)
        put(px, 48, 6, coat_mid, FW, FH)
        # Expressive dark eye with glint
        put(px, 51, 9, (18, 14, 14), FW, FH)
        put(px, 51, 8, (230, 224, 214), FW, FH)
        # Leather bridle & brass bit
        for bx, by in ((49, 12), (50, 13), (51, 13), (52, 13), (53, 14), (54, 14)):
            put(px, bx, by, saddle_dk, FW, FH)
        put(px, 54, 14, brass, FW, FH)

        # Reins draping toward saddle
        for i in range(13):
            rx = 52 - i
            ry = 15 + int(math.sin(i / 12.0 * math.pi * 0.75) * 4.5)
            put(px, rx, ry, saddle_dk, FW, FH)

        # Near-side articulated legs with joints, white fetlock socks & hooves!
        # Hind near leg
        for y in range(25, 43):
            off = -2 if y in (29, 30, 31) else (-1 if y > 31 and y < 38 else 0)
            w = 5 if y < 30 else (3 if y < 39 else 4)
            for dx in range(w):
                c = sock if 37 <= y <= 39 else (hoof if y >= 40 else (coat_hi if dx == 0 else coat_mid))
                put(px, 16 + off + dx, y, c, FW, FH)
        # Front near leg
        for y in range(25, 43):
            off = 1 if y > 35 else 0
            w = 4 if y < 33 else (3 if y < 39 else 4)
            for dx in range(w):
                c = sock if 37 <= y <= 39 else (hoof if y >= 40 else (coat_hi if dx == 0 else coat_mid))
                put(px, 44 + off + dx, y, c, FW, FH)

        # Western Leather Saddle + Crimson Saddle Blanket + Brass Stirrup!
        for y in range(16, 23):
            for x in range(24, 37):
                if y >= 20:
                    put(px, x, y, blanket if (y < 22) else (218, 178, 86), FW, FH)
                elif y == 16 and (x < 26 or x > 34):
                    put(px, x, y, saddle_hi, FW, FH)
                else:
                    put(px, x, y, saddle_hi if y < 18 else saddle_dk, FW, FH)
        # Saddle horn
        put(px, 35, 14, saddle_hi, FW, FH)
        put(px, 35, 15, saddle_dk, FW, FH)
        # Leather girth strap & stirrup
        for y in range(22, 29):
            put(px, 31, y, saddle_dk, FW, FH)
        put(px, 30, 29, brass, FW, FH)
        put(px, 31, 29, brass, FW, FH)
        put(px, 32, 29, brass, FW, FH)

        im = add_outline(im)
        if not facing_east:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        return im

    def draw_front():
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = im.load()
        fill_ellipse(px, 32, 43, 12, 3.0, lambda nx, ny, d: (32, 44, 58, int(92 * (1 - d))), FW, FH)
        # Sturdy muscular chest & front legs
        for lx in (25, 35):
            for y in range(26, 43):
                for dx in range(4):
                    c = sock if 37 <= y <= 39 else (hoof if y >= 40 else (coat_hi if dx == 0 else (coat_sh if dx == 3 else coat_mid)))
                    put(px, lx + dx, y, c, FW, FH)
        fill_ellipse(px, 32, 22, 10.5, 8.2, coat_shade, FW, FH)
        # Red saddle blanket peeks slightly on sides
        for y in range(18, 24):
            put(px, 21, y, blanket, FW, FH)
            put(px, 43, y, blanket, FW, FH)
        # Neck rising behind proud chest
        for y in range(10, 20):
            for x in range(26, 38):
                put(px, x, y, coat_hi if x < 31 else coat_mid, FW, FH)
        # Sculpted front head + white blaze + alert ears!
        fill_ellipse(px, 32, 12, 6.2, 6.6, coat_shade, FW, FH)
        for y in range(7, 17):
            put(px, 31, y, blaze, FW, FH)
            put(px, 32, y, blaze, FW, FH)
            if 13 <= y <= 16:
                put(px, 30, y, blaze, FW, FH)
                put(px, 33, y, blaze, FW, FH)
        # Ears
        for ex in (26, 36):
            put(px, ex, 4, coat_mid, FW, FH)
            put(px, ex + 1, 5, coat_hi, FW, FH)
            put(px, ex, 6, coat_sh, FW, FH)
        # Eyes & nostrils
        put(px, 27, 11, (18, 14, 14), FW, FH)
        put(px, 36, 11, (18, 14, 14), FW, FH)
        put(px, 29, 16, (48, 38, 36), FW, FH)
        put(px, 34, 16, (48, 38, 36), FW, FH)
        # Bridle forelock & brass bit
        for x in range(29, 35):
            put(px, x, 5, mane, FW, FH)
            put(px, x, 6, mane_hi, FW, FH)
        for x in range(27, 37):
            put(px, x, 14, saddle_dk, FW, FH)
        put(px, 26, 15, brass, FW, FH)
        put(px, 37, 15, brass, FW, FH)
        return add_outline(im)

    def draw_back():
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = im.load()
        fill_ellipse(px, 32, 43, 12, 3.0, lambda nx, ny, d: (32, 44, 58, int(92 * (1 - d))), FW, FH)
        for lx in (25, 35):
            for y in range(26, 43):
                for dx in range(4):
                    c = sock if 37 <= y <= 39 else (hoof if y >= 40 else (coat_hi if dx == 0 else (coat_sh if dx == 3 else coat_mid)))
                    put(px, lx + dx, y, c, FW, FH)
        fill_ellipse(px, 32, 22, 10.8, 8.6, coat_shade, FW, FH)
        # Saddle peeking atop haunches
        for y in range(14, 18):
            for x in range(23, 41):
                put(px, x, y, blanket if y == 17 else saddle_hi, FW, FH)
        # Thick flowing dark tail centered over rump!
        for y in range(18, 39):
            tw = 6 if y < 28 else (5 if y < 34 else 3)
            sx = 32 - tw // 2
            for dx in range(tw):
                c = mane_hi if (dx == 1 and y % 4 == 0) else mane
                put(px, sx + dx, y, c, FW, FH)
        return add_outline(im)

    sheet.paste(draw_front(), (0, 0))
    sheet.paste(draw_side(False), (FW, 0))
    sheet.paste(draw_side(True), (FW * 2, 0))
    sheet.paste(draw_back(), (FW * 3, 0))
    sheet.save(os.path.join(OUT, "mount_horse.png"))
    print("Saved mount_horse.png (256x48, 4-dir RDR2-style bay horse!)")


# ---------------------------------------------------------------------------
# 2. DETAILED 4-ANGLE CITY TOURING CONVERTIBLE (256x64 -> 4x 64x64 frames)
# ---------------------------------------------------------------------------
def build_car_sheet():
    FW, FH = 64, 64
    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))

    paint_hi = (88, 152, 224)
    paint_mid = (46, 102, 176)
    paint_sh = (28, 62, 118)
    chrome = (212, 224, 236)
    chrome_dk = (118, 132, 148)
    tire = (30, 34, 40)
    rim = (182, 194, 206)
    glass_hi = (212, 240, 255)
    glass_mid = (138, 196, 228)
    leather = (128, 72, 42)
    leather_dk = (78, 42, 24)
    headlight = (255, 244, 176)
    taillight = (228, 58, 56)
    plate = (242, 206, 86)

    def draw_side(facing_east: bool):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = im.load()
        fill_ellipse(px, 32, 54, 25, 4.0, lambda nx, ny, d: (28, 38, 52, int(98 * (1 - d))), FW, FH)

        # Open cockpit leather backrest & seat
        for y in range(28, 38):
            for x in range(18, 31):
                put(px, x, y, leather if y < 32 else leather_dk, FW, FH)

        # Sleek angled windshield frame & glass
        for i in range(11):
            wx = 41 - i // 2
            wy = 35 - i
            put(px, wx, wy, chrome, FW, FH)
            put(px, wx + 1, wy, glass_hi if i % 3 == 0 else glass_mid, FW, FH)

        # Main sculpted car body (hood, doors, trunk)
        for y in range(35, 50):
            for x in range(6, 58):
                if y == 35 and (x < 9 or x > 55):
                    continue
                if y >= 48 and (x < 8 or x > 56):
                    continue
                if y <= 37:
                    c = paint_hi
                elif y == 42:
                    c = chrome  # sleek chrome side beltline!
                elif y >= 46:
                    c = paint_sh
                else:
                    c = paint_mid
                put(px, x, y, c, FW, FH)

        # Door panel seam + chrome handle
        for y in range(36, 47):
            put(px, 24, y, paint_sh, FW, FH)
            put(px, 41, y, paint_sh, FW, FH)
        put(px, 27, 39, chrome, FW, FH)
        put(px, 28, 39, chrome, FW, FH)

        # Bumpers (rear left, front right)
        for y in range(44, 48):
            for x in (4, 5, 6, 57, 58, 59):
                put(px, x, y, chrome if y < 46 else chrome_dk, FW, FH)
        # Headlight (right) & Taillight (left)
        for y in range(37, 42):
            put(px, 57, y, headlight, FW, FH)
            put(px, 58, y, headlight, FW, FH)
            put(px, 6, y, taillight, FW, FH)

        # Detailed Wheels & Metallic Rims
        for wx in (17, 46):
            fill_ellipse(px, wx, 48, 7.2, 7.2, lambda nx, ny, d: tire if d > 0.36 else (rim if d > 0.08 else chrome_dk), FW, FH)

        im = add_outline(im, (20, 26, 38, 255))
        if not facing_east:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        return im

    def draw_front_back(is_front: bool):
        im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px = im.load()
        fill_ellipse(px, 32, 54, 21, 4.0, lambda nx, ny, d: (28, 38, 52, int(98 * (1 - d))), FW, FH)
        # Tires peeking underneath
        for tx in (13, 45):
            for y in range(44, 54):
                for dx in range(6):
                    put(px, tx + dx, y, tire, FW, FH)

        # Open top interior backrest / windshield
        if is_front:
            for y in range(25, 36):
                for x in range(16, 48):
                    if x in (16, 17, 46, 47) or y in (25, 26):
                        put(px, x, y, chrome, FW, FH)
                    else:
                        c = glass_hi if (x + y) % 11 < 2 else glass_mid
                        put(px, x, y, c, FW, FH)
        else:
            for y in range(27, 36):
                for x in range(17, 47):
                    put(px, x, y, leather if y < 31 else leather_dk, FW, FH)

        # Side mirrors
        for mx in (11, 51):
            put(px, mx, 33, paint_hi, FW, FH)
            put(px, mx + 1, 33, paint_mid, FW, FH)
            put(px, mx, 34, paint_sh, FW, FH)
            put(px, mx + 1, 34, paint_sh, FW, FH)

        # Wide body chassis
        for y in range(35, 50):
            for x in range(13, 51):
                if y == 35 and (x < 16 or x > 48):
                    continue
                if y <= 37:
                    c = paint_hi
                elif y >= 46:
                    c = paint_sh
                else:
                    c = paint_mid
                put(px, x, y, c, FW, FH)

        # Hood grille / headlights (front) or taillights / plate (back)
        if is_front:
            for y in range(40, 45):
                for x in range(23, 41):
                    put(px, x, y, chrome_dk if (x + y) % 2 == 0 else (34, 40, 50), FW, FH)
            for lx in (16, 43):
                fill_ellipse(px, lx + 2, 41, 3.2, 2.8, lambda nx, ny, d: headlight if d < 0.7 else chrome, FW, FH)
        else:
            for lx in (15, 43):
                for y in range(39, 43):
                    for dx in range(6):
                        put(px, lx + dx, y, taillight if y < 42 else shade(taillight, 0.72), FW, FH)
            for y in range(41, 45):
                for x in range(28, 36):
                    put(px, x, y, plate, FW, FH)

        # Chrome bumper bar
        for y in range(46, 49):
            for x in range(12, 52):
                put(px, x, y, chrome if y == 46 else chrome_dk, FW, FH)

        return add_outline(im, (20, 26, 38, 255))

    sheet.paste(draw_front_back(True), (0, 0))
    sheet.paste(draw_side(False), (FW, 0))
    sheet.paste(draw_side(True), (FW * 2, 0))
    sheet.paste(draw_front_back(False), (FW * 3, 0))
    sheet.save(os.path.join(OUT, "vehicle_car.png"))
    print("Saved vehicle_car.png (256x64, 4-dir detailed convertible!)")


def main():
    # Horse sheet now lives in gen_horse_gait.py (16-frame gait sheet)
    build_car_sheet()


if __name__ == "__main__":
    main()
