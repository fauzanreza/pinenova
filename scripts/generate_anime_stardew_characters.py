#!/usr/bin/env python3
"""
High-Craft Stardew Valley x Anime Chibi Character Spritesheet Generator (128x192 -> 4x4 grid of 32x48).
Generates expressive, attractive male & female anime-pixel sprites with:
- Soft tapered chibi face, 3x4 gleaming anime eyes with white catchlights & rosy blush
- 3-tone shaded layered hairstyles (bangs, sidelocks, flowing long hair / messy handsome hair / crown highlights)
- Detailed cozy outfits (collars, scarves, ribbons, overalls, pleated skirts, coats, capes, boots)
- Smooth 4-frame walk cycles across all 4 directions (Row 0=South, 1=West, 2=East, 3=North)
"""
import os
from PIL import Image, ImageDraw

BASE_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
SKIN_DIR = os.path.join(BASE_DIR, "skins")
os.makedirs(SKIN_DIR, exist_ok=True)

OUTLINE = (38, 28, 34, 255)


def shade(rgb, factor):
    return (
        max(0, min(255, int(rgb[0] * factor))),
        max(0, min(255, int(rgb[1] * factor))),
        max(0, min(255, int(rgb[2] * factor))),
        255,
    )


def rgba(rgb):
    return (rgb[0], rgb[1], rgb[2], 255)


def px(img, x, y, col):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)


def rect(img, x0, y0, x1, y1, col):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(img, x, y, col)


