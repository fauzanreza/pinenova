#!/usr/bin/env python3
"""
Generates crisp Stardew-style pixel art for:
- clinic_building.png (128x128): Village/City Medical Clinic with Red Cross & warm awning
- interior_crib.png (48x48): Cozy wooden baby crib with pastel blanket & mobile
- baby_sprite.png (32x32): Adorable swaddled baby sprite (for crib & player carrying)
"""
import os
from PIL import Image, ImageDraw

OUT_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
os.makedirs(OUT_DIR, exist_ok=True)
OUTLINE = (36, 30, 34, 255)


def make_clinic():
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Drop shadow
    d.ellipse([10, 112, 118, 126], fill=(20, 26, 28, 80))
    # Clean white-mint clinic walls
    d.rectangle([14, 42, 114, 120], fill=(244, 250, 248, 255), outline=OUTLINE, width=2)
    # Mint stone plinth
    d.rectangle([14, 108, 114, 120], fill=(167, 212, 200, 255), outline=OUTLINE, width=2)
    # Teal-mint pitched clinic roof
    d.polygon([(8, 48), (22, 18), (106, 18), (120, 48)], fill=(45, 138, 124, 255), outline=OUTLINE)
    d.polygon([(14, 45), (25, 22), (103, 22), (114, 45)], fill=(62, 168, 150, 255))
    # Red Cross medical emblem board on roof center
    d.rectangle([50, 10, 78, 36], fill=(255, 255, 255, 255), outline=OUTLINE, width=2)
    d.rectangle([61, 14, 67, 32], fill=(220, 38, 38, 255))
    d.rectangle([55, 20, 73, 26], fill=(220, 38, 38, 255))
    # Clinic bright windows
    for wx in (22, 82):
        d.rectangle([wx, 58, wx + 24, 84], fill=(56, 86, 92, 255), outline=OUTLINE, width=2)
        d.rectangle([wx + 2, 60, wx + 22, 82], fill=(186, 238, 245, 255))
        d.line([(wx + 12, 60), (wx + 12, 82)], fill=(56, 86, 92, 255))
        d.line([(wx + 2, 71), (wx + 22, 71)], fill=(56, 86, 92, 255))
    # Glass double entrance doors + warm mint awning
    d.rectangle([48, 66, 80, 74], fill=(220, 38, 38, 255), outline=OUTLINE)
    d.rectangle([50, 74, 78, 120], fill=(56, 86, 92, 255), outline=OUTLINE, width=2)
    d.rectangle([53, 78, 63, 114], fill=(207, 250, 254, 255), outline=OUTLINE)
    d.rectangle([65, 78, 75, 114], fill=(207, 250, 254, 255), outline=OUTLINE)
    # Potted medicinal herbs outside
    for px in (28, 94):
        d.rectangle([px, 110, px + 8, 120], fill=(180, 102, 62, 255), outline=OUTLINE)
        d.ellipse([px - 2, 102, px + 10, 112], fill=(52, 184, 96, 255), outline=OUTLINE)
    img.save(os.path.join(OUT_DIR, "clinic_building.png"))


def make_crib():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Shadow
    d.ellipse([4, 38, 44, 46], fill=(20, 14, 10, 80))
    # Wooden back rails & posts
    d.rectangle([6, 12, 42, 36], fill=(188, 134, 82, 255), outline=OUTLINE, width=2)
    # Soft cream mattress + pastel sky-pink blanket inside
    d.rectangle([9, 18, 39, 32], fill=(255, 250, 240, 255), outline=(140, 96, 56, 255))
    d.rectangle([10, 23, 38, 32], fill=(251, 207, 232, 255))
    # Front wooden crib slats
    d.rectangle([6, 26, 42, 30], fill=(204, 148, 92, 255), outline=OUTLINE)
    for sx in (10, 16, 22, 28, 34, 38):
        d.rectangle([sx, 26, sx + 2, 38], fill=(168, 114, 66, 255), outline=OUTLINE)
    # Bottom frame & legs
    d.rectangle([6, 36, 42, 40], fill=(154, 102, 58, 255), outline=OUTLINE)
    d.rectangle([7, 39, 11, 43], fill=(122, 78, 42, 255), outline=OUTLINE)
    d.rectangle([37, 39, 41, 43], fill=(122, 78, 42, 255), outline=OUTLINE)
    # Cute hanging star mobile!
    d.line([(24, 12), (24, 4)], fill=(120, 80, 44, 255), width=2)
    d.line([(16, 6), (32, 6)], fill=(120, 80, 44, 255), width=2)
    d.ellipse([14, 7, 19, 12], fill=(254, 240, 138, 255), outline=OUTLINE)
    d.ellipse([29, 7, 34, 12], fill=(147, 197, 253, 255), outline=OUTLINE)
    img.save(os.path.join(OUT_DIR, "interior_crib.png"))


def make_baby():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Cozy swaddle wrap (pastel butter-cream & soft pink ribbon)
    d.ellipse([7, 13, 25, 29], fill=(254, 243, 199, 255), outline=OUTLINE, width=2)
    d.line([(9, 21), (23, 21)], fill=(244, 114, 182, 255), width=2)
    # Cute round baby head
    d.ellipse([9, 4, 23, 18], fill=(255, 222, 194, 255), outline=OUTLINE, width=2)
    # Little tuft of hair
    d.arc([13, 3, 19, 9], 180, 360, fill=(92, 58, 34, 255), width=2)
    # Cute eyes & rosy cheeks
    d.rectangle([12, 10, 14, 12], fill=OUTLINE)
    d.rectangle([18, 10, 20, 12], fill=OUTLINE)
    d.rectangle([10, 12, 12, 14], fill=(251, 146, 166, 255))
    d.rectangle([20, 12, 22, 14], fill=(251, 146, 166, 255))
    # Tiny happy smile
    d.line([(15, 14), (17, 14)], fill=(180, 88, 96, 255))
    img.save(os.path.join(OUT_DIR, "baby_sprite.png"))


if __name__ == "__main__":
    make_clinic()
    make_crib()
    make_baby()
    print("Generated clinic_building.png, interior_crib.png, and baby_sprite.png cleanly!")
