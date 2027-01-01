#!/usr/bin/env python3
"""
Generate crisp 32x32 HD-2D / Stardew-style pixel-art cave tiles & sprites for Pinenova MineScene.
"""
import os
import random
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew", "mine")
os.makedirs(OUT, exist_ok=True)


def clamp(v):
    return max(0, min(255, int(v)))


def shift(col, delta):
    return (clamp(col[0] + delta), clamp(col[1] + delta), clamp(col[2] + delta), 255)


def make_floor(name, base, dark, light, accent, seed):
    rng = random.Random(seed)
    img = Image.new("RGBA", (32, 32), base + (255,))
    px = img.load()
    # Subtle natural stone grain + flagstone crevices
    for y in range(32):
        for x in range(32):
            n = rng.randint(-8, 8)
            px[x, y] = shift(base, n)
    d = ImageDraw.Draw(img)
    # Organic stone seams
    d.line([(0, 15), (14, 15), (16, 17), (31, 17)], fill=dark + (255,))
    d.line([(14, 0), (14, 15)], fill=dark + (255,))
    d.line([(23, 17), (23, 31)], fill=dark + (255,))
    # Subtle top-left bevel highlights along seams
    d.line([(1, 16), (13, 16)], fill=light + (180,))
    d.line([(17, 18), (30, 18)], fill=light + (180,))
    # Tiny pebbles / biome accents (moss, mycelia, frost, ember, arcane glint)
    for _ in range(5):
        ax, ay = rng.randint(2, 28), rng.randint(2, 28)
        d.rectangle([ax, ay, ax + 1, ay + 1], fill=accent + (190,))
    img.save(os.path.join(OUT, f"mine_floor_{name}.png"))


def make_wall(name, top_base, top_hi, cliff_dark, cliff_mid, accent, seed):
    rng = random.Random(seed)
    img = Image.new("RGBA", (32, 32), cliff_dark + (255,))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Top rocky plateau (rows 0..19)
    for y in range(20):
        for x in range(32):
            n = rng.randint(-10, 10)
            px[x, y] = shift(top_base, n)
    # Highlighted top edge & bevel
    d.rectangle([0, 0, 31, 1], fill=top_hi + (255,))
    d.rectangle([0, 18, 31, 20], fill=shift(top_base, -22))
    # Stratified 2.5D cliff front face (rows 20..31)
    for y in range(20, 32):
        for x in range(32):
            col = cliff_mid if y < 27 else cliff_dark
            px[x, y] = shift(col, rng.randint(-7, 7))
    # Vertical rock cracks on cliff face
    for cx in (6, 15, 25):
        d.line([(cx, 20), (cx + rng.randint(-1, 1), 30)], fill=shift(cliff_dark, -18))
    # Biome accent patches on top rim (moss, frost, magma veins, crystals)
    for _ in range(4):
        ax, ay = rng.randint(2, 26), rng.randint(2, 15)
        d.rectangle([ax, ay, ax + 3, ay + 2], fill=accent + (235,))
    img.save(os.path.join(OUT, f"mine_wall_{name}.png"))


def make_bedrock():
    rng = random.Random(999)
    img = Image.new("RGBA", (32, 32), (16, 15, 24, 255))
    px = img.load()
    for y in range(32):
        for x in range(32):
            px[x, y] = shift((24, 22, 34), rng.randint(-6, 6))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 31, 31], outline=(10, 9, 16, 255), width=2)
    d.line([(4, 10), (14, 14), (27, 9)], fill=(12, 11, 18, 255), width=2)
    d.line([(8, 22), (20, 20), (26, 26)], fill=(12, 11, 18, 255), width=2)
    img.save(os.path.join(OUT, "mine_bedrock.png"))


def make_ore_rock(filename, ore_main=None, ore_hi=None, crystal=False):
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Soft contact shadow
    d.ellipse([3, 22, 29, 30], fill=(0, 0, 0, 115))
    # Chunky shaded pixel boulder silhouette
    pts = [(6, 25), (4, 17), (7, 9), (14, 6), (22, 7), (27, 13), (28, 22), (23, 26), (11, 27)]
    d.polygon(pts, fill=(84, 90, 102, 255), outline=(26, 28, 36, 255))
    # Top-left sunlit stone facet
    d.polygon([(7, 15), (9, 9), (15, 7), (21, 9), (19, 15), (12, 17)], fill=(122, 130, 145, 255))
    # Bright stone rim highlight
    d.line([(9, 9), (15, 7), (21, 9)], fill=(166, 176, 192, 255), width=1)
    # Deep underside facet
    d.polygon([(7, 23), (12, 20), (22, 19), (26, 22), (22, 25), (11, 26)], fill=(58, 62, 74, 255))

    if ore_main and ore_hi:
        if crystal:
            # Protruding faceted crystal spikes!
            d.polygon([(9, 17), (12, 5), (16, 16)], fill=ore_main, outline=(20, 22, 34, 255))
            d.line([(12, 6), (12, 15)], fill=ore_hi, width=1)
            d.polygon([(16, 19), (21, 7), (24, 18)], fill=ore_main, outline=(20, 22, 34, 255))
            d.line([(21, 8), (20, 17)], fill=ore_hi, width=1)
            d.polygon([(12, 22), (16, 13), (20, 22)], fill=ore_main, outline=(20, 22, 34, 255))
            d.point((12, 7), fill=(255, 255, 255, 255))
            d.point((21, 9), fill=(255, 255, 255, 255))
        else:
            # Rich embedded ore veins with metallic specular glints
            for (ox, oy, w, h) in [(9, 11, 5, 4), (17, 13, 6, 5), (12, 19, 5, 4)]:
                d.rectangle([ox, oy, ox + w, oy + h], fill=ore_main, outline=(24, 22, 28, 255))
                d.rectangle([ox + 1, oy + 1, ox + 2, oy + 1], fill=ore_hi)

    img.save(os.path.join(OUT, filename))


