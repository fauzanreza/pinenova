"""Generate crisp 128x128 Stardew-style pixel art for:
1) house_cabin_straw.png — Humble Perantau Cabin with warm golden-straw thatched roof (distinct from Grandpa's red farmhouse!)
2) shop_koperasi.png     — Authentic Village Cooperative Shop (Koperasi Desa) with striped awning, wooden shop sign & produce crates!
"""
from PIL import Image, ImageDraw
import os

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew")

OUTLINE = (44, 26, 16, 255)
SHADOW = (22, 34, 18, 95)


def make_cabin_straw():
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Soft ground shadow
    d.ellipse([10, 106, 118, 124], fill=SHADOW)

    # Rustic weathered timber walls
    wall_main = (168, 120, 74, 255)
    wall_dark = (128, 86, 48, 255)
    wall_trim = (92, 58, 32, 255)
    d.rectangle([18, 62, 110, 114], fill=wall_main, outline=OUTLINE, width=2)
    for y in range(70, 114, 8):
        d.line([20, y, 108, y], fill=wall_dark, width=2)
    # Corner timber posts
    d.rectangle([18, 62, 26, 114], fill=wall_trim, outline=OUTLINE, width=2)
    d.rectangle([102, 62, 110, 114], fill=wall_trim, outline=OUTLINE, width=2)

    # Warm Golden-Straw Thatched Roof (clearly distinct from red farmhouse!)
    straw_base = (212, 168, 72, 255)
    straw_hi = (238, 202, 108, 255)
    straw_sh = (166, 122, 42, 255)
    roof_poly = [(8, 66), (64, 16), (120, 66)]
    d.polygon(roof_poly, fill=straw_base, outline=OUTLINE)
    # Thatch texture layers
    for row_y in range(28, 64, 7):
        span = int((row_y - 16) * 1.08)
        d.line([64 - span, row_y, 64 + span, row_y], fill=straw_sh, width=2)
        d.line([64 - span + 4, row_y - 2, 64 + span - 4, row_y - 2], fill=straw_hi, width=1)
    # Thick roof eaves overhang
    d.rectangle([10, 60, 118, 68], fill=straw_sh, outline=OUTLINE, width=2)
    d.line([12, 62, 116, 62], fill=straw_hi, width=2)

    # Little stone chimney
    d.rectangle([86, 20, 100, 42], fill=(132, 126, 122, 255), outline=OUTLINE, width=2)
    d.rectangle([84, 18, 102, 24], fill=(158, 152, 148, 255), outline=OUTLINE, width=2)

    # Cozy rustic wooden door (center)
    d.rectangle([52, 80, 76, 114], fill=(108, 66, 36, 255), outline=OUTLINE, width=2)
    d.line([64, 82, 64, 112], fill=(78, 46, 24, 255), width=2)
    d.ellipse([69, 96, 73, 100], fill=(242, 202, 92, 255))

    # Warm glowing cottage windows left & right
    for wx in (30, 82):
        d.rectangle([wx, 76, wx + 16, 94], fill=(252, 224, 134, 255), outline=OUTLINE, width=2)
        d.line([wx + 8, 76, wx + 8, 94], fill=wall_trim, width=2)
        d.line([wx, 85, wx + 16, 85], fill=wall_trim, width=2)
        # Cute windowsill
        d.rectangle([wx - 2, 94, wx + 18, 98], fill=wall_trim, outline=OUTLINE, width=1)

    path = os.path.join(OUT_DIR, "house_cabin_straw.png")
    img.save(path)
    print(f"Saved {path}")