def draw_character_frame(sheet, ox, oy, direction, frame, cfg):
    """
    Draws one 32x48 frame at offset (ox, oy).
    direction: 0=south, 1=west, 2=east, 3=north
    frame: 0=idle, 1=left-step, 2=idle, 3=right-step
    """
    f = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(f)

    # Walk cycle bob & leg/arm offsets
    bob = -1 if frame in (1, 3) else 0
    step_l = -2 if frame == 1 else (1 if frame == 3 else 0)
    step_r = -2 if frame == 3 else (1 if frame == 1 else 0)
    arm_l = 1 if frame == 1 else (-1 if frame == 3 else 0)
    arm_r = -1 if frame == 1 else (1 if frame == 3 else 0)

    skin = rgba(cfg["skin"])
    skin_sh = shade(cfg["skin"], 0.86)
    blush = (248, 152, 168, 255)
    hair = rgba(cfg["hair"])
    hair_sh = shade(cfg["hair"], 0.72)
    hair_hi = shade(cfg["hair"], 1.24)
    eye = rgba(cfg["eye"])
    eye_hi = (255, 255, 255, 255)
    top = rgba(cfg["top"])
    top_sh = shade(cfg["top"], 0.78)
    top_hi = shade(cfg["top"], 1.15)
    accent = rgba(cfg["accent"])
    accent_sh = shade(cfg["accent"], 0.78)
    bottom = rgba(cfg["bottom"])
    bottom_sh = shade(cfg["bottom"], 0.76)
    boot = rgba(cfg["boot"])
    boot_sh = shade(cfg["boot"], 0.72)
    is_female = cfg.get("female", False)
    long_hair = cfg.get("long_hair", is_female)
    has_cape = cfg.get("cape", False)
    has_beard = cfg.get("beard", False)
    hair_bow = cfg.get("bow", None)
    hat = cfg.get("hat", None)

    # 1. Soft ground shadow
    d.ellipse([9, 42, 22, 46], fill=(22, 18, 26, 75))

    # 2. Optional Back Hair (for long-haired anime girls when facing South/Side)
    if long_hair and direction != 3:
        bh_x0, bh_x1 = (8, 23) if direction == 0 else (10, 21)
        rect(f, bh_x0, 14 + bob, bh_x1, 31 + bob, hair_sh)
        rect(f, bh_x0 + 1, 15 + bob, bh_x1 - 1, 30 + bob, hair)
        # Flowing hair tips
        for tx in range(bh_x0, bh_x1 + 1):
            px(f, tx, 32 + bob, OUTLINE if tx in (bh_x0, bh_x1) else hair_sh)

    # 3. Optional Cape behind body (Knight / Mage)
    if has_cape and direction != 3:
        rect(f, 9, 24 + bob, 22, 38 + bob, accent_sh)
        rect(f, 10, 25 + bob, 21, 37 + bob, accent)

    # 4. Legs & Boots
    if direction in (0, 3):  # Front / Back
        # Left leg
        ly = 36 + step_l
        rect(f, 11, 34 + bob, 14, ly + 4, bottom_sh)
        rect(f, 12, 34 + bob, 14, ly + 3, bottom)
        rect(f, 11, ly + 4, 14, ly + 7, boot)
        rect(f, 11, ly + 7, 14, ly + 7, OUTLINE)
        # Right leg
        ry = 36 + step_r
        rect(f, 17, 34 + bob, 20, ry + 4, bottom_sh)
        rect(f, 17, 34 + bob, 19, ry + 3, bottom)
        rect(f, 17, ry + 4, 20, ry + 7, boot)
        rect(f, 17, ry + 7, 20, ry + 7, OUTLINE)
    else:  # Side walk (West=1, East=2)
        stride = 2 if frame == 1 else (-2 if frame == 3 else 0)
        # Back leg
        rect(f, 14 - stride, 34 + bob, 17 - stride, 39, bottom_sh)
        rect(f, 14 - stride, 39, 17 - stride, 43, boot_sh)
        # Front leg
        rect(f, 14 + stride, 34 + bob, 17 + stride, 39, bottom)
        rect(f, 14 + stride, 39, 17 + stride, 43, boot)
        rect(f, 14 + stride, 43, 17 + stride, 43, OUTLINE)

    # 5. Torso / Outfit (Pleated skirt or Coat/Overalls)
    ty = 24 + bob
    if direction in (0, 3):
        # Outline + torso fill
        rect(f, 10, ty, 21, ty + 11, OUTLINE)
        rect(f, 11, ty + 1, 20, ty + 10, top)
        rect(f, 11, ty + 1, 20, ty + 2, top_hi)
        rect(f, 11, ty + 8, 20, ty + 10, top_sh)
        # Collar / Scarf / Center accent
        if direction == 0:
            rect(f, 14, ty + 1, 17, ty + 3, (255, 250, 242, 255))
            rect(f, 15, ty + 3, 16, ty + 8, accent)
        # Waist belt / Pleated skirt
        if is_female:
            rect(f, 10, ty + 9, 21, ty + 13, OUTLINE)
            rect(f, 11, ty + 9, 20, ty + 12, bottom)
            for sx in (13, 16, 18):
                rect(f, sx, ty + 10, sx, ty + 12, bottom_sh)
            rect(f, 11, ty + 8, 20, ty + 9, accent)
        else:
            rect(f, 11, ty + 9, 20, ty + 10, accent_sh)
            rect(f, 15, ty + 9, 16, ty + 10, (245, 205, 85, 255))  # gold buckle
    else:
        rect(f, 11, ty, 20, ty + 11, OUTLINE)
        rect(f, 12, ty + 1, 19, ty + 10, top)
        rect(f, 12, ty + 8, 19, ty + 10, top_sh)
        if is_female:
            rect(f, 11, ty + 9, 20, ty + 13, bottom)
            rect(f, 12, ty + 8, 19, ty + 9, accent)
        else:
            rect(f, 12, ty + 9, 19, ty + 10, accent_sh)

    # 6. Arms & Hands
    if direction in (0, 3):
        # Left arm
        rect(f, 8, ty + 1 + arm_l, 10, ty + 8 + arm_l, OUTLINE)
        rect(f, 9, ty + 2 + arm_l, 10, ty + 6 + arm_l, top_sh)
        rect(f, 9, ty + 7 + arm_l, 10, ty + 8 + arm_l, skin)
        # Right arm
        rect(f, 21, ty + 1 + arm_r, 23, ty + 8 + arm_r, OUTLINE)
        rect(f, 21, ty + 2 + arm_r, 22, ty + 6 + arm_r, top_sh)
        rect(f, 21, ty + 7 + arm_r, 22, ty + 8 + arm_r, skin)
    else:
        swing = 1 if frame == 1 else (-1 if frame == 3 else 0)
        rect(f, 14 + swing, ty + 2, 17 + swing, ty + 8, top_hi)
        rect(f, 14 + swing, ty + 8, 17 + swing, ty + 10, skin)

    # 7. Cape Over Back when facing North
    if has_cape and direction == 3:
        rect(f, 9, ty + 1, 22, ty + 15, OUTLINE)
        rect(f, 10, ty + 2, 21, ty + 14, accent)
        rect(f, 11, ty + 12, 20, ty + 14, accent_sh)

    # 8. Head & Expressive Anime Face (y = 7..23 + bob)
    hy = 8 + bob
    # Rounded chibi head shape with soft tapered chin
    rect(f, 9, hy + 1, 22, hy + 13, OUTLINE)
    rect(f, 10, hy, 21, hy + 14, OUTLINE)
    rect(f, 10, hy + 1, 21, hy + 13, skin)
    rect(f, 11, hy + 14, 20, hy + 14, skin_sh)
    # Soft chin rounding corners
    px(f, 9, hy + 13, (0, 0, 0, 0))
    px(f, 22, hy + 13, (0, 0, 0, 0))
    px(f, 10, hy + 14, OUTLINE)
    px(f, 21, hy + 14, OUTLINE)

    if direction == 0:  # South — full anime front face!
        # Left & Right expressive 3x4 anime eyes
        for ex in (11, 18):
            rect(f, ex, hy + 7, ex + 2, hy + 10, OUTLINE)
            rect(f, ex, hy + 8, ex + 2, hy + 10, eye)
            px(f, ex, hy + 8, eye_hi)       # upper-left anime sparkle!
            px(f, ex + 2, hy + 10, shade(cfg["eye"], 1.35))
        # Cute rosy blush cheeks
        px(f, 10, hy + 11, blush)
        px(f, 11, hy + 11, blush)
        px(f, 20, hy + 11, blush)
        px(f, 21, hy + 11, blush)
        # Gentle smile
        px(f, 15, hy + 12, (165, 92, 86, 255))
        px(f, 16, hy + 12, (165, 92, 86, 255))
        if has_beard:
            rect(f, 11, hy + 12, 20, hy + 15, (238, 240, 245, 255))
            rect(f, 12, hy + 15, 19, hy + 16, (210, 214, 222, 255))
            px(f, 15, hy + 13, (165, 110, 105, 255))
            px(f, 16, hy + 13, (165, 110, 105, 255))
    elif direction == 1:  # West — cute side profile facing left
        rect(f, 11, hy + 7, 13, hy + 10, OUTLINE)
        rect(f, 11, hy + 8, 13, hy + 10, eye)
        px(f, 11, hy + 8, eye_hi)
        px(f, 12, hy + 11, blush)
        px(f, 13, hy + 11, blush)
        if has_beard:
            rect(f, 10, hy + 12, 15, hy + 15, (238, 240, 245, 255))
    elif direction == 2:  # East — cute side profile facing right
        rect(f, 18, hy + 7, 20, hy + 10, OUTLINE)
        rect(f, 18, hy + 8, 20, hy + 10, eye)
        px(f, 20, hy + 8, eye_hi)
        px(f, 18, hy + 11, blush)
        px(f, 19, hy + 11, blush)
        if has_beard:
            rect(f, 16, hy + 12, 21, hy + 15, (238, 240, 245, 255))

    # 9. Layered Anime Hairstyle (Crown, Highlight Halo, Bangs, Sidelocks!)
    if direction == 3:  # Back of head (North)
        rect(f, 8, hy - 1, 23, hy + 13, OUTLINE)
        rect(f, 9, hy, 22, hy + 12, hair)
        rect(f, 10, hy + 1, 21, hy + 3, hair_hi)
        rect(f, 9, hy + 9, 22, hy + 12, hair_sh)
        if long_hair:
            rect(f, 8, hy + 12, 23, hy + 23, OUTLINE)
            rect(f, 9, hy + 12, 22, hy + 22, hair)
            rect(f, 10, hy + 18, 21, hy + 22, hair_sh)
            for hx in (12, 16, 19):
                rect(f, hx, hy + 13, hx, hy + 21, hair_sh)
    else:
        # Hair crown & volume
        rect(f, 8, hy - 1, 23, hy + 6, OUTLINE)
        rect(f, 10, hy - 2, 21, hy - 1, OUTLINE)
        rect(f, 9, hy, 22, hy + 6, hair)
        rect(f, 10, hy - 1, 21, hy + 1, hair)
        # Anime curved glossy highlight across crown!
        rect(f, 11, hy + 1, 14, hy + 2, hair_hi)
        rect(f, 17, hy + 1, 20, hy + 2, hair_hi)
        # Stylish wispy bangs (poni) framing forehead!
        if direction == 0:
            for bx, bh in [(9, 8), (10, 7), (12, 6), (14, 7), (15, 8), (17, 7), (19, 6), (21, 7), (22, 8)]:
                rect(f, bx, hy + 4, bx, hy + bh, hair if bx % 2 == 0 else hair_sh)
            # Sidelocks framing cheeks
            lock_h = 15 if long_hair else 11
            rect(f, 8, hy + 5, 9, hy + lock_h, hair_sh)
            rect(f, 22, hy + 5, 23, hy + lock_h, hair_sh)
        elif direction == 1:  # West
            rect(f, 14, hy + 4, 23, hy + 12, hair)
            rect(f, 15, hy + 8, 23, hy + 13, hair_sh)
            rect(f, 9, hy + 4, 12, hy + 7, hair)
            if long_hair:
                rect(f, 16, hy + 11, 23, hy + 21, hair)
                rect(f, 17, hy + 16, 23, hy + 21, hair_sh)
        else:  # East
            rect(f, 8, hy + 4, 17, hy + 12, hair)
            rect(f, 8, hy + 8, 16, hy + 13, hair_sh)
            rect(f, 19, hy + 4, 22, hy + 7, hair)
            if long_hair:
                rect(f, 8, hy + 11, 15, hy + 21, hair)
                rect(f, 8, hy + 16, 14, hy + 21, hair_sh)

    # 10. Optional Cute Ribbon / Flower Hairpin / Straw Hat!
    if hair_bow and direction != 3:
        bow_c = rgba(hair_bow)
        bx = 20 if direction != 1 else 15
        rect(f, bx - 1, hy + 2, bx + 2, hy + 4, OUTLINE)
        rect(f, bx, hy + 2, bx + 1, hy + 4, bow_c)
        px(f, bx, hy + 3, (255, 245, 190, 255))

    if hat == "straw":
        # Classic cozy Stardew straw hat perched neatly on top
        rect(f, 6, hy + 1, 25, hy + 3, OUTLINE)
        rect(f, 7, hy + 2, 24, hy + 2, (238, 202, 108, 255))
        rect(f, 10, hy - 3, 21, hy + 1, OUTLINE)
        rect(f, 11, hy - 2, 20, hy, (246, 216, 126, 255))
        rect(f, 11, hy, 20, hy + 1, (196, 56, 56, 255))  # red ribbon band
    elif hat == "wizard":
        # Cute pointed witch/mage hat with gold band
        rect(f, 6, hy + 1, 25, hy + 3, OUTLINE)
        rect(f, 7, hy + 2, 24, hy + 2, (88, 52, 138, 255))
        rect(f, 10, hy - 3, 21, hy + 1, (88, 52, 138, 255))
        rect(f, 12, hy - 6, 19, hy - 3, (108, 66, 166, 255))
        rect(f, 14, hy - 8, 17, hy - 6, (88, 52, 138, 255))
        rect(f, 10, hy, 21, hy + 1, (245, 205, 85, 255))

    sheet.paste(f, (ox, oy), f)


