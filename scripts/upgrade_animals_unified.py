#!/usr/bin/env python3
"""
Pinenova v1.0.0 — Unified HD-2D JRPG/Stardew-Grade Animal & Horse Pixel-Art Generator.
Matches the soft multi-tone shading, harmonious dark-tinted outlines (no harsh black),
expressive eyes, and proportions of Pinenova's 32x48 character sprites across ALL animals:
- mount_horse.png (256x192, 4x4 grid of 64x48 frames: South, West, East, North x 4-frame gallop)
- animal_cow.png  (192x40, 4x 48x40 walk frames)
- animal_sheep.png (128x32, 4x 32x32 walk frames)
- animal_chicken.png (128x32, 4x 32x32 walk frames)
- animal_rabbit.png (128x32, 4x 32x32 hop frames)
- animal_owl.png (128x32, 4x 32x32 flap frames)
"""
import math
import os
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


def soft_outline(im, tint=(42, 26, 22)):
    """Harmonious JRPG-style colored outline: darkens adjacent interior color instead of harsh pure black."""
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
                    dark = blend(shade(avg, 0.36), tint, 0.45)
                    dst[x, y] = (*dark, 255)
    return out


def draw_shadow(im, cx, cy, rx, ry, alpha=78):
    px = im.load()
    w, h = im.size
    fill_ellipse(px, cx, cy, rx, ry, lambda nx, ny, d: (26, 38, 52, int(alpha * (1.0 - d))), w, h)


def draw_thick_segment(px, x0, y0, x1, y1, r0, r1, col_fn, w, h):
    steps = max(4, int(math.hypot(x1 - x0, y1 - y0) * 2.5))
    for i in range(steps + 1):
        t = i / steps
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t
        r = r0 + (r1 - r0) * t
        fill_ellipse(px, x, y, r, r, lambda nx, ny, d, tt=t: col_fn(tt, nx, ny), w, h)


