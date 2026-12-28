#!/usr/bin/env python3
"""
Generates crisp Stardew Valley x Minecraft expansion pixel art:
- Items: fishing_rod, watering_can, fish_carp, fish_salmon, fish_golden_koi,
         strawberry_seed, strawberry, wheat, slime_gel, campfire
- World props: prop_chest, prop_campfire
- Multi-stage crops: crop_wheat_0..2, crop_strawberry_0..2
- Animated mob: mob_slime (128x32, 4 bouncy frames)
"""

import os
from PIL import Image

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STARDEW_DIR = os.path.join(BASE_DIR, "src", "assets", "stardew")
ITEMS_DIR = os.path.join(STARDEW_DIR, "items")


def render_16(matrix: list[str], palette: dict, out_path: str, scale: int = 2):
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(matrix[:16]):
        for x, ch in enumerate(row[:16]):
            col = palette.get(ch)
            if col is not None:
                img.putpixel((x, y), col)
    if scale != 1:
        img = img.resize((16 * scale, 16 * scale), Image.NEAREST)
    img.save(out_path)


O = (42, 26, 18, 255)
W1 = (196, 138, 82, 255)
W2 = (152, 98, 52, 255)
W3 = (108, 66, 34, 255)
B1 = (126, 206, 244, 255)
B2 = (66, 146, 204, 255)
B3 = (42, 96, 152, 255)
G1 = (144, 214, 88, 255)
G2 = (86, 164, 58, 255)
G3 = (48, 108, 38, 255)
R1 = (252, 114, 104, 255)
R2 = (218, 48, 56, 255)
R3 = (152, 28, 36, 255)
Y1 = (255, 236, 118, 255)
Y2 = (238, 178, 46, 255)
Y3 = (178, 116, 28, 255)
S1 = (206, 212, 222, 255)
S2 = (146, 154, 168, 255)
C1 = (252, 248, 238, 255)
SH = (26, 40, 22, 95)