def build_sheet(path, cfg):
    sheet = Image.new("RGBA", (128, 192), (0, 0, 0, 0))
    for row in range(4):
        for col in range(4):
            draw_character_frame(sheet, col * 32, row * 48, row, col, cfg)
    sheet.save(path)


CHARACTERS = {
    # Main Player & Built-in Skins
    os.path.join(SKIN_DIR, "skin_farmer.png"): {
        "skin": (255, 220, 192), "hair": (98, 58, 36), "eye": (56, 118, 168),
        "top": (198, 66, 62), "accent": (244, 214, 124), "bottom": (64, 106, 168), "boot": (92, 54, 34),
        "female": False, "hat": "straw",
    },
    os.path.join(BASE_DIR, "player_sheet.png"): {
        "skin": (255, 220, 192), "hair": (98, 58, 36), "eye": (56, 118, 168),
        "top": (198, 66, 62), "accent": (244, 214, 124), "bottom": (64, 106, 168), "boot": (92, 54, 34),
        "female": False, "hat": "straw",
    },
    os.path.join(SKIN_DIR, "skin_florist.png"): {
        "skin": (255, 224, 198), "hair": (236, 190, 96), "eye": (72, 162, 112),
        "top": (252, 246, 232), "accent": (236, 98, 134), "bottom": (74, 158, 104), "boot": (118, 72, 46),
        "female": True, "long_hair": True, "bow": (238, 86, 124),
    },
    os.path.join(SKIN_DIR, "skin_blacksmith.png"): {
        "skin": (246, 206, 174), "hair": (52, 42, 46), "eye": (148, 84, 52),
        "top": (182, 82, 56), "accent": (110, 68, 44), "bottom": (62, 66, 78), "boot": (54, 42, 36),
        "female": False,
    },
    os.path.join(SKIN_DIR, "skin_knight.png"): {
        "skin": (255, 224, 200), "hair": (218, 226, 240), "eye": (56, 136, 216),
        "top": (182, 196, 216), "accent": (46, 104, 204), "bottom": (72, 86, 112), "boot": (68, 76, 94),
        "female": False, "cape": True,
    },
    os.path.join(SKIN_DIR, "skin_mage.png"): {
        "skin": (255, 226, 204), "hair": (152, 98, 212), "eye": (186, 96, 232),
        "top": (104, 62, 168), "accent": (245, 205, 85), "bottom": (74, 42, 122), "boot": (66, 44, 88),
        "female": True, "long_hair": True, "cape": True, "hat": "wizard",
    },
    os.path.join(SKIN_DIR, "skin_adventurer.png"): {
        "skin": (254, 218, 188), "hair": (76, 52, 42), "eye": (64, 148, 92),
        "top": (56, 142, 86), "accent": (224, 162, 74), "bottom": (104, 78, 56), "boot": (78, 50, 32),
        "female": False,
    },
    # Core Village & City NPCs
    os.path.join(BASE_DIR, "npc_maya.png"): {
        "skin": (255, 224, 198), "hair": (156, 86, 54), "eye": (76, 152, 108),
        "top": (255, 244, 230), "accent": (244, 114, 164), "bottom": (226, 116, 146), "boot": (122, 74, 52),
        "female": True, "long_hair": True, "bow": (244, 114, 182),
    },
    os.path.join(BASE_DIR, "npc_bram.png"): {
        "skin": (248, 210, 178), "hair": (46, 52, 72), "eye": (72, 128, 188),
        "top": (72, 88, 116), "accent": (198, 68, 62), "bottom": (56, 62, 74), "boot": (62, 44, 36),
        "female": False,
    },
    os.path.join(BASE_DIR, "npc_oren.png"): {
        "skin": (248, 212, 184), "hair": (224, 228, 236), "eye": (88, 112, 134),
        "top": (146, 98, 64), "accent": (176, 66, 58), "bottom": (84, 68, 54), "boot": (68, 46, 34),
        "female": False, "beard": True,
    },
}


if __name__ == "__main__":
    for out_path, cfg in CHARACTERS.items():
        build_sheet(out_path, cfg)
    print(f"Generated {len(CHARACTERS)} high-craft Stardew x Anime Chibi spritesheets cleanly!")