# ---------------------------------------------------------------------------
# 1. UNIFIED REALISTIC 2D PIXEL HORSE (256x192 -> 4 dirs x 4 gait frames, 64x48)
# ---------------------------------------------------------------------------
def build_horse():
    FW, FH = 64, 48
    # Warm chestnut-bay horse palette (matches character skin & leather warmth)
    c_hi = (196, 128, 76)
    c_mid = (162, 96, 54)
    c_sh = (118, 66, 36)
    c_dk = (86, 46, 26)
    mane = (48, 30, 24)
    mane_hi = (82, 52, 40)
    blaze = (246, 238, 224)
    sock = (232, 222, 206)
    hoof = (48, 40, 38)
    saddle_hi = (144, 86, 44)
    saddle_dk = (94, 52, 26)
    blanket = (168, 52, 48)
    brass = (236, 198, 98)

    def body_col(nx, ny, _d):
        lum = -(nx * 0.30 + ny * 0.85)
        if lum > 0.42:
            return c_hi
        if lum > -0.15:
            return c_mid
        if lum > -0.58:
            return c_sh
        return c_dk

    def draw_articulated_leg(px, hip_x, hip_y, knee_dx, knee_dy, foot_dx, foot_y, is_near):
        # Upper thigh/shoulder -> knee/hock -> fetlock -> hoof
        kx = hip_x + knee_dx
        ky = hip_y + knee_dy
        fx = hip_x + foot_dx
        fy = foot_y

        def leg_c(t, nx, _ny, far=not is_near):
            base = c_dk if far else (c_hi if nx < -0.15 else c_mid)
            if t > 0.82:
                return hoof if far else (58, 48, 46)
            if t > 0.62:
                return shade(sock, 0.80) if far else sock
            return base

        draw_thick_segment(px, hip_x, hip_y, kx, ky, 2.5, 1.5, lambda t, nx, ny: leg_c(t * 0.45, nx, ny), FW, FH)
        draw_thick_segment(px, kx, ky, fx, fy, 1.4, 1.3, lambda t, nx, ny: leg_c(0.45 + t * 0.55, nx, ny), FW, FH)

    def side_frame(p):
        # Natural 4-beat gallop/trot poses: (hind_far, front_far, hind_near, front_near)
        # Each tuple: (knee_dx, knee_dy, foot_dx, foot_y)
        poses = [
            # Frame 0: Collected idle/ready stance
            ((-1, 7, -1, 41), (1, 7, 1, 41), (0, 7, 0, 42), (0, 7, 0, 42)),
            # Frame 1: Extended reach (near front forward, far hind back, body slightly lowered)
            ((-4, 7, -7, 40), (3, 6, 6, 39), (-2, 7, -5, 41), (4, 6, 8, 40)),
            # Frame 2: Mid-stride suspension (legs gathered under belly, slight upward bob)
            ((2, 6, 3, 40), (-2, 6, -3, 39), (3, 6, 4, 41), (-3, 6, -4, 40)),
            # Frame 3: Push-off (near hind back, far front forward)
            ((2, 7, 5, 41), (-2, 6, -5, 40), (-4, 7, -7, 41), (2, 7, 5, 41)),
        ]
        hf, ff, hn, fn = poses[p]
        bob = 1 if p == 1 else (-1 if p == 2 else 0)

        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Far legs behind torso
        draw_articulated_leg(bp, 21, 27 + bob, *hf, False)
        draw_articulated_leg(bp, 41, 27 + bob, *ff, False)

        # Flowing dark tail streaming in the wind
        tail_lift = -1 if p in (1, 2) else 0
        for i in range(13):
            t = i / 12.0
            tx = 13 - t * 6.5 - (1.5 if p in (1, 3) else 0)
            ty = 21 + bob + i * 0.95 + tail_lift * t
            r = 2.0 * (1.0 - t * 0.55)
            fill_ellipse(bp, tx, ty, r, r, lambda nx, ny, d, tt=t: mane_hi if tt < 0.45 and nx < 0 else mane, FW, FH)

        # Sleek muscular equine barrel + sloping shoulder + rounded haunches
        fill_ellipse(bp, 20, 23 + bob, 8.2, 6.2, body_col, FW, FH)   # haunches
        fill_ellipse(bp, 31, 24 + bob, 11.2, 5.6, body_col, FW, FH)  # ribcage
        fill_ellipse(bp, 40, 22 + bob, 7.2, 6.2, body_col, FW, FH)   # shoulder/chest

        # Graceful arched neck tapering smoothly into the head
        draw_thick_segment(
            bp, 41, 21 + bob, 48, 12 + bob, 5.2, 3.4,
            lambda _t, nx, ny: c_hi if nx < -0.2 else (c_mid if nx < 0.4 else c_sh),
            FW, FH
        )

        # Flowing mane along crest of neck
        for i in range(10):
            t = i / 9.0
            mx = 45 - t * 5.2 - (1.0 if p in (1, 3) else 0)
            my = 10 + bob + t * 8.5
            fill_ellipse(bp, mx, my, 2.0, 1.5, lambda nx, ny, d, ii=i: mane_hi if ii % 3 == 0 else mane, FW, FH)

        # Sculpted horse head (cranium -> tapered muzzle, jaw, ear, eye, bridle)
        fill_ellipse(bp, 49, 11 + bob, 4.2, 3.4, body_col, FW, FH)
        draw_thick_segment(
            bp, 50, 11 + bob, 56, 15 + bob, 2.9, 1.9,
            lambda t, nx, ny: c_hi if ny < -0.2 else (c_sh if ny > 0.35 else c_mid),
            FW, FH
        )
        # Delicate white blaze & nostril
        put(bp, 54, 12 + bob, blaze, FW, FH)
        put(bp, 55, 13 + bob, blaze, FW, FH)
        put(bp, 57, 15 + bob, (54, 40, 38), FW, FH)
        # Alert pointed ear
        put(bp, 47, 6 + bob, c_mid, FW, FH)
        put(bp, 47, 7 + bob, c_hi, FW, FH)
        put(bp, 48, 7 + bob, c_sh, FW, FH)
        # Expressive dark eye with tiny white highlight
        put(bp, 51, 10 + bob, (26, 18, 16), FW, FH)
        put(bp, 51, 9 + bob, (245, 240, 232), FW, FH)
        # Leather bridle & brass bit
        for bx, by in ((49, 13), (51, 14), (53, 14), (54, 15)):
            put(bp, bx, by + bob, saddle_dk, FW, FH)
        put(bp, 54, 16 + bob, brass, FW, FH)
        # Reins curving gracefully back to the saddle
        for i in range(13):
            t = i / 12.0
            rx = 53 - i
            ry = 16 + bob + math.sin(t * math.pi * 0.78) * 3.8
            put(bp, rx, ry, saddle_dk, FW, FH)

        # Western Leather Saddle + Crimson Saddle Blanket + Brass Stirrup
        for y in range(17, 23):
            for x in range(25, 36):
                if y >= 21:
                    put(bp, x, y + bob, blanket if y == 21 else brass, FW, FH)
                elif y == 17 and (x < 27 or x > 33):
                    put(bp, x, y + bob, saddle_hi, FW, FH)
                else:
                    put(bp, x, y + bob, saddle_hi if y < 19 else saddle_dk, FW, FH)
        put(bp, 34, 16 + bob, saddle_hi, FW, FH)
        for y in range(23, 29):
            put(bp, 31, y + bob, saddle_dk, FW, FH)
        for sx in (30, 31, 32):
            put(bp, sx, 29 + bob, brass, FW, FH)

        # Near legs in front of torso
        draw_articulated_leg(bp, 18, 27 + bob, *hn, True)
        draw_articulated_leg(bp, 42, 27 + bob, *fn, True)

        body = soft_outline(body)
        out = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(out, 32, 43, 18, 3.0, 82)
        out.alpha_composite(body, (0, 0))
        return out

    def front_back_frame(p, is_front):
        bob = 1 if p == 1 else (-1 if p == 2 else 0)
        lift_l = -2 if p == 1 else 0
        lift_r = -2 if p == 3 else 0

        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Well-proportioned front/back legs
        for lx, lift in ((27, lift_l), (36, lift_r)):
            draw_articulated_leg(bp, lx, 27 + bob, 0, 6, 0, 42 + lift, True)

        # Chest / Rump (sleek & athletic, not an oversized sphere)
        fill_ellipse(bp, 32, 24 + bob, 8.5, 6.8, body_col, FW, FH)

        if is_front:
            # Crimson saddle blanket edges peeking slightly on flanks
            for y in range(20, 25):
                put(bp, 23, y + bob, blanket, FW, FH)
                put(bp, 41, y + bob, blanket, FW, FH)
            # Muscular neck rising into sculpted front head
            draw_thick_segment(bp, 32, 21 + bob, 32, 14 + bob, 4.8, 3.8, lambda _t, nx, _ny: c_hi if nx < 0 else c_mid, FW, FH)
            fill_ellipse(bp, 32, 12 + bob, 4.6, 5.4, body_col, FW, FH)
            # Narrow tapered muzzle
            fill_ellipse(bp, 32, 16 + bob, 3.0, 2.2, body_col, FW, FH)
            # White blaze down forehead to muzzle
            for y in range(9, 17):
                put(bp, 32, y + bob, blaze, FW, FH)
                if 13 <= y <= 16:
                    put(bp, 31, y + bob, blaze, FW, FH)
            # Forelock & alert ears
            for x in range(30, 35):
                put(bp, x, 7 + bob, mane, FW, FH)
                put(bp, x, 8 + bob, mane_hi, FW, FH)
            for ex in (28, 36):
                put(bp, ex, 5 + bob, c_mid, FW, FH)
                put(bp, ex, 6 + bob, c_hi, FW, FH)
            # Expressive eyes + nostrils + brass bit
            put(bp, 28, 12 + bob, (26, 18, 16), FW, FH)
            put(bp, 36, 12 + bob, (26, 18, 16), FW, FH)
            put(bp, 28, 11 + bob, (240, 234, 224), FW, FH)
            put(bp, 36, 11 + bob, (240, 234, 224), FW, FH)
            put(bp, 30, 17 + bob, (54, 40, 38), FW, FH)
            put(bp, 34, 17 + bob, (54, 40, 38), FW, FH)
            put(bp, 28, 16 + bob, brass, FW, FH)
            put(bp, 36, 16 + bob, brass, FW, FH)
        else:
            # Saddle cantle peeking atop haunches + ears peeking over neck
            for ex in (29, 35):
                put(bp, ex, 13 + bob, c_mid, FW, FH)
            for y in range(16, 20):
                for x in range(26, 39):
                    put(bp, x, y + bob, blanket if y == 19 else saddle_hi, FW, FH)
            # Flowing dark tail swaying gently
            sway = -1 if p == 1 else (1 if p == 3 else 0)
            for y in range(20, 38):
                t = (y - 20) / 18.0
                tw = 4 if t < 0.55 else 2
                sx = 32 - tw // 2 + int(sway * t)
                for dx in range(tw):
                    put(bp, sx + dx, y + bob, mane_hi if (dx == 0 and y % 3 == 0) else mane, FW, FH)

        body = soft_outline(body)
        out = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(out, 32, 43, 10, 2.8, 82)
        out.alpha_composite(body, (0, 0))
        return out

    sheet = Image.new("RGBA", (FW * 4, FH * 4), (0, 0, 0, 0))
    for p in range(4):
        east = side_frame(p)
        west = east.transpose(Image.FLIP_LEFT_RIGHT)
        sheet.paste(front_back_frame(p, True), (p * FW, 0))
        sheet.paste(west, (p * FW, FH))
        sheet.paste(east, (p * FW, FH * 2))
        sheet.paste(front_back_frame(p, False), (p * FW, FH * 3))
    sheet.save(os.path.join(OUT, "mount_horse.png"))
    print("Saved unified mount_horse.png (256x192)")