def main():
    os.makedirs(ITEMS_DIR, exist_ok=True)

    # 1. Fishing Rod
    ROD = [
        "................",
        "...........oo...",
        "..........o12o..",
        ".........o12oC..",
        "........o12o.C..",
        ".......o12o..C..",
        "......o12o...C..",
        ".....o12o....C..",
        "....o12o.....C..",
        "...o12o.....oRo.",
        "..o23o......oRo.",
        "..o3o........oo.",
        "..oo............",
        "................",
        "................",
        "................",
    ]
    render_16(ROD, {"o": O, "1": W1, "2": W2, "3": W3, "C": C1, "R": R2}, os.path.join(ITEMS_DIR, "fishing_rod.png"))

    # 2. Watering Can
    CAN = [
        "................",
        "................",
        "......ooooo.....",
        ".....oBoooBo....",
        "..oo.oBo.oBo....",
        ".o11ooBoooBo....",
        "..oo11BBBBBoo...",
        "....o1BBBBBBBo..",
        "....oBBBBBBB2o..",
        "....oBBBBBB22o..",
        "....oBBBBB222o..",
        "....o22222222o..",
        ".....oooooooo...",
        "................",
        "................",
        "................",
    ]
    render_16(CAN, {"o": O, "1": B1, "B": B2, "2": B3}, os.path.join(ITEMS_DIR, "watering_can.png"))

    # 3. Fish (Carp, Salmon, Golden Koi)
    FISH = [
        "................",
        "................",
        "................",
        "......ooooo.....",
        "....oo11112oo...",
        "..oo1111222e2o..",
        ".o2o1122222222o.",
        ".o222222222222o.",
        ".o2o2222233332o.",
        "..oo22333333oo..",
        "....oo3333oo....",
        "......oooo......",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(FISH, {"o": O, "1": B1, "2": B2, "3": B3, "e": O}, os.path.join(ITEMS_DIR, "fish_carp.png"))
    render_16(FISH, {"o": O, "1": R1, "2": (236, 118, 92, 255), "3": R3, "e": O}, os.path.join(ITEMS_DIR, "fish_salmon.png"))
    render_16(FISH, {"o": O, "1": Y1, "2": Y2, "3": Y3, "e": O}, os.path.join(ITEMS_DIR, "fish_golden_koi.png"))

    # 4. Strawberry & Seed
    STRAW = [
        "................",
        "......oooo......",
        "....ooGGGGoo....",
        "...oGG1GG1GGo...",
        "....ooRRRRoo....",
        "...oR1RYRRRRo...",
        "..oRR1RRRRRYRo..",
        "..oRRYRRRRYR3o..",
        "..oRRRRRYRRR3o..",
        "...oRYRRRRR3o...",
        "....oRRRRY3o....",
        ".....oRRR3o.....",
        "......ooo.......",
        "................",
        "................",
        "................",
    ]
    render_16(STRAW, {"o": O, "G": G2, "1": G1, "R": R2, "Y": Y1, "3": R3}, os.path.join(ITEMS_DIR, "strawberry.png"))

    SSEED = [
        "................",
        ".....oooooo.....",
        "....oCCCCCCo....",
        "...oCCRRRRCCo...",
        "...oCR1RR1RCo...",
        "...oCRRYRRRCo...",
        "...oCRRRRYRCo...",
        "...oCCRRRRCCo...",
        "...oCCGGGGCCo...",
        "....oCCCCCCo....",
        ".....oooooo.....",
        "................",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(SSEED, {"o": O, "C": C1, "R": R2, "1": R1, "Y": Y1, "G": G2}, os.path.join(ITEMS_DIR, "strawberry_seed.png"))

    # 5. Harvested Wheat Bundle
    WHEAT = [
        "................",
        ".......oo.oo....",
        "......o12o12o...",
        ".....o12o12o....",
        "....o12o12o.....",
        "...o12o12o......",
        "....o23o23o.....",
        ".....oRRRRo.....",
        ".....o23o23o....",
        "....o23o..o23o..",
        "...o23o....o23o.",
        "...ooo......ooo.",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(WHEAT, {"o": O, "1": Y1, "2": Y2, "3": Y3, "R": R2}, os.path.join(ITEMS_DIR, "wheat.png"))

    # 6. Slime Gel
    GEL = [
        "................",
        "................",
        "................",
        ".....oooooo.....",
        "...oo1111GGoo...",
        "..o111C1GGGGGo..",
        "..o11GGGGGGG3o..",
        ".o1GGGGGGGGGG3o.",
        ".oGGGGGGGGGGG3o.",
        ".oGGG333333333o.",
        "..oooooooooooo..",
        "................",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(GEL, {"o": O, "1": G1, "G": G2, "3": G3, "C": C1}, os.path.join(ITEMS_DIR, "slime_gel.png"))

    # 7. Campfire (icon + world sprite)
    CAMP = [
        "................",
        ".......oo.......",
        "......oYYo......",
        ".....oY11Yo.....",
        "....oR111YRo....",
        "....oRY11YRo....",
        ".....oRYYRo.....",
        "......oRRo......",
        "...oo..oo..oo...",
        "..o12oooooo21o..",
        ".o123oS11So321o.",
        "..oo3oS22So3oo..",
        "..oS12333321So..",
        "..oS22222222So..",
        "...GGGGGGGGGG...",
        "................",
    ]
    render_16(CAMP, {"o": O, "Y": Y2, "1": Y1, "R": R1, "2": W2, "3": W3, "S": S2, "G": SH}, os.path.join(ITEMS_DIR, "campfire.png"))
    render_16(CAMP, {"o": O, "Y": Y2, "1": Y1, "R": R1, "2": W2, "3": W3, "S": S2, "G": SH}, os.path.join(STARDEW_DIR, "prop_campfire.png"))

    # 8. Treasure Chest (world sprite)
    CHEST = [
        "................",
        "................",
        "..oooooooooooo..",
        ".oY1111111111Yo.",
        ".oY2222222222Yo.",
        ".oY2222YY2222Yo.",
        ".oYYYYYYYYYYYYo.",
        ".oY333oY1o333Yo.",
        ".oY222oY2o222Yo.",
        ".oY222oooo222Yo.",
        ".oY3333333333Yo.",
        ".oYYYYYYYYYYYYo.",
        "..oooooooooooo..",
        "..GGGGGGGGGGGG..",
        "................",
        "................",
    ]
    render_16(CHEST, {"o": O, "Y": Y2, "1": W1, "2": W2, "3": W3, "G": SH}, os.path.join(STARDEW_DIR, "prop_chest.png"))

    # 9. Multi-stage Wheat & Strawberry Crops (stage 0 sprout, stage 1 growing, stage 2 ripe!)
    SPROUT = [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "......oo..oo....",
        ".....oG1oo1Go...",
        "......ooGGoo....",
        ".......oGGo.....",
        "......oo33oo....",
        ".....o333333o...",
        "......oooooo....",
        "................",
        "................",
    ]
    render_16(SPROUT, {"o": O, "G": G2, "1": G1, "3": W3}, os.path.join(STARDEW_DIR, "crop_wheat_0.png"))
    render_16(SPROUT, {"o": O, "G": G2, "1": G1, "3": W3}, os.path.join(STARDEW_DIR, "crop_strawberry_0.png"))

    GROWING = [
        "................",
        "................",
        "................",
        "................",
        ".....oo..oo.....",
        "....oG1oo1Go....",
        "...oGG1GG1GGo...",
        "....oGGGGGGoo...",
        ".....oG22GGo....",
        ".....oG33GGo....",
        "....ooG33Goo....",
        "....o333333o....",
        ".....oooooo.....",
        "................",
        "................",
        "................",
    ]
    render_16(GROWING, {"o": O, "G": G2, "1": G1, "2": G2, "3": G3}, os.path.join(STARDEW_DIR, "crop_wheat_1.png"))
    render_16(GROWING, {"o": O, "G": G2, "1": G1, "2": G2, "3": G3}, os.path.join(STARDEW_DIR, "crop_strawberry_1.png"))

    WHEAT_RIPE = [
        "................",
        "....oo..oo..oo..",
        "...o12oo12oo12o.",
        "...o12oo12oo12o.",
        "....o23o23o23o..",
        "...oG12G12G12o..",
        "...oG23G23G23o..",
        "....oGGGGGGGo...",
        "....oG33333Go...",
        "....oG33333Go...",
        "...oo3333333oo..",
        "...o333333333o..",
        "....ooooooooo...",
        "................",
        "................",
        "................",
    ]
    render_16(WHEAT_RIPE, {"o": O, "1": Y1, "2": Y2, "3": Y3, "G": G2}, os.path.join(STARDEW_DIR, "crop_wheat_2.png"))

    STRAW_RIPE = [
        "................",
        "................",
        ".....oooooo.....",
        "...ooGG11GGoo...",
        "..oGG1GGGG1GGo..",
        ".oGG1oRRoG1oRRo.",
        ".oGGoR1RRoGR1RRo",
        ".oGGoRRRRoGRRRRo",
        "..oGGoRRooGoRRo.",
        "...oGGGGGGGGGo..",
        "....o3333333o...",
        ".....ooooooo....",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(STRAW_RIPE, {"o": O, "G": G2, "1": G1, "R": R2, "3": G3}, os.path.join(STARDEW_DIR, "crop_strawberry_2.png"))

    # 10. Animated Bouncy Slime Mob (128x32 -> 4 frames of 32x32)
    SLIME_0 = [
        "................",
        "................",
        "................",
        "................",
        ".....oooooo.....",
        "...oo1111GGoo...",
        "..o11C1GGGGGGoo.",
        ".o11GGGGGGGGGG3o",
        ".oGGeGGGGGeGGG3o",
        ".oGGwGGGGGwGGG3o",
        ".oGGGGGGGGGGGG3o",
        "..o33333333333o.",
        "...ooooooooooo..",
        "..GGGGGGGGGGGG..",
        "................",
        "................",
    ]
    SLIME_1 = [
        "................",
        "................",
        ".....oooooo.....",
        "....o1111GGo....",
        "...o11C1GGGGo...",
        "...o1GGGGGGG3o..",
        "..oGGeGGGGeGG3o.",
        "..oGGwGGGGwGG3o.",
        "..oGGGGGGGGGG3o.",
        "...oGGGGGGGG3o..",
        "....o3333333o...",
        ".....ooooooo....",
        "................",
        "...GGGGGGGGGG...",
        "................",
        "................",
    ]
    SLIME_2 = [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....oooooooo....",
        "..oo1111GGGGoo..",
        ".o11C1GGGGGGGG3o",
        "o1GGeGGGGGGGeGG3",
        "oGGGbGGGGGGGbGG3",
        ".o3333333333333o",
        "..ooooooooooooo.",
        ".GGGGGGGGGGGGGG.",
        "................",
        "................",
    ]
    slime_pal = {"o": (26, 56, 28, 255), "1": G1, "G": G2, "3": G3, "C": C1, "e": (24, 24, 32, 255), "w": C1, "b": (244, 148, 152, 255)}
    slime_sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for i, mat in enumerate([SLIME_0, SLIME_1, SLIME_0, SLIME_2]):
        f = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        for y, row in enumerate(mat):
            for x, ch in enumerate(row):
                col = slime_pal.get(ch)
                if ch == "G" and y == 13:
                    col = SH
                if col:
                    f.putpixel((x, y), col)
        slime_sheet.paste(f.resize((32, 32), Image.NEAREST), (i * 32, 0))
    slime_sheet.save(os.path.join(STARDEW_DIR, "mob_slime.png"))

    print("Generated all Stardew x Minecraft expansion assets!")


if __name__ == "__main__":
    main()