def make_ladders():
    # Ladder Up (wooden ladder leading up into sunlit opening)
    up = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(up)
    d.ellipse([5, 3, 27, 29], fill=(254, 240, 138, 45))
    d.rectangle([8, 2, 11, 29], fill=(120, 66, 28, 255), outline=(44, 22, 8, 255))
    d.rectangle([20, 2, 23, 29], fill=(120, 66, 28, 255), outline=(44, 22, 8, 255))
    for ry in (6, 12, 18, 24):
        d.rectangle([9, ry, 22, ry + 2], fill=(196, 128, 54, 255), outline=(56, 28, 10, 255))
        d.line([(10, ry), (21, ry)], fill=(238, 182, 96, 255))
    up.save(os.path.join(OUT, "mine_ladder_up.png"))

    # Ladder Down (stone-rimmed dark pit + descending rungs)
    dn = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(dn)
    d.rounded_rectangle([3, 3, 28, 28], radius=5, fill=(78, 84, 96, 255), outline=(22, 24, 32, 255), width=2)
    d.rounded_rectangle([6, 6, 25, 25], radius=3, fill=(8, 7, 14, 255))
    d.rectangle([10, 7, 12, 25], fill=(146, 86, 38, 255))
    d.rectangle([19, 7, 21, 25], fill=(146, 86, 38, 255))
    for ry in (10, 15, 20):
        d.rectangle([11, ry, 20, ry + 2], fill=(217, 148, 62, 255))
    dn.save(os.path.join(OUT, "mine_ladder_down.png"))