# ---------------------------------------------------------------------------
# 2. UNIFIED STARDEW-GRADE DAIRY COW (192x40 -> 4x 48x40 frames)
# ---------------------------------------------------------------------------
def build_cow():
    FW, FH = 48, 40
    w_hi = (250, 246, 238)
    w_mid = (232, 224, 212)
    w_sh = (196, 186, 174)
    spot = (74, 52, 42)
    spot_hi = (98, 70, 56)
    muzzle = (244, 176, 182)
    muzzle_sh = (212, 138, 146)
    horn = (238, 216, 148)
    hoof = (56, 44, 40)

    def cow_col(nx, ny, _d):
        lum = -(nx * 0.28 + ny * 0.85)
        return w_hi if lum > 0.32 else (w_mid if lum > -0.32 else w_sh)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -2 if p == 1 else (2 if p == 3 else 0)
        dx_b = 2 if p == 1 else (-2 if p == 3 else 0)

        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Far legs
        for lx, dx in ((14, dx_b), (29, dx_a)):
            draw_thick_segment(bp, lx, 26 + bob, lx + dx, 35, 1.8, 1.4, lambda t, nx, ny: hoof if t > 0.72 else w_sh, FW, FH)

        # Tail with tuft
        for i in range(9):
            put(bp, 10 - (i // 4), 19 + bob + i, w_sh if i < 6 else spot, FW, FH)

        # Plump cozy cow body
        fill_ellipse(bp, 22, 21 + bob, 11.5, 7.6, cow_col, FW, FH)
        # Cute cow spots
        fill_ellipse(bp, 17, 19 + bob, 3.6, 3.2, lambda nx, ny, d: spot_hi if ny < 0 else spot, FW, FH)
        fill_ellipse(bp, 24, 23 + bob, 3.0, 2.5, lambda nx, ny, d: spot, FW, FH)
        # Pink udder underneath
        fill_ellipse(bp, 21, 28 + bob, 3.2, 1.6, lambda nx, ny, d: muzzle, FW, FH)

        # Expressive head on right (facing east by default, flipped by Npc.ts when west)
        fill_ellipse(bp, 34, 17 + bob, 5.8, 5.2, cow_col, FW, FH)
        # Spot over eye
        fill_ellipse(bp, 35, 15 + bob, 2.6, 2.4, lambda nx, ny, d: spot, FW, FH)
        # Soft pink muzzle
        fill_ellipse(bp, 38, 19 + bob, 3.8, 2.8, lambda nx, ny, d: muzzle_sh if ny > 0.35 else muzzle, FW, FH)
        put(bp, 37, 19 + bob, (156, 92, 102), FW, FH)
        put(bp, 40, 19 + bob, (156, 92, 102), FW, FH)
        # Curved cream horns & floppy ear
        put(bp, 31, 10 + bob, horn, FW, FH)
        put(bp, 32, 11 + bob, horn, FW, FH)
        put(bp, 36, 10 + bob, horn, FW, FH)
        put(bp, 35, 11 + bob, horn, FW, FH)
        put(bp, 29, 14 + bob, spot, FW, FH)
        put(bp, 28, 15 + bob, muzzle, FW, FH)
        # Bright eye
        put(bp, 35, 15 + bob, (24, 18, 16), FW, FH)
        put(bp, 35, 14 + bob, (248, 244, 236), FW, FH)

        # Near legs
        for lx, dx in ((15, dx_a), (30, dx_b)):
            draw_thick_segment(bp, lx, 26 + bob, lx + dx, 36, 2.0, 1.5, lambda t, nx, ny: hoof if t > 0.75 else (w_hi if nx < 0 else w_mid), FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 24, 37, 14, 2.6, 76)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_cow.png"))
    print("Saved unified animal_cow.png (192x40)")


# ---------------------------------------------------------------------------
# 3. UNIFIED FLUFFY SHEEP (128x32 -> 4x 32x32 frames)
# ---------------------------------------------------------------------------
def build_sheep():
    FW, FH = 32, 32
    wool_hi = (252, 248, 238)
    wool_mid = (234, 226, 210)
    wool_sh = (198, 188, 172)
    face = (76, 62, 56)
    face_hi = (104, 86, 78)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)

        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        for lx, dx in ((10, dx_b), (19, dx_a)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.4, 1.2, lambda _t, _nx, _ny: face, FW, FH)

        # Fluffy cloud-like wool clusters
        for cx, cy, rx, ry in ((11, 16, 5.2, 4.8), (16, 15, 6.2, 5.4), (20, 17, 5.0, 4.6), (15, 19, 6.5, 4.4)):
            fill_ellipse(bp, cx, cy + bob, rx, ry, lambda nx, ny, d: wool_hi if ny < -0.2 else (wool_mid if ny < 0.45 else wool_sh), FW, FH)

        # Cute dark-brown face & wool cap
        fill_ellipse(bp, 23, 17 + bob, 3.6, 3.4, lambda nx, ny, d: face_hi if ny < -0.2 else face, FW, FH)
        fill_ellipse(bp, 22, 13 + bob, 2.8, 1.8, lambda nx, ny, d: wool_hi, FW, FH)
        put(bp, 19, 16 + bob, face, FW, FH)  # ear
        put(bp, 24, 16 + bob, (24, 18, 16), FW, FH)
        put(bp, 24, 15 + bob, (248, 244, 236), FW, FH)

        for lx, dx in ((11, dx_a), (20, dx_b)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 29, 1.5, 1.2, lambda _t, _nx, _ny: face_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 9, 2.0, 72)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_sheep.png"))
    print("Saved unified animal_sheep.png (128x32)")


# ---------------------------------------------------------------------------
# 4. UNIFIED COZY CHICKEN (128x32 -> 4x 32x32 frames)
# ---------------------------------------------------------------------------
def build_chicken():
    FW, FH = 32, 32
    f_hi = (252, 248, 236)
    f_mid = (234, 224, 206)
    f_sh = (196, 182, 162)
    comb = (218, 66, 62)
    beak = (242, 178, 62)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)

        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Feet
        for lx, dx in ((14, dx_a), (18, dx_b)):
            for y in range(23 + bob, 28):
                put(bp, lx + (dx if y > 25 else 0), y, beak, FW, FH)
            put(bp, lx + dx + 1, 28, beak, FW, FH)

        # Plump hen body + upturned tail + head
        fill_ellipse(bp, 15, 20 + bob, 6.2, 4.6, lambda nx, ny, d: f_hi if ny < -0.2 else (f_mid if ny < 0.45 else f_sh), FW, FH)
        fill_ellipse(bp, 9, 17 + bob, 2.8, 3.0, lambda nx, ny, d: f_hi if ny < 0 else f_mid, FW, FH)
        fill_ellipse(bp, 19, 14 + bob, 3.4, 3.4, lambda nx, ny, d: f_hi if ny < 0 else f_mid, FW, FH)
        # Shaded wing
        fill_ellipse(bp, 14, 20 + bob, 3.4, 2.2, lambda nx, ny, d: f_mid if ny < 0 else f_sh, FW, FH)
        # Red comb & wattle
        for cx, cy in ((18, 10), (19, 10), (20, 11)):
            put(bp, cx, cy + bob, comb, FW, FH)
        put(bp, 21, 16 + bob, comb, FW, FH)
        # Beak & eye
        put(bp, 23, 14 + bob, beak, FW, FH)
        put(bp, 24, 14 + bob, beak, FW, FH)
        put(bp, 20, 13 + bob, (26, 20, 18), FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 7, 1.8, 70)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_chicken.png"))
    print("Saved unified animal_chicken.png (128x32)")