def make_shop_koperasi():
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Ground shadow
    d.ellipse([6, 106, 122, 124], fill=SHADOW)

    # Clean cream-plaster & stone-base store walls
    wall_cream = (238, 226, 202, 255)
    stone_base = (138, 142, 150, 255)
    timber = (96, 60, 34, 255)
    d.rectangle([12, 54, 116, 114], fill=wall_cream, outline=OUTLINE, width=2)
    d.rectangle([12, 100, 116, 114], fill=stone_base, outline=OUTLINE, width=2)
    # Timber framing columns
    for px in (12, 110):
        d.rectangle([px, 54, px + 6, 114], fill=timber, outline=OUTLINE, width=2)

    # Distinct Teal-Blue Store Roof with wooden signboard header!
    roof_teal = (46, 116, 132, 255)
    roof_hi = (72, 152, 168, 255)
    roof_sh = (30, 82, 96, 255)
    d.rectangle([8, 20, 120, 56], fill=roof_teal, outline=OUTLINE, width=2)
    for ry in range(28, 54, 8):
        d.line([10, ry, 118, ry], fill=roof_sh, width=2)
        d.line([10, ry - 2, 118, ry - 2], fill=roof_hi, width=1)

    # Prominent Wooden Shop Signboard ("KOPERASI" gold emblem on brown plaque)
    d.rectangle([30, 34, 98, 54], fill=(92, 54, 28, 255), outline=(245, 206, 98, 255), width=2)
    # Crisp pixel gold coin + awning emblem on sign
    d.ellipse([36, 39, 46, 49], fill=(248, 208, 72, 255), outline=OUTLINE, width=1)
    # Pixel bars simulating "TOKO" text clearly
    for sx in range(52, 92, 8):
        d.rectangle([sx, 41, sx + 5, 47], fill=(255, 242, 204, 255))

    # Iconic Red & Cream Striped Storefront Awning!
    awning_y = 56
    for idx, ax in enumerate(range(12, 116, 13)):
        col = (204, 52, 52, 255) if idx % 2 == 0 else (252, 244, 224, 255)
        d.rectangle([ax, awning_y, min(116, ax + 13), awning_y + 16], fill=col, outline=OUTLINE, width=1)
        # Scalloped bottom fringe
        d.pieslice([ax, awning_y + 10, min(116, ax + 13), awning_y + 22], 0, 180, fill=col, outline=OUTLINE)

    # Wide Double Shop Entrance Doors (center)
    d.rectangle([50, 78, 78, 114], fill=(122, 74, 40, 255), outline=OUTLINE, width=2)
    d.line([64, 78, 64, 114], fill=OUTLINE, width=2)
    # Glass door panels
    d.rectangle([53, 82, 61, 96], fill=(168, 224, 248, 255), outline=OUTLINE, width=1)
    d.rectangle([67, 82, 75, 96], fill=(168, 224, 248, 255), outline=OUTLINE, width=1)

    # Large Shop Display Windows (left & right)
    for wx in (20, 84):
        d.rectangle([wx, 76, wx + 24, 96], fill=(255, 232, 152, 255), outline=timber, width=2)
        d.line([wx + 12, 76, wx + 12, 96], fill=timber, width=2)

    # Produce Crates outside shopfront (apples on left, golden wheat/bread on right!)
    # Left crate: fresh red apples
    d.rectangle([20, 100, 42, 115], fill=(142, 94, 48, 255), outline=OUTLINE, width=2)
    for ax, ay in [(24, 98), (30, 97), (36, 98), (27, 101), (33, 101)]:
        d.ellipse([ax, ay, ax + 5, ay + 5], fill=(224, 56, 52, 255), outline=OUTLINE, width=1)
    # Right crate: golden produce / loaves
    d.rectangle([86, 100, 108, 115], fill=(142, 94, 48, 255), outline=OUTLINE, width=2)
    for bx, by in [(90, 98), (96, 97), (102, 98), (93, 101), (99, 101)]:
        d.ellipse([bx, by, bx + 5, by + 5], fill=(242, 194, 74, 255), outline=OUTLINE, width=1)

    path = os.path.join(OUT_DIR, "shop_koperasi.png")
    img.save(path)
    print(f"Saved {path}")


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    make_cabin_straw()
    make_shop_koperasi()
