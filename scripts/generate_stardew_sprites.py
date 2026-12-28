#!/usr/bin/env python3
"""
Hand-crafted 16-bit Stardew Valley-style Pixel-by-Pixel Sprite Generator.
Uses genuine 16x24 (characters) and 16x16 (animals) organic pixel-art matrices
with rounded silhouettes, tapered chins, curved bangs, shaded clothes, and
warm dark-brown pixel outlines — scaled crisp 2x (NEAREST) to 32x48 / 32x32.
"""

import os
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "stardew")


def render_matrix(matrix: list[str], palette: dict, scale: int = 2, canvas_w: int = 16, canvas_h: int = 24) -> Image.Image:
    """Renders an ASCII pixel-art matrix onto a transparent RGBA image and scales with NEAREST."""
    img = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    for y, row in enumerate(matrix):
        if y >= canvas_h:
            break
        for x, ch in enumerate(row):
            if x >= canvas_w:
                break
            col = palette.get(ch)
            if col is not None:
                img.putpixel((x, y), col)
    if scale != 1:
        img = img.resize((canvas_w * scale, canvas_h * scale), Image.NEAREST)
    return img


# =====================================================================
# 1. ORGANIC STARDEW VALLEY CHARACTER PIXEL MATRICES (16 x 24)
# =====================================================================
# Legend:
#   . = transparent
#   o = warm dark-brown outline
#   H = hair highlight, h = hair mid, d = hair dark/shadow
#   S = skin light, s = skin shadow, b = rosy blush, e = eye dark, w = eye glint
#   T = shirt highlight, t = shirt mid, u = shirt shadow
#   P = pants/overall light, p = pants/overall shadow
#   A = accent (apron/button/belt/ribbon)
#   B = boot/shoe
#   G = ground shadow
#   Y = straw hat light, y = straw hat shade, r = hat band