# ---------------------------------------------------------------------------
# 5. UNIFIED WOODLAND RABBIT (128x32 -> 4x 32x32 hop frames)
# ---------------------------------------------------------------------------
def build_rabbit():
    FW, FH = 32, 32
    r_hi = (196, 152, 112)
    r_mid = (166, 120, 84)
    r_sh = (128, 88, 58)
    ear_in = (238, 174, 182)
    tail_w = (248, 242, 232)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        hop = -3 if p == 1 else (-2 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Cotton tail
        fill_ellipse(bp, 9, 22 + hop, 2.2, 2.2, lambda nx, ny, d: tail_w, FW, FH)
        # Body & hind haunch
        fill_ellipse(bp, 15, 22 + hop, 5.4, 4.0, lambda nx, ny, d: r_hi if ny < -0.2 else (r_mid if ny < 0.45 else r_sh), FW, FH)
        # Head
        fill_ellipse(bp, 20, 18 + hop, 3.6, 3.2, lambda nx, ny, d: r_hi if ny < 0 else r_mid, FW, FH)
        # Long ears
        for ex in (17, 20):
            for y in range(10 + hop, 16 + hop):
                put(bp, ex, y, r_mid, FW, FH)
                put(bp, ex + 1, y, ear_in if y > 11 + hop else r_hi, FW, FH)
        # Paws
        put(bp, 13, 26 + hop, r_sh, FW, FH)
        put(bp, 19, 26 + hop, r_mid, FW, FH)
        # Eye & pink nose
        put(bp, 21, 17 + hop, (24, 18, 16), FW, FH)
        put(bp, 21, 16 + hop, (248, 244, 236), FW, FH)
        put(bp, 24, 18 + hop, ear_in, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 28, 7 if hop == 0 else 5.5, 1.8, 70)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_rabbit.png"))
    print("Saved unified animal_rabbit.png (128x32)")


# ---------------------------------------------------------------------------
# 6. UNIFIED NOCTURNAL OWL (128x32 -> 4x 32x32 frames)
# ---------------------------------------------------------------------------
def build_owl():
    FW, FH = 32, 32
    o_hi = (154, 112, 76)
    o_mid = (118, 82, 54)
    o_sh = (82, 54, 36)
    belly = (232, 216, 188)
    beak = (236, 174, 62)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        flap = p in (1, 2)
        bob = -2 if flap else 0
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Wings (tucked or spread)
        if flap:
            fill_ellipse(bp, 7, 17 + bob, 4.0, 2.4, lambda nx, ny, d: o_mid if ny < 0 else o_sh, FW, FH)
            fill_ellipse(bp, 25, 17 + bob, 4.0, 2.4, lambda nx, ny, d: o_mid if ny < 0 else o_sh, FW, FH)
        else:
            fill_ellipse(bp, 10, 19 + bob, 2.2, 4.2, lambda nx, ny, d: o_sh, FW, FH)
            fill_ellipse(bp, 22, 19 + bob, 2.2, 4.2, lambda nx, ny, d: o_sh, FW, FH)

        # Body & speckled cream chest
        fill_ellipse(bp, 16, 19 + bob, 5.4, 5.6, lambda nx, ny, d: o_hi if ny < -0.2 else o_mid, FW, FH)
        fill_ellipse(bp, 16, 20 + bob, 3.8, 3.8, lambda nx, ny, d: belly, FW, FH)
        for sx, sy in ((14, 19), (18, 19), (16, 21), (15, 23), (17, 23)):
            put(bp, sx, sy + bob, o_mid, FW, FH)

        # Head + ear tufts + big golden owl eyes
        fill_ellipse(bp, 16, 12 + bob, 5.0, 4.2, lambda nx, ny, d: o_hi if ny < 0 else o_mid, FW, FH)
        for ex in (11, 21):
            put(bp, ex, 7 + bob, o_sh, FW, FH)
            put(bp, ex + (1 if ex == 11 else -1), 8 + bob, o_hi, FW, FH)
        for ex in (13, 19):
            fill_ellipse(bp, ex, 12 + bob, 1.8, 1.8, lambda nx, ny, d: (248, 218, 118) if d > 0.35 else (22, 18, 20), FW, FH)
        put(bp, 16, 13 + bob, beak, FW, FH)
        put(bp, 16, 14 + bob, beak, FW, FH)
        # Talons
        for tx in (14, 18):
            put(bp, tx, 25 + bob, beak, FW, FH)
            put(bp, tx, 26 + bob, beak, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 28, 6.5, 1.8, 68)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_owl.png"))
    print("Saved unified animal_owl.png (128x32)")


def build_cat():
    FW, FH = 32, 32
    c_hi = (242, 168, 92)
    c_mid = (214, 134, 62)
    c_sh = (168, 96, 42)
    cream = (250, 238, 216)
    ear_in = (238, 164, 174)
    collar = (204, 64, 62)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Curving raised tabby tail
        sway = -1 if p == 1 else (1 if p == 3 else 0)
        for i in range(8):
            t = i / 7.0
            tx = 9 - t * 3 + sway * (1 if i > 4 else 0)
            ty = 21 + bob - i * 1.1
            fill_ellipse(bp, tx, ty, 1.3, 1.3, lambda _nx, _ny, _d, ii=i: c_sh if ii % 2 == 0 else c_hi, FW, FH)

        # Far paws
        for lx, dx in ((11, dx_b), (19, dx_a)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.2, 1.0, lambda t, _nx, _ny: cream if t > 0.7 else c_sh, FW, FH)

        # Sleek cat body + cream chest
        fill_ellipse(bp, 15, 21 + bob, 5.2, 3.6, lambda nx, ny, d: c_hi if ny < -0.2 else (c_mid if ny < 0.45 else c_sh), FW, FH)
        fill_ellipse(bp, 19, 21 + bob, 2.2, 2.4, lambda _nx, _ny, _d: cream, FW, FH)
        # Tabby stripes on back
        for sx in (12, 15):
            put(bp, sx, 18 + bob, c_sh, FW, FH)
            put(bp, sx, 19 + bob, c_sh, FW, FH)
        # Red collar
        for y in range(18, 21):
            put(bp, 20, y + bob, collar, FW, FH)
        put(bp, 21, 20 + bob, (242, 206, 92), FW, FH)

        # Cat head + perky triangular ears
        fill_ellipse(bp, 21, 16 + bob, 3.8, 3.3, lambda nx, ny, d: c_hi if ny < 0 else c_mid, FW, FH)
        for ex in (18, 22):
            put(bp, ex, 11 + bob, c_mid, FW, FH)
            put(bp, ex, 12 + bob, c_hi, FW, FH)
            put(bp, ex + 1, 12 + bob, ear_in, FW, FH)
        # Bright emerald cat eye + pink nose
        put(bp, 22, 15 + bob, (46, 134, 72), FW, FH)
        put(bp, 22, 14 + bob, (248, 248, 240), FW, FH)
        put(bp, 25, 16 + bob, ear_in, FW, FH)

        # Near paws
        for lx, dx in ((12, dx_a), (20, dx_b)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.3, 1.0, lambda t, _nx, _ny: cream if t > 0.7 else c_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 7, 1.8, 68)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_cat.png"))
    print("Saved unified animal_cat.png (128x32)")


def build_dog():
    FW, FH = 32, 32
    d_hi = (224, 174, 108)
    d_mid = (188, 134, 74)
    d_sh = (142, 94, 48)
    cream = (248, 232, 198)
    collar = (54, 132, 206)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Wagging tail
        wag = -1 if p == 1 else (1 if p == 3 else 0)
        draw_thick_segment(bp, 9, 19 + bob, 6, 15 + bob + wag, 1.3, 0.9, lambda _t, _nx, _ny: d_hi, FW, FH)

        for lx, dx in ((11, dx_b), (19, dx_a)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.4, 1.1, lambda t, _nx, _ny: cream if t > 0.72 else d_sh, FW, FH)

        fill_ellipse(bp, 15, 20 + bob, 5.8, 3.8, lambda nx, ny, d: d_hi if ny < -0.2 else (d_mid if ny < 0.45 else d_sh), FW, FH)
        fill_ellipse(bp, 20, 20 + bob, 2.5, 2.6, lambda _nx, _ny, _d: cream, FW, FH)
        for y in range(17, 20):
            put(bp, 20, y + bob, collar, FW, FH)

        # Friendly dog head + snout + floppy ear
        fill_ellipse(bp, 21, 15 + bob, 3.8, 3.4, lambda nx, ny, d: d_hi if ny < 0 else d_mid, FW, FH)
        fill_ellipse(bp, 24, 16 + bob, 2.3, 1.8, lambda _nx, _ny, _d: cream, FW, FH)
        fill_ellipse(bp, 18, 15 + bob, 1.5, 2.6, lambda _nx, _ny, _d: d_sh, FW, FH)
        put(bp, 22, 14 + bob, (24, 18, 16), FW, FH)
        put(bp, 22, 13 + bob, (248, 244, 236), FW, FH)
        put(bp, 26, 15 + bob, (38, 28, 26), FW, FH)  # wet nose

        for lx, dx in ((12, dx_a), (20, dx_b)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.5, 1.1, lambda t, _nx, _ny: cream if t > 0.72 else d_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 8, 1.8, 70)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_dog.png"))
    print("Saved unified animal_dog.png (128x32)")


def build_bird():
    FW, FH = 32, 32
    b_hi = (108, 186, 236)
    b_mid = (72, 146, 206)
    b_sh = (48, 102, 158)
    belly = (248, 238, 204)
    beak = (242, 182, 64)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        hop = -3 if p in (1, 2) else 0
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Legs
        for lx in (14, 17):
            put(bp, lx, 24 + hop, beak, FW, FH)
            put(bp, lx, 25 + hop, beak, FW, FH)
            put(bp, lx + 1, 26 + hop, beak, FW, FH)

        # Tail feathers + plump songbird body + cream chest
        draw_thick_segment(bp, 11, 21 + hop, 7, 18 + hop, 1.6, 1.0, lambda _t, _nx, _ny: b_sh, FW, FH)
        fill_ellipse(bp, 15, 20 + hop, 4.4, 3.6, lambda nx, ny, d: b_hi if ny < -0.2 else b_mid, FW, FH)
        fill_ellipse(bp, 17, 21 + hop, 2.6, 2.4, lambda _nx, _ny, _d: belly, FW, FH)
        # Flapping or tucked wing
        if p in (1, 2):
            fill_ellipse(bp, 13, 15 + hop, 3.2, 2.2, lambda _nx, _ny, _d: b_hi, FW, FH)
        else:
            fill_ellipse(bp, 14, 20 + hop, 2.8, 1.8, lambda _nx, _ny, _d: b_sh, FW, FH)
        # Head + cute crest + beak + eye
        fill_ellipse(bp, 19, 15 + hop, 3.0, 2.8, lambda nx, ny, d: b_hi if ny < 0 else b_mid, FW, FH)
        put(bp, 17, 12 + hop, b_hi, FW, FH)
        put(bp, 22, 15 + hop, beak, FW, FH)
        put(bp, 23, 15 + hop, beak, FW, FH)
        put(bp, 20, 14 + hop, (22, 18, 18), FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 27, 5.5, 1.5, 65)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_bird.png"))
    print("Saved unified animal_bird.png (128x32)")


def build_duck():
    FW, FH = 32, 32
    head_g = (56, 138, 86)
    head_hi = (84, 172, 112)
    b_hi = (224, 208, 188)
    b_mid = (182, 160, 138)
    b_sh = (134, 112, 94)
    bill = (242, 172, 54)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        for lx, dx in ((14, dx_a), (17, dx_b)):
            put(bp, lx + dx, 25 + bob, bill, FW, FH)
            put(bp, lx + dx, 26 + bob, bill, FW, FH)
            put(bp, lx + dx + 1, 27 + bob, bill, FW, FH)

        fill_ellipse(bp, 14, 21 + bob, 6.0, 3.8, lambda nx, ny, d: b_hi if ny < -0.2 else (b_mid if ny < 0.4 else b_sh), FW, FH)
        fill_ellipse(bp, 13, 21 + bob, 3.4, 2.0, lambda _nx, _ny, _d: b_sh, FW, FH)
        # White neck ring + emerald mallard head
        put(bp, 19, 17 + bob, (248, 246, 238), FW, FH)
        put(bp, 20, 17 + bob, (248, 246, 238), FW, FH)
        fill_ellipse(bp, 20, 14 + bob, 3.2, 2.9, lambda nx, ny, d: head_hi if ny < 0 else head_g, FW, FH)
        # Flat duck bill + eye
        for bx in (23, 24, 25):
            put(bp, bx, 14 + bob, bill, FW, FH)
            put(bp, bx, 15 + bob, shade(bill, 0.85), FW, FH)
        put(bp, 21, 13 + bob, (22, 18, 18), FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 28, 7, 1.8, 68)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_duck.png"))
    print("Saved unified animal_duck.png (128x32)")


def build_deer():
    FW, FH = 48, 44
    d_hi = (206, 142, 86)
    d_mid = (172, 110, 62)
    d_sh = (128, 78, 42)
    cream = (248, 236, 214)
    antler = (224, 202, 166)
    hoof = (52, 42, 38)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -2 if p == 1 else (2 if p == 3 else 0)
        dx_b = 2 if p == 1 else (-2 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        for lx, dx in ((16, dx_b), (29, dx_a)):
            draw_thick_segment(bp, lx, 27 + bob, lx + dx, 39, 1.6, 1.1, lambda t, _nx, _ny: hoof if t > 0.8 else d_sh, FW, FH)

        # Short white-underside deer tail
        fill_ellipse(bp, 11, 21 + bob, 2.0, 2.2, lambda _nx, _ny, _d: cream, FW, FH)
        # Graceful slender torso + cream fawn spots
        fill_ellipse(bp, 22, 23 + bob, 9.6, 5.2, lambda nx, ny, d: d_hi if ny < -0.2 else (d_mid if ny < 0.45 else d_sh), FW, FH)
        for sx, sy in ((18, 21), (21, 20), (24, 22), (20, 23)):
            put(bp, sx, sy + bob, cream, FW, FH)

        # Tall graceful neck + head + antlers
        draw_thick_segment(bp, 29, 21 + bob, 33, 13 + bob, 3.6, 2.4, lambda _t, nx, _ny: d_hi if nx < 0 else d_mid, FW, FH)
        fill_ellipse(bp, 35, 12 + bob, 4.2, 2.8, lambda nx, ny, d: d_hi if ny < 0 else d_mid, FW, FH)
        # Antlers
        for ax, ay in ((32, 8), (31, 6), (33, 6), (34, 8), (35, 5), (36, 7)):
            put(bp, ax, ay + bob, antler, FW, FH)
        # Ear, eye, dark nose
        put(bp, 31, 10 + bob, d_sh, FW, FH)
        put(bp, 36, 11 + bob, (24, 18, 16), FW, FH)
        put(bp, 36, 10 + bob, (248, 244, 236), FW, FH)
        put(bp, 39, 12 + bob, (42, 32, 30), FW, FH)

        for lx, dx in ((17, dx_a), (30, dx_b)):
            draw_thick_segment(bp, lx, 27 + bob, lx + dx, 40, 1.7, 1.1, lambda t, _nx, _ny: hoof if t > 0.8 else d_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 24, 41, 13, 2.4, 74)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_deer.png"))
    print("Saved unified animal_deer.png (192x44)")


def build_fox():
    FW, FH = 32, 32
    f_hi = (232, 118, 52)
    f_mid = (198, 86, 36)
    f_sh = (146, 58, 24)
    cream = (250, 242, 224)
    paw = (58, 44, 38)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        # Bushy white-tipped fox tail
        fill_ellipse(bp, 8, 20 + bob, 4.2, 2.6, lambda nx, ny, d: cream if nx < -0.25 else f_hi, FW, FH)

        for lx, dx in ((12, dx_b), (20, dx_a)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.3, 1.0, lambda t, _nx, _ny: paw if t > 0.55 else f_sh, FW, FH)

        fill_ellipse(bp, 16, 21 + bob, 5.4, 3.4, lambda nx, ny, d: f_hi if ny < -0.2 else (f_mid if ny < 0.45 else f_sh), FW, FH)
        fill_ellipse(bp, 20, 21 + bob, 2.2, 2.2, lambda _nx, _ny, _d: cream, FW, FH)
        # Pointed fox head + white cheeks + dark-tipped ears
        fill_ellipse(bp, 22, 16 + bob, 3.6, 2.9, lambda nx, ny, d: f_hi if ny < 0 else f_mid, FW, FH)
        fill_ellipse(bp, 23, 17 + bob, 2.2, 1.4, lambda _nx, _ny, _d: cream, FW, FH)
        for ex in (19, 22):
            put(bp, ex, 11 + bob, paw, FW, FH)
            put(bp, ex, 12 + bob, f_hi, FW, FH)
        put(bp, 23, 15 + bob, (24, 18, 16), FW, FH)
        put(bp, 26, 16 + bob, paw, FW, FH)

        for lx, dx in ((13, dx_a), (21, dx_b)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.3, 1.0, lambda t, _nx, _ny: paw if t > 0.55 else f_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 8, 1.8, 68)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_fox.png"))
    print("Saved unified animal_fox.png (128x32)")


def build_goat():
    FW, FH = 32, 32
    g_hi = (238, 232, 220)
    g_mid = (204, 196, 184)
    g_sh = (158, 150, 140)
    horn = (154, 134, 114)
    hoof = (62, 54, 50)

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for p in range(4):
        bob = -1 if p in (1, 3) else 0
        dx_a = -1 if p == 1 else (1 if p == 3 else 0)
        dx_b = 1 if p == 1 else (-1 if p == 3 else 0)
        body = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        bp = body.load()

        for lx, dx in ((11, dx_b), (19, dx_a)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.4, 1.1, lambda t, _nx, _ny: hoof if t > 0.72 else g_sh, FW, FH)

        put(bp, 9, 17 + bob, g_hi, FW, FH)
        fill_ellipse(bp, 15, 20 + bob, 5.6, 3.8, lambda nx, ny, d: g_hi if ny < -0.2 else (g_mid if ny < 0.45 else g_sh), FW, FH)
        fill_ellipse(bp, 22, 16 + bob, 3.4, 3.0, lambda nx, ny, d: g_hi if ny < 0 else g_mid, FW, FH)
        # Curved swept horns & little goatee beard
        for hx, hy in ((19, 12), (18, 11), (22, 12), (21, 11)):
            put(bp, hx, hy + bob, horn, FW, FH)
        put(bp, 24, 19 + bob, g_hi, FW, FH)
        put(bp, 24, 20 + bob, g_mid, FW, FH)
        put(bp, 23, 15 + bob, (26, 20, 18), FW, FH)

        for lx, dx in ((12, dx_a), (20, dx_b)):
            draw_thick_segment(bp, lx, 22 + bob, lx + dx, 28, 1.5, 1.1, lambda t, _nx, _ny: hoof if t > 0.72 else g_hi, FW, FH)

        body = soft_outline(body)
        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        draw_shadow(frame, 16, 29, 7.5, 1.8, 68)
        frame.alpha_composite(body, (0, 0))
        sheet.paste(frame, (p * FW, 0))

    sheet.save(os.path.join(OUT, "animal_goat.png"))
    print("Saved unified animal_goat.png (128x32)")


def main():
    build_horse()
    build_cow()
    build_sheep()
    build_chicken()
    build_rabbit()
    build_owl()
    build_cat()
    build_dog()
    build_bird()
    build_duck()
    build_deer()
    build_fox()
    build_goat()
    print("All 13 unified HD-2D animal sprites generated!")


if __name__ == "__main__":
    main()
