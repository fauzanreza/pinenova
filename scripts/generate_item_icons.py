#!/usr/bin/env python3
"""
Generates crisp 16x16 (scaled 2x to 32x32) Stardew Valley / Terraria-style
pixel art item, tool, food, and world prop icons into src/assets/stardew/items/.
"""

import os
from PIL import Image

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ITEMS_DIR = os.path.join(BASE_DIR, "src", "assets", "stardew", "items")
STARDEW_DIR = os.path.join(BASE_DIR, "src", "assets", "stardew")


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


O = (42, 26, 18, 255)       # dark warm outline
W1 = (192, 134, 78, 255)    # wood light
W2 = (152, 98, 52, 255)     # wood mid
W3 = (108, 66, 34, 255)     # wood dark
S1 = (204, 210, 218, 255)   # stone/iron light
S2 = (146, 152, 164, 255)   # stone/iron mid
S3 = (96, 102, 114, 255)    # stone/iron dark
G1 = (138, 206, 84, 255)    # green light
G2 = (88, 154, 56, 255)     # green mid
G3 = (52, 104, 38, 255)     # green dark
R1 = (248, 108, 96, 255)    # red light
R2 = (214, 52, 56, 255)     # red mid
R3 = (152, 30, 38, 255)     # red dark
Y1 = (255, 232, 116, 255)   # gold/flame light
Y2 = (238, 178, 54, 255)    # gold/bread mid
Y3 = (182, 118, 36, 255)    # gold/bread dark
P1 = (212, 118, 224, 255)   # purple/jam light
P2 = (162, 62, 178, 255)    # purple/jam mid
C1 = (246, 240, 224, 255)   # cream/glass highlight