def make_props():
    # Cave Chest
    c = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    d.ellipse([4, 22, 28, 29], fill=(0, 0, 0, 110))
    d.rounded_rectangle([5, 8, 27, 25], radius=3, fill=(138, 72, 26, 255), outline=(38, 20, 10, 255), width=2)
    d.rectangle([6, 14, 26, 16], fill=(234, 179, 8, 255))
    d.rectangle([13, 13, 19, 19], fill=(250, 204, 21, 255), outline=(66, 36, 8, 255))
    d.line([(7, 10), (25, 10)], fill=(184, 112, 52, 255))
    c.save(os.path.join(OUT, "mine_chest.png"))

    # Wooden Crate
    cr = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(cr)
    d.ellipse([4, 23, 28, 29], fill=(0, 0, 0, 100))
    d.rounded_rectangle([5, 6, 26, 26], radius=2, fill=(154, 92, 42, 255), outline=(48, 26, 12, 255), width=2)
    d.rectangle([8, 9, 23, 23], fill=(128, 74, 32, 255), outline=(64, 34, 14, 255))
    d.line([(8, 9), (23, 23)], fill=(176, 112, 56, 255), width=2)
    d.line([(23, 9), (8, 23)], fill=(176, 112, 56, 255), width=2)
    cr.save(os.path.join(OUT, "mine_crate.png"))

    # Glowing Cave Mushroom Cluster
    m = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(m)
    d.ellipse([5, 22, 27, 29], fill=(0, 0, 0, 95))
    # Big mushroom
    d.rounded_rectangle([13, 15, 19, 26], radius=2, fill=(214, 248, 244, 255), outline=(18, 72, 86, 255))
    d.chord([6, 7, 26, 21], start=180, end=360, fill=(20, 184, 166, 255), outline=(12, 58, 72, 255), width=2)
    d.ellipse([10, 10, 13, 13], fill=(165, 243, 252, 255))
    d.ellipse([18, 11, 21, 14], fill=(165, 243, 252, 255))
    # Small side mushroom
    d.rounded_rectangle([21, 20, 25, 26], radius=1, fill=(214, 248, 244, 255), outline=(18, 72, 86, 255))
    d.chord([18, 16, 28, 23], start=180, end=360, fill=(45, 212, 191, 255), outline=(12, 58, 72, 255))
    m.save(os.path.join(OUT, "mine_mushroom.png"))

    # Geode Node
    g = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(g)
    d.ellipse([4, 22, 28, 29], fill=(0, 0, 0, 110))
    d.polygon([(6, 20), (10, 8), (22, 8), (26, 18), (22, 26), (10, 26)], fill=(86, 82, 98, 255), outline=(26, 24, 34, 255))
    d.polygon([(11, 18), (14, 11), (20, 12), (22, 19), (18, 23), (13, 23)], fill=(42, 20, 72, 255))
    d.polygon([(13, 20), (15, 13), (17, 20)], fill=(192, 132, 252, 255))
    d.polygon([(16, 21), (19, 14), (21, 21)], fill=(56, 189, 248, 255))
    d.point((15, 14), fill=(255, 255, 255, 255))
    g.save(os.path.join(OUT, "mine_geode.png"))

    # Water & Lava Pools
    for fname, base, hi, rim in [
        ("mine_pool_water.png", (14, 116, 144), (103, 232, 249), (8, 56, 76)),
        ("mine_pool_lava.png", (234, 88, 12), (254, 240, 138), (124, 45, 18)),
    ]:
        p = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(p)
        d.rounded_rectangle([1, 1, 30, 30], radius=8, fill=base + (245,), outline=rim + (255,), width=2)
        d.ellipse([6, 7, 19, 14], fill=hi + (155,))
        d.ellipse([16, 18, 25, 23], fill=hi + (130,))
        p.save(os.path.join(OUT, fname))

    # Cave Torch
    t = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    d.ellipse([10, 23, 22, 29], fill=(0, 0, 0, 95))
    d.rectangle([14, 13, 18, 27], fill=(120, 68, 28, 255), outline=(44, 22, 8, 255))
    d.ellipse([10, 5, 22, 16], fill=(249, 115, 22, 235))
    d.ellipse([12, 7, 20, 14], fill=(253, 224, 71, 255))
    d.ellipse([14, 9, 18, 12], fill=(255, 255, 255, 255))
    t.save(os.path.join(OUT, "mine_torch.png"))

    # Crack Overlays (Stage 1 & Stage 2)
    for lvl in (1, 2):
        ck = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(ck)
        d.line([(14, 6), (17, 14), (12, 22)], fill=(12, 10, 16, 230), width=2)
        if lvl == 2:
            d.line([(17, 14), (25, 19)], fill=(12, 10, 16, 235), width=2)
            d.line([(16, 11), (7, 16)], fill=(12, 10, 16, 235), width=2)
            d.line([(12, 22), (20, 26)], fill=(12, 10, 16, 235), width=2)
        ck.save(os.path.join(OUT, f"mine_crack_{lvl}.png"))


if __name__ == "__main__":
    make_floor("mossy", (58, 56, 68), (38, 36, 46), (78, 78, 92), (82, 148, 78), 101)
    make_floor("fungal", (38, 58, 70), (24, 38, 48), (58, 86, 100), (45, 212, 191), 202)
    make_floor("frozen", (44, 66, 98), (28, 44, 68), (74, 106, 148), (186, 230, 253), 303)
    make_floor("magma", (56, 38, 42), (34, 22, 24), (82, 54, 58), (251, 146, 60), 404)
    make_floor("aether", (44, 34, 72), (26, 20, 46), (68, 54, 106), (192, 132, 252), 505)

    make_wall("mossy", (78, 86, 82), (108, 120, 112), (28, 30, 38), (48, 52, 62), (76, 148, 72), 111)
    make_wall("fungal", (52, 86, 98), (78, 122, 136), (20, 32, 42), (36, 58, 70), (45, 212, 191), 222)
    make_wall("frozen", (74, 110, 152), (118, 164, 208), (22, 34, 56), (44, 68, 102), (165, 243, 252), 333)
    make_wall("magma", (86, 48, 44), (118, 68, 58), (26, 14, 16), (54, 28, 26), (249, 115, 22), 444)
    make_wall("aether", (78, 58, 122), (116, 88, 168), (20, 14, 36), (46, 34, 76), (192, 132, 252), 555)

    make_bedrock()
    make_ore_rock("mine_rock.png")
    make_ore_rock("mine_ore_coal.png", (28, 30, 38, 255), (78, 86, 102, 255))
    make_ore_rock("mine_ore_iron.png", (196, 116, 48, 255), (252, 204, 148, 255))
    make_ore_rock("mine_ore_gold.png", (245, 192, 24, 255), (255, 248, 178, 255))
    make_ore_rock("mine_ore_diamond.png", (56, 189, 248, 255), (224, 248, 255, 255), crystal=True)
    make_ore_rock("mine_ore_aether.png", (192, 132, 252, 255), (245, 208, 254, 255), crystal=True)
    make_ladders()
    make_props()
    print("Generated 25 crisp pixel-art mine textures in src/assets/stardew/mine/!")