CHAR_SOUTH_IDLE = [
    "................",
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhddddhhHo..",
    "..ohdSSddSSdho..",
    "..ohSSSSSSSSho..",
    "..oSSeSbbSeSSo..",
    "..oSSwSSSSwSSo..",
    "..oSbSSSSSSbSo..",
    "...osSSSSSSso...",
    "....ooossssoo...",
    "...oTTtPPtTTo...",
    "..oTSTPPPPSTTo..",
    "..oTuTPAPPuTTo..",
    "..oSSoPPPPoSSo..",
    "...ooopPPpooo...",
    "....oopPPpoo....",
    "....opp..ppo....",
    "....opp..ppo....",
    "....oBB..BBo....",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_SOUTH_STEP1 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhddddhhHo..",
    "..ohdSSddSSdho..",
    "..ohSSSSSSSSho..",
    "..oSSeSbbSeSSo..",
    "..oSSwSSSSwSSo..",
    "..oSbSSSSSSbSo..",
    "...osSSSSSSso...",
    "....ooossssoo...",
    "...oTTtPPtTTo...",
    "..oTSTPPPPSTTo..",
    "..oSSoPAPPuTTo..",
    "...oooPPPPoSSo..",
    "....oopPPpooo...",
    "....opp..ppo....",
    "...oBB...ppo....",
    "....oo...oBBo...",
    "..........oo....",
    "................",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_SOUTH_STEP2 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhddddhhHo..",
    "..ohdSSddSSdho..",
    "..ohSSSSSSSSho..",
    "..oSSeSbbSeSSo..",
    "..oSSwSSSSwSSo..",
    "..oSbSSSSSSbSo..",
    "...osSSSSSSso...",
    "....ooossssoo...",
    "...oTTtPPtTTo...",
    "..oTSTPPPPSTTo..",
    "..oTuTPAPPoSSo..",
    "..oSSoPPPPooo...",
    "...ooopPPpoo....",
    "....opp..ppo....",
    "....opp...BBo...",
    "...oBBo...oo....",
    "....oo..........",
    "................",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_NORTH_IDLE = [
    "................",
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhhhhhhhHo..",
    "..ohhhhhhhhhho..",
    "..ohhhddddhhho..",
    "..ohddddddddho..",
    "..oddddddddddo..",
    "...oddddddddo...",
    "....oooooooo....",
    "...oTTtPPtTTo...",
    "..oTTTtPPtTTTo..",
    "..oTuTPPPPuuTo..",
    "..oSSoPPPPoSSo..",
    "...ooopPPpooo...",
    "....oopPPpoo....",
    "....opp..ppo....",
    "....opp..ppo....",
    "....oBB..BBo....",
    ".....oo..oo.....",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_NORTH_STEP1 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhhhhhhhHo..",
    "..ohhhhhhhhhho..",
    "..ohhhddddhhho..",
    "..ohddddddddho..",
    "..oddddddddddo..",
    "...oddddddddo...",
    "....oooooooo....",
    "...oTTtPPtTTo...",
    "..oTTTtPPtTTTo..",
    "..oSSoPPPPuuTo..",
    "...oooPPPPoSSo..",
    "....oopPPpooo...",
    "....opp..ppo....",
    "...oBB...ppo....",
    "....oo...oBBo...",
    "..........oo....",
    "................",
    "................",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_NORTH_STEP2 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhHHo...",
    "..oHhhhhhhhhHo..",
    "..ohhhhhhhhhho..",
    "..ohhhddddhhho..",
    "..ohddddddddho..",
    "..oddddddddddo..",
    "...oddddddddo...",
    "....oooooooo....",
    "...oTTtPPtTTo...",
    "..oTTTtPPtTTTo..",
    "..oTuTPPPPoSSo..",
    "..oSSoPPPPooo...",
    "...ooopPPpoo....",
    "....opp..ppo....",
    "....opp...BBo...",
    "...oBBo...oo....",
    "....oo..........",
    "................",
    "................",
    "...GGooGGooGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_EAST_IDLE = [
    "................",
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhhHo...",
    "...oHhhhddddo...",
    "...ohhhdSSSSo...",
    "...ohhdSSSSSo...",
    "...ohdSSSeSSo...",
    "...ohdSSSwbSo...",
    "....odSSSSso....",
    ".....ooosoo.....",
    "....ooTTPPoo....",
    "....oTTTPPPo....",
    "....oTuTPPPo....",
    "....oTTSoPPo....",
    ".....ooopppo....",
    ".....oopppo.....",
    ".....oopppo.....",
    ".....oopppo.....",
    ".....ooBBBo.....",
    "......oooo......",
    "...GGGGGGGGGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_EAST_STEP1 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhhHo...",
    "...oHhhhddddo...",
    "...ohhhdSSSSo...",
    "...ohhdSSSSSo...",
    "...ohdSSSeSSo...",
    "...ohdSSSwbSo...",
    "....odSSSSso....",
    ".....ooosoo.....",
    "....ooTTPPoo....",
    "....oTTTPPPo....",
    "...oTuToPPPo....",
    "...oSSoPPppo....",
    "....ooooppo.....",
    "....opp..ppo....",
    "...opp...ppo....",
    "..oBBo...oBBo...",
    "...oo.....oo....",
    "................",
    "................",
    "...GGGGGGGGGG...",
    "....GGGGGGGG....",
    "................",
]

CHAR_EAST_STEP2 = [
    ".....oooooo.....",
    "....oHHHHHHo....",
    "...oHHhhhhhHo...",
    "...oHhhhddddo...",
    "...ohhhdSSSSo...",
    "...ohhdSSSSSo...",
    "...ohdSSSeSSo...",
    "...ohdSSSwbSo...",
    "....odSSSSso....",
    ".....ooosoo.....",
    "....ooTTPPoo....",
    "....oTTTPPPo....",
    "....oTTPPuTo....",
    "....oPPPoSSo....",
    ".....oopooo.....",
    ".....opp.ppo....",
    "....opp..ppo....",
    "...oBBo..oBBo...",
    "....oo....oo....",
    "................",
    "................",
    "...GGGGGGGGGG...",
    "....GGGGGGGG....",
    "................",
]


def flip_matrix_h(matrix: list[str]) -> list[str]:
    return [row[::-1] for row in matrix]


def apply_hat_straw(matrix: list[str]) -> list[str]:
    """Adds a cute rounded Stardew straw hat to the top rows."""
    m = [list(r) for r in matrix]
    # Find top non-empty row
    top = 0
    for y, r in enumerate(m):
        if any(c != "." for c in r):
            top = y
            break
    # Place rounded straw hat sitting snugly on head
    hat_rows = [
        (top - 1, ".....oooooo....."),
        (top,     "....oYYYYYYo...."),
        (top + 1, "...oYrrrrrrYo..."),
        (top + 2, "..oYYYYyyYYYYo.."),
    ]
    for y, line in hat_rows:
        if 0 <= y < len(m):
            for x, ch in enumerate(line):
                if ch != ".":
                    m[y][x] = ch
    return ["".join(r) for r in m]


def apply_ribbon(matrix: list[str]) -> list[str]:
    """Adds a cute hair ribbon on top for Maya."""
    m = [list(r) for r in matrix]
    top = 0
    for y, r in enumerate(m):
        if any(c != "." for c in r):
            top = y
            break
    if top > 0:
        ribbon = ".....orAro......"
        for x, ch in enumerate(ribbon):
            if ch != ".":
                m[top][x] = ch
    return ["".join(r) for r in m]


def apply_beard(matrix: list[str], direction: str) -> list[str]:
    """Adds a neat cozy beard for Bram / Kakek Oren."""
    if direction == "north":
        return matrix
    m = [list(r) for r in matrix]
    for y in range(len(m)):
        row = m[y]
        if "b" in row and y + 1 < len(m):
            if direction == "south":
                for x in range(5, 11):
                    if m[y + 1][x] in ("S", "s"):
                        m[y + 1][x] = "h"
                if y + 2 < len(m):
                    for x in range(6, 10):
                        if m[y + 2][x] in ("S", "s", "o"):
                            m[y + 2][x] = "d"
            elif direction == "east":
                for x in range(8, 12):
                    if m[y + 1][x] in ("S", "s"):
                        m[y + 1][x] = "h"
            elif direction == "west":
                for x in range(4, 8):
                    if m[y + 1][x] in ("S", "s"):
                        m[y + 1][x] = "h"
            break
    return ["".join(r) for r in m]


def build_character_sheet(filename: str, palette: dict, accessory: str = "none", beard: bool = False):
    """Builds a crisp 128x192 (4x4 of 32x48) character spritesheet."""
    sheet = Image.new("RGBA", (128, 192), (0, 0, 0, 0))

    east_frames = [CHAR_EAST_IDLE, CHAR_EAST_STEP1, CHAR_EAST_IDLE, CHAR_EAST_STEP2]
    west_frames = [flip_matrix_h(f) for f in east_frames]

    rows = [
        ("south", [CHAR_SOUTH_IDLE, CHAR_SOUTH_STEP1, CHAR_SOUTH_IDLE, CHAR_SOUTH_STEP2]),
        ("west",  west_frames),
        ("east",  east_frames),
        ("north", [CHAR_NORTH_IDLE, CHAR_NORTH_STEP1, CHAR_NORTH_IDLE, CHAR_NORTH_STEP2]),
    ]

    for r_idx, (direction, frames) in enumerate(rows):
        for c_idx, mat in enumerate(frames):
            m = mat
            if beard:
                m = apply_beard(m, direction)
            if accessory == "straw":
                m = apply_hat_straw(m)
            elif accessory == "ribbon":
                m = apply_ribbon(m)
            frame_img = render_matrix(m, palette, scale=2, canvas_w=16, canvas_h=24)
            sheet.paste(frame_img, (c_idx * 32, r_idx * 48))

    sheet.save(os.path.join(OUT_DIR, filename))


# =====================================================================
# 2. STARDEW-STYLE FARM & MEADOW ANIMALS (16x16 -> scaled 2x to 32x32)
#    4 frames facing RIGHT (frontend flips X for LEFT!)
# =====================================================================

CHICKEN_0 = [
    "................",
    "................",
    ".........rr.....",
    "........orRo....",
    "........oWWWo...",
    ".......oWWWeYo..",
    "...oo..oWWWWo...",
    "..oWWooWWWWWoo..",
    ".oWWWWWWWWWWWo..",
    ".oWWwwWWWWWWWo..",
    "..oWwwwWWWWWo...",
    "...oWWWWWWwo....",
    "....ooooooo.....",
    ".....oY.oY......",
    "...GGGGGGGGGG...",
    "................",
]

CHICKEN_1 = [
    "................",
    ".........rr.....",
    "........orRo....",
    "........oWWWo...",
    ".......oWWWeYo..",
    "...oo..oWWWWo...",
    "..oWWooWWWWWoo..",
    ".oWWWWWWWWWWWo..",
    ".oWWwwWWWWWWWo..",
    "..oWwwwWWWWWo...",
    "...oWWWWWWwo....",
    "....ooooooo.....",
    "....oY...oY.....",
    "................",
    "...GGGGGGGGGG...",
    "................",
]

CHICKEN_2 = [
    "................",
    "................",
    ".........rr.....",
    "........orRo....",
    "........oWWWo...",
    ".......oWWWeYo..",
    "...oo..oWWWWo...",
    "..oWWooWWWWWoo..",
    ".oWWWWWWWWWWWo..",
    ".oWWwwWWWWWWWo..",
    "..oWwwwWWWWWo...",
    "...oWWWWWWwo....",
    "....ooooooo.....",
    "......oYoY......",
    "...GGGGGGGGGG...",
    "................",
]

COW_0 = [
    "................",
    "..........oo.oo.",
    ".........oYYoYYo",
    "....oooooWWWWWo.",
    "..ooWWbbWWWeWpo.",
    ".oWWWWbbWWWWWppo",
    ".oWWbbWWWWWWpppo",
    ".oWWWWWWWWWWooo.",
    ".oWWWWbbWWWWo...",
    "..oWWWbbWWwo....",
    "..oWooooooWo....",
    "..oWo....oWo....",
    "..oBo....oBo....",
    "..oo......oo....",
    ".GGGGGGGGGGGGGG.",
    "................",
]

COW_1 = [
    "..........oo.oo.",
    ".........oYYoYYo",
    "....oooooWWWWWo.",
    "..ooWWbbWWWeWpo.",
    ".oWWWWbbWWWWWppo",
    ".oWWbbWWWWWWpppo",
    ".oWWWWWWWWWWooo.",
    ".oWWWWbbWWWWo...",
    "..oWWWbbWWwo....",
    "..oWooooooWo....",
    ".oWo......oWo...",
    ".oBo......oBo...",
    "..oo......oo....",
    "................",
    ".GGGGGGGGGGGGGG.",
    "................",
]

COW_2 = [
    "................",
    "..........oo.oo.",
    ".........oYYoYYo",
    "....oooooWWWWWo.",
    "..ooWWbbWWWeWpo.",
    ".oWWWWbbWWWWWppo",
    ".oWWbbWWWWWWpppo",
    ".oWWWWWWWWWWooo.",
    ".oWWWWbbWWWWo...",
    "..oWWWbbWWwo....",
    "..oWooooooWo....",
    "...oWo..oWo.....",
    "...oBo..oBo.....",
    "...oo....oo.....",
    ".GGGGGGGGGGGGGG.",
    "................",
]

SHEEP_0 = [
    "................",
    "................",
    "....oooooooo....",
    "..ooWWWWWWWWoo..",
    ".oWWwwWWWWWWwWo.",
    ".oWWWWWWWWdddeo.",
    ".oWWwwWWWdddddo.",
    ".oWWWWWWWdddddo.",
    "..oWWwwWWwdddo..",
    "...oWWWWWWooo...",
    "....ooooooo.....",
    "....oBo..oBo....",
    "....oo....oo....",
    "................",
    "..GGGGGGGGGGGG..",
    "................",
]

SHEEP_1 = [
    "................",
    "....oooooooo....",
    "..ooWWWWWWWWoo..",
    ".oWWwwWWWWWWwWo.",
    ".oWWWWWWWWdddeo.",
    ".oWWwwWWWdddddo.",
    ".oWWWWWWWdddddo.",
    "..oWWwwWWwdddo..",
    "...oWWWWWWooo...",
    "....ooooooo.....",
    "...oBo....oBo...",
    "...oo......oo...",
    "................",
    "................",
    "..GGGGGGGGGGGG..",
    "................",
]

SHEEP_2 = [
    "................",
    "................",
    "....oooooooo....",
    "..ooWWWWWWWWoo..",
    ".oWWwwWWWWWWwWo.",
    ".oWWWWWWWWdddeo.",
    ".oWWwwWWWdddddo.",
    ".oWWWWWWWdddddo.",
    "..oWWwwWWwdddo..",
    "...oWWWWWWooo...",
    "....ooooooo.....",
    ".....oBooBo.....",
    ".....oo..oo.....",
    "................",
    "..GGGGGGGGGGGG..",
    "................",
]

RABBIT_0 = [
    "................",
    "................",
    ".........oo.oo..",
    "........oBpoBpo.",
    "........oBpoBpo.",
    "........oBBBBBo.",
    "....ooooBBBeBpo.",
    "..ooBBBBBBBBBo..",
    ".oWBBBBBBBBBo...",
    ".oWBBbbBBBBBo...",
    "..ooBBBBBBbo....",
    "...oBBooBBo.....",
    "....oo..oo......",
    "................",
    "..GGGGGGGGGGG...",
    "................",
]

RABBIT_1 = [
    ".........oo.oo..",
    "........oBpoBpo.",
    "........oBpoBpo.",
    "........oBBBBBo.",
    "....ooooBBBeBpo.",
    "..ooBBBBBBBBBo..",
    ".oWBBBBBBBBBo...",
    ".oWBBbbBBBBBo...",
    "..ooBBBBBBbo....",
    "..oBBo...oBBo...",
    "...oo.....oo....",
    "................",
    "................",
    "................",
    "..GGGGGGGGGGG...",
    "................",
]


def build_animal_sheet(filename: str, frames: list[list[str]], palette: dict):
    """Builds a 128x32 (4 frames of 32x32) animal spritesheet."""
    sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for i, mat in enumerate(frames):
        img = render_matrix(mat, palette, scale=2, canvas_w=16, canvas_h=16)
        sheet.paste(img, (i * 32, 0))
    sheet.save(os.path.join(OUT_DIR, filename))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    outline = (48, 30, 22, 255)
    shadow = (28, 46, 24, 90)
    eye = (36, 26, 32, 255)
    glint = (255, 255, 255, 255)
    blush = (244, 154, 146, 255)

    # 1. Main Character (Stardew Farmer — warm rounded farmer with straw hat & blue overalls)
    build_character_sheet("player_sheet.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (162, 102, 58, 255), "h": (122, 72, 40, 255), "d": (86, 48, 28, 255),
        "S": (250, 208, 174, 255), "s": (222, 174, 138, 255),
        "T": (226, 86, 72, 255), "t": (196, 66, 56, 255), "u": (158, 48, 42, 255),
        "P": (72, 114, 176, 255), "p": (52, 86, 142, 255),
        "A": (244, 204, 78, 255), "B": (94, 58, 36, 255),
        "Y": (244, 212, 118, 255), "y": (212, 176, 84, 255), "r": (196, 64, 58, 255),
    }, accessory="straw", beard=False)

    # 2. Maya (Cheerful blonde florist with red hair ribbon & green cottage dress)
    build_character_sheet("npc_maya.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (250, 216, 122, 255), "h": (224, 174, 76, 255), "d": (184, 132, 48, 255),
        "S": (252, 214, 182, 255), "s": (226, 182, 148, 255),
        "T": (106, 178, 108, 255), "t": (82, 152, 86, 255), "u": (62, 122, 68, 255),
        "P": (88, 156, 92, 255), "p": (66, 126, 70, 255),
        "A": (248, 240, 222, 255), "B": (118, 76, 48, 255),
        "r": (226, 76, 104, 255),
    }, accessory="ribbon", beard=False)

    # 3. Bram (Village carpenter/blacksmith with beard & leather apron)
    build_character_sheet("npc_bram.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (112, 76, 56, 255), "h": (78, 50, 36, 255), "d": (54, 34, 24, 255),
        "S": (236, 188, 152, 255), "s": (206, 156, 122, 255),
        "T": (198, 104, 62, 255), "t": (168, 82, 46, 255), "u": (132, 62, 34, 255),
        "P": (122, 80, 50, 255), "p": (84, 56, 38, 255),
        "A": (224, 186, 92, 255), "B": (62, 42, 32, 255),
    }, accessory="none", beard=True)

    # 4. Kakek Oren (Kind silver-haired village elder in cozy blue cardigan)
    build_character_sheet("npc_oren.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (246, 246, 252, 255), "h": (214, 216, 228, 255), "d": (176, 178, 194, 255),
        "S": (246, 204, 174, 255), "s": (218, 174, 144, 255),
        "T": (96, 132, 184, 255), "t": (74, 106, 156, 255), "u": (56, 84, 128, 255),
        "P": (112, 92, 72, 255), "p": (86, 68, 54, 255),
        "A": (214, 176, 96, 255), "B": (78, 54, 38, 255),
    }, accessory="none", beard=True)

    # 5. Animals!
    build_animal_sheet("animal_chicken.png", [CHICKEN_0, CHICKEN_1, CHICKEN_0, CHICKEN_2], {
        "o": outline, "G": shadow, "e": eye,
        "W": (252, 248, 238, 255), "w": (222, 212, 196, 255),
        "r": (224, 62, 58, 255), "R": (248, 96, 88, 255),
        "Y": (242, 168, 48, 255),
    })

    build_animal_sheet("animal_cow.png", [COW_0, COW_1, COW_0, COW_2], {
        "o": outline, "G": shadow, "e": eye,
        "W": (250, 244, 236, 255), "w": (218, 208, 196, 255),
        "b": (112, 76, 52, 255), "p": (246, 184, 188, 255),
        "Y": (232, 214, 162, 255), "B": (68, 52, 44, 255),
    })

    build_animal_sheet("animal_sheep.png", [SHEEP_0, SHEEP_1, SHEEP_0, SHEEP_2], {
        "o": outline, "G": shadow, "e": (255, 255, 255, 255),
        "W": (252, 248, 238, 255), "w": (222, 214, 198, 255),
        "d": (84, 72, 68, 255), "B": (66, 54, 50, 255),
    })

    build_animal_sheet("animal_rabbit.png", [RABBIT_0, RABBIT_1, RABBIT_0, RABBIT_1], {
        "o": outline, "G": shadow, "e": eye,
        "B": (186, 138, 96, 255), "b": (152, 108, 72, 255),
        "p": (244, 178, 182, 255), "W": (252, 248, 242, 255),
    })

    print("Generated organic Stardew-style character & animal spritesheets in:", OUT_DIR)


if __name__ == "__main__":
    main()
