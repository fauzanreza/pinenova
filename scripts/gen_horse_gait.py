#!/usr/bin/env python3
"""
Pinenova v1.0.0 — Unified Horse Sheet (shared by wild/NPC horses AND the rideable mount).
Layout: 256x192 = 4 columns (gait frames) x 4 rows (south, west, east, north), frame 64x48.
Frame index = row*4 + col  (south 0-3, west 4-7, east 8-11, north 12-15), same as human NPC sheets.
Diagonal-pair gait: near-front + far-hind swing together, with a small body bob.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from upgrade_mounts_hd2d import put, fill_ellipse, add_outline, OUT  # noqa: E402
from PIL import Image  # noqa: E402

FW, FH = 64, 48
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
    lum = -(nx * 0.35 + ny * 0.85)
    if lum > 0.38:
        return coat_hi
    if lum > -0.25:
        return coat_mid
    return coat_sh


def leg(px, hip_x, ph, p, near, width=4, swing=4):
    """Articulated leg: swings forward/back and lifts during the swing phase."""
    ang = 2 * math.pi * (p / 4.0 + ph)
    dx = round(math.sin(ang) * swing)
    lift = round(max(0.0, -math.cos(ang)) * 3)
    foot_y = 42 - lift
    for y in range(26, foot_y + 1):
        t = (y - 26) / max(1.0, foot_y - 26)
        x = hip_x + int(dx * t * t)
        for k in range(width if y < 34 else width - 1):
            if y >= foot_y - 1:
                c = hoof
            elif foot_y - 5 <= y <= foot_y - 3:
                c = sock
            elif near:
                c = coat_hi if k == 0 else coat_mid
            else:
                c = tuple(int(v * 0.8) for v in coat_sh)
            put(px, x + k, y, c, FW, FH)


def side_frame(p):
    im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    px = im.load()
    fill_ellipse(px, 32, 43, 19, 3.2, lambda nx, ny, d: (32, 44, 58, int(92 * (1 - d))), FW, FH)
    leg(px, 19, 0.0, p, False)   # far hind
    leg(px, 42, 0.5, p, False)   # far front
    # tail sways with the gait
    sway = round(math.sin(2 * math.pi * p / 4.0) * 1.5)
    for i in range(13):
        tx = 12 - int(i * 0.25) - int(math.sin(i * 0.5) * 1.4) + (sway if i > 5 else 0)
        for dx in range(4 - (i // 5)):
            put(px, tx + dx, 20 + i, mane_hi if dx == 0 and i < 7 else mane, FW, FH)

    body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    bp = body.load()
    fill_ellipse(bp, 20, 22, 9.5, 7.6, coat_shade, FW, FH)
    fill_ellipse(bp, 31, 23, 12.5, 6.8, coat_shade, FW, FH)
    fill_ellipse(bp, 41, 21, 8.2, 7.4, coat_shade, FW, FH)
    for y in range(8, 22):
        t = (y - 8) / 14.0
        nx0 = int(45 - t * 9)
        nw = int(5 + t * 8)
        for dx in range(nw):
            f = dx / max(1.0, float(nw))
            put(bp, nx0 + dx, y, coat_hi if f < 0.35 else (coat_mid if f < 0.72 else coat_sh), FW, FH)
    for y in range(6, 20):
        mx = int(42 - (y - 6) * 0.55) + (1 if p in (1, 3) and y % 2 == 0 else 0)
        put(bp, mx, y, mane, FW, FH)
        put(bp, mx + 1, y, mane_hi if y % 3 == 0 else mane, FW, FH)
        put(bp, mx + 2, y, mane, FW, FH)
    fill_ellipse(bp, 49, 10, 5.2, 4.4, coat_shade, FW, FH)
    fill_ellipse(bp, 55, 13, 4.0, 2.8, lambda nx, ny, d: coat_sh if ny > 0.2 else coat_mid, FW, FH)
    put(bp, 55, 10, blaze, FW, FH)
    put(bp, 56, 11, blaze, FW, FH)
    put(bp, 58, 13, (48, 38, 36), FW, FH)
    for ex, ey, c in ((46, 4, coat_mid), (46, 5, coat_hi), (47, 5, coat_sh), (48, 6, coat_mid)):
        put(bp, ex, ey, c, FW, FH)
    put(bp, 51, 9, (18, 14, 14), FW, FH)
    put(bp, 51, 8, (230, 224, 214), FW, FH)
    for bx, by in ((49, 12), (50, 13), (51, 13), (52, 13), (53, 14), (54, 14)):
        put(bp, bx, by, saddle_dk, FW, FH)
    put(bp, 54, 14, brass, FW, FH)
    for i in range(13):
        put(bp, 52 - i, 15 + int(math.sin(i / 12.0 * math.pi * 0.75) * 4.5), saddle_dk, FW, FH)
    # saddle + blanket + stirrup
    for y in range(16, 23):
        for x in range(24, 37):
            if y >= 20:
                put(bp, x, y, blanket if y < 22 else (218, 178, 86), FW, FH)
            elif y == 16 and (x < 26 or x > 34):
                put(bp, x, y, saddle_hi, FW, FH)
            else:
                put(bp, x, y, saddle_hi if y < 18 else saddle_dk, FW, FH)
    put(bp, 35, 14, saddle_hi, FW, FH)
    put(bp, 35, 15, saddle_dk, FW, FH)
    for y in range(22, 29):
        put(bp, 31, y, saddle_dk, FW, FH)
    for sx in (30, 31, 32):
        put(bp, sx, 29, brass, FW, FH)

    bob = -1 if p in (1, 3) else 0
    im.alpha_composite(body, (0, bob))
    leg(px, 16, 0.5, p, True)    # near hind
    leg(px, 44, 0.0, p, True)    # near front
    return add_outline(im)


def front_back_frame(p, front):
    im = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    px = im.load()
    fill_ellipse(px, 32, 43, 12, 3.0, lambda nx, ny, d: (32, 44, 58, int(92 * (1 - d))), FW, FH)
    for lx, ph in ((25, 0.0), (35, 0.5)):
        leg(px, lx, ph, p, True, 4, 0)
        # front/back view legs barely swing sideways: undo horizontal drift
    body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
    bp = body.load()
    fill_ellipse(bp, 32, 22, 10.5 if front else 10.8, 8.2 if front else 8.6, coat_shade, FW, FH)
    if front:
        for y in range(18, 24):
            put(bp, 21, y, blanket, FW, FH)
            put(bp, 43, y, blanket, FW, FH)
        for y in range(10, 20):
            for x in range(26, 38):
                put(bp, x, y, coat_hi if x < 31 else coat_mid, FW, FH)
        fill_ellipse(bp, 32, 12, 6.2, 6.6, coat_shade, FW, FH)
        for y in range(7, 17):
            put(bp, 31, y, blaze, FW, FH)
            put(bp, 32, y, blaze, FW, FH)
            if 13 <= y <= 16:
                put(bp, 30, y, blaze, FW, FH)
                put(bp, 33, y, blaze, FW, FH)
        for ex in (26, 36):
            put(bp, ex, 4, coat_mid, FW, FH)
            put(bp, ex + 1, 5, coat_hi, FW, FH)
            put(bp, ex, 6, coat_sh, FW, FH)
        put(bp, 27, 11, (18, 14, 14), FW, FH)
        put(bp, 36, 11, (18, 14, 14), FW, FH)
        put(bp, 29, 16, (48, 38, 36), FW, FH)
        put(bp, 34, 16, (48, 38, 36), FW, FH)
        for x in range(29, 35):
            put(bp, x, 5, mane, FW, FH)
            put(bp, x, 6, mane_hi, FW, FH)
        for x in range(27, 37):
            put(bp, x, 14, saddle_dk, FW, FH)
        put(bp, 26, 15, brass, FW, FH)
        put(bp, 37, 15, brass, FW, FH)
    else:
        for y in range(14, 18):
            for x in range(23, 41):
                put(bp, x, y, blanket if y == 17 else saddle_hi, FW, FH)
        sway = round(math.sin(2 * math.pi * p / 4.0) * 1.5)
        for y in range(18, 39):
            tw = 6 if y < 28 else (5 if y < 34 else 3)
            sx = 32 - tw // 2 + (sway if y > 26 else 0)
            for dx in range(tw):
                put(bp, sx + dx, y, mane_hi if (dx == 1 and y % 4 == 0) else mane, FW, FH)
    bob = -1 if p in (1, 3) else 0
    im.alpha_composite(body, (0, bob))
    return add_outline(im)


def main():
    sheet = Image.new("RGBA", (FW * 4, FH * 4), (0, 0, 0, 0))
    for p in range(4):
        east = side_frame(p)
        west = east.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.paste(front_back_frame(p, True), (p * FW, 0))
        sheet.paste(west, (p * FW, FH))
        sheet.paste(east, (p * FW, FH * 2))
        sheet.paste(front_back_frame(p, False), (p * FW, FH * 3))
    sheet.save(os.path.join(OUT, "mount_horse.png"))
    print("Saved mount_horse.png 256x192 (16 frames: 4 dirs x 4 gait)")


if __name__ == "__main__":
    main()