def main():
    os.makedirs(ITEMS_DIR, exist_ok=True)
    os.makedirs(STARDEW_DIR, exist_ok=True)

    # --- AXE (wood & stone) ---
    AXE = [
        "................",
        "........oooo....",
        ".......oHHMHo...",
        "......oHHMMMo...",
        "......oHMMMoW...",
        "......oMMooW1o..",
        ".......oo.oW2o..",
        ".........oW1W3o.",
        "........oW1W2o..",
        ".......oW1W2o...",
        "......oW1W2o....",
        ".....oW1W2o.....",
        "....oW1W2o......",
        "...oW2W3o.......",
        "...oooo.........",
        "................",
    ]
    render_16(AXE, {"o": O, "H": W1, "M": W2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "wood_axe.png"))
    render_16(AXE, {"o": O, "H": S1, "M": S2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "stone_axe.png"))

    # --- PICKAXE (wood & stone) ---
    PICKAXE = [
        "................",
        ".....oooooo.....",
        "....oHHHHMMo....",
        "...oHHooMMMo....",
        "...oo..oW1MMo...",
        "........oW2MMo..",
        "........oW1oMo..",
        ".......oW1W2oo..",
        "......oW1W2o....",
        ".....oW1W2o.....",
        "....oW1W2o......",
        "...oW1W2o.......",
        "..oW2W3o........",
        "..oooo..........",
        "................",
        "................",
    ]
    render_16(PICKAXE, {"o": O, "H": W1, "M": W2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "wood_pickaxe.png"))
    render_16(PICKAXE, {"o": O, "H": S1, "M": S2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "stone_pickaxe.png"))

    # --- HOE ---
    HOE = [
        "................",
        "......oooooo....",
        ".....oHHHHMMo...",
        ".....oMMoooW1o..",
        "......oo..oW2o..",
        ".........oW1W2o.",
        "........oW1W2o..",
        ".......oW1W2o...",
        "......oW1W2o....",
        ".....oW1W2o.....",
        "....oW1W2o......",
        "...oW1W2o.......",
        "..oW2W3o........",
        "..oooo..........",
        "................",
        "................",
    ]
    render_16(HOE, {"o": O, "H": S1, "M": S2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "wood_hoe.png"))

    # --- SWORD (wood & stone) ---
    SWORD = [
        "................",
        "............oo..",
        "...........oHHo.",
        "..........oHHMo.",
        ".........oHHMo..",
        "........oHHMo...",
        ".......oHHMo....",
        "......oHHMo.....",
        "....ooHHMo......",
        "...oYYMMo.......",
        "....oW1YYo......",
        "...oW2W3o.......",
        "..oW2W3o........",
        "..oYYo..........",
        "...oo...........",
        "................",
    ]
    render_16(SWORD, {"o": O, "H": W1, "M": W2, "Y": Y2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "wood_sword.png"))
    render_16(SWORD, {"o": O, "H": S1, "M": S2, "Y": Y2, "W": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "stone_sword.png"))

    # --- WOOD LOG ---
    WOOD = [
        "................",
        "................",
        "................",
        "....ooooooooo...",
        "...o11222222oo..",
        "..o111223222oYo.",
        "..o122232222oY2o",
        "..o222322232oY2o",
        "..o223222322oY2o",
        "..o332223223oYo.",
        "...o33333333oo..",
        "....ooooooooo...",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(WOOD, {"o": O, "1": W1, "2": W2, "3": W3, "Y": Y1}, os.path.join(ITEMS_DIR, "wood.png"))

    # --- WOOD PLANK ---
    PLANK = [
        "................",
        "................",
        "..oooooooooooo..",
        ".o111111111111o.",
        ".o222222222222o.",
        ".o333333333333o.",
        ".o111111o11111o.",
        ".o222222o22222o.",
        ".o333333333333o.",
        ".o111111111111o.",
        ".o222222222222o.",
        ".o333333333333o.",
        "..oooooooooooo..",
        "................",
        "................",
        "................",
    ]
    render_16(PLANK, {"o": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "plank.png"))

    # --- STICK ---
    STICK = [
        "................",
        "...........oo...",
        "..........o12o..",
        ".........o12o...",
        "........o12o....",
        ".......o12o.....",
        "......o12o......",
        ".....o12o.......",
        "....o12o........",
        "...o12o.........",
        "..o23o..........",
        "..ooo...........",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(STICK, {"o": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "stick.png"))

    # --- STONE ---
    STONE = [
        "................",
        "................",
        "................",
        ".....oooooo.....",
        "...oo111122oo...",
        "..o1111222222o..",
        "..o1122222233o..",
        ".o122222333333o.",
        ".o222233333333o.",
        "..o2333333333o..",
        "...o33333333o...",
        "....oooooooo....",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(STONE, {"o": O, "1": S1, "2": S2, "3": S3}, os.path.join(ITEMS_DIR, "stone.png"))

    # --- IRON ORE ---
    IRON = [
        "................",
        "................",
        ".....oooooo.....",
        "...oo112222oo...",
        "..o122YY22222o..",
        "..o22YY222233o..",
        ".o2222222YY333o.",
        ".o22YY233YY333o.",
        "..o2YY3333333o..",
        "...o33333333o...",
        "....oooooooo....",
        "................",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(IRON, {"o": O, "1": S1, "2": S2, "3": S3, "Y": (224, 154, 102, 255)}, os.path.join(ITEMS_DIR, "iron_ore.png"))

    # --- BERRY ---
    BERRY = [
        "................",
        ".......oo.......",
        ".....ooGGoo.....",
        "....oGGGGGGoo...",
        ".....ooGGoGGGo..",
        "....ooRRRRoo....",
        "...oR1RRRRRRo...",
        "..oR11RRRRRRRo..",
        "..oRRRRRRRRR3o..",
        "..oRRRRRRRR33o..",
        "...oRRRRRR33o...",
        "....ooRRR3oo....",
        "......oooo......",
        "................",
        "................",
        "................",
    ]
    render_16(BERRY, {"o": O, "G": G2, "1": C1, "R": R2, "3": R3}, os.path.join(ITEMS_DIR, "berry.png"))

    # --- APPLE ---
    APPLE = [
        "................",
        "........oo......",
        ".......oWoGG....",
        "....ooooWGGGo...",
        "...oR1RRooGGo...",
        "..oR11RRRRRRo...",
        "..oRRRRRRRR3o...",
        "..oRRRRRRRR3o...",
        "..oRRRRRRR33o...",
        "...oRRRRR33o....",
        "....oRRR33o.....",
        ".....oo3oo......",
        "......ooo.......",
        "................",
        "................",
        "................",
    ]
    render_16(APPLE, {"o": O, "W": W3, "G": G1, "1": R1, "R": R2, "3": R3}, os.path.join(ITEMS_DIR, "apple.png"))

    # --- BERRY JAM ---
    JAM = [
        "................",
        "....oooooooo....",
        "...oRRRRRRRRo...",
        "....oooooooo....",
        "...oCCCCCCCCo...",
        "..oCCPPPPPCCCo..",
        "..oCP1PPPPPPPo..",
        "..oCP1PPPPPPPo..",
        "..oCPPPPPPPPPo..",
        "..oCPPPPPPPPPo..",
        "..oCCPPPPPPCCo..",
        "...oCCCCCCCCo...",
        "....oooooooo....",
        "................",
        "................",
        "................",
    ]
    render_16(JAM, {"o": O, "R": R2, "C": C1, "P": P2, "1": P1}, os.path.join(ITEMS_DIR, "berry_jam.png"))

    # --- WARM BREAD ---
    BREAD = [
        "................",
        "................",
        "................",
        "....oooooooo....",
        "..oo11111111oo..",
        ".o112211221111o.",
        ".o122212221222o.",
        ".o222222222222o.",
        ".o222222222223o.",
        "..o3333333333o..",
        "...oooooooooo...",
        "................",
        "................",
        "................",
        "................",
        "................",
    ]
    render_16(BREAD, {"o": O, "1": Y1, "2": Y2, "3": Y3}, os.path.join(ITEMS_DIR, "bread.png"))

    # --- WHEAT SEED ---
    SEED = [
        "................",
        "................",
        ".....oooooo.....",
        "....oCCCCCCo....",
        "...oCC1111CCo...",
        "...oC122221Co...",
        "...oC12Y221Co...",
        "...oC122Y21Co...",
        "...oC12Y221Co...",
        "...oC122221Co...",
        "...oCC1111CCo...",
        "....oCCCCCCo....",
        ".....oooooo.....",
        "................",
        "................",
        "................",
    ]
    render_16(SEED, {"o": O, "C": W1, "1": Y1, "2": Y2, "Y": G2}, os.path.join(ITEMS_DIR, "wheat_seed.png"))

    # --- WILDFLOWER ---
    FLOWER = [
        "................",
        "......oooo......",
        ".....oYYYYo.....",
        "...ooYYCCYYoo...",
        "..oYYYCCCCYYYo..",
        "...ooYYCCYYoo...",
        ".....oYYYYo.....",
        "......ooGo......",
        ".....ooGGo......",
        "....oGGGo.......",
        "......oGo.......",
        "......oGo.......",
        ".......o........",
        "................",
        "................",
        "................",
    ]
    render_16(FLOWER, {"o": O, "Y": Y1, "C": R1, "G": G2}, os.path.join(ITEMS_DIR, "flower.png"))

    # --- WOOD FENCE (icon + world sprite) ---
    FENCE = [
        "................",
        "..ooo......ooo..",
        ".o123o....o123o.",
        ".o123oooooo123o.",
        ".o123111111123o.",
        ".o123222222123o.",
        ".o123oooooo123o.",
        ".o123o....o123o.",
        ".o123oooooo123o.",
        ".o123111111123o.",
        ".o123222222123o.",
        ".o123oooooo123o.",
        ".o123o....o123o.",
        ".o233o....o233o.",
        "..ooo......ooo..",
        "................",
    ]
    render_16(FENCE, {"o": O, "1": W1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "fence.png"))
    render_16(FENCE, {"o": O, "1": W1, "2": W2, "3": W3}, os.path.join(STARDEW_DIR, "prop_fence.png"))

    # --- TORCH (icon + world sprite) ---
    TORCH = [
        "................",
        ".......oo.......",
        "......oY1o......",
        ".....oY11Yo.....",
        ".....oR1YRo.....",
        "......oRRo......",
        "......oooo......",
        "......o12o......",
        "......o12o......",
        "......o12o......",
        "......o12o......",
        "......o12o......",
        "......o23o......",
        ".......oo.......",
        "................",
        "................",
    ]
    render_16(TORCH, {"o": O, "Y": Y2, "1": Y1, "R": R1, "2": W2, "3": W3}, os.path.join(ITEMS_DIR, "torch.png"))
    render_16(TORCH, {"o": O, "Y": Y2, "1": Y1, "R": R1, "2": W2, "3": W3}, os.path.join(STARDEW_DIR, "prop_torch.png"))

    # --- PLANTED WHEAT CROP (world sprite) ---
    CROP = [
        "................",
        "................",
        "................",
        "....o..oo..o....",
        "...oGoY1YoGo....",
        "...oG1Y2Y1Go....",
        "..oGG1Y2Y1GGo...",
        "...oG2Y2Y2Go....",
        "...oG2G2G2Go....",
        "....oG3G3Go.....",
        "....oG3G3Go.....",
        "...oo33333oo....",
        "..o333333333o...",
        "...ooooooooo....",
        "................",
        "................",
    ]
    render_16(CROP, {"o": O, "G": G1, "1": Y1, "2": Y2, "Y": Y1, "3": G3}, os.path.join(STARDEW_DIR, "crop_wheat.png"))

    print("Generated all Stardew item & prop icons in:", ITEMS_DIR)


if __name__ == "__main__":
    main()
