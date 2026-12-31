#!/usr/bin/env python3
"""Generate crisp 32x32 pixel-art icons for the expanded Pinenova Mining Ecosystem."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew", "items")
os.makedirs(OUT, exist_ok=True)


def make_bomb():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Dark cast-iron bomb body
    d.ellipse([6, 10, 25, 29], fill=(35, 38, 48, 255), outline=(12, 14, 20, 255), width=2)
    # Specular sheen
    d.ellipse([10, 14, 15, 19], fill=(95, 106, 126, 255))
    d.rectangle([11, 15, 13, 16], fill=(180, 195, 215, 255))
    # Cap neck
    d.rectangle([13, 7, 18, 11], fill=(72, 78, 92, 255), outline=(15, 17, 22, 255))
    # Curved fuse cord
    d.line([(16, 7), (19, 4), (23, 5)], fill=(196, 154, 108, 255), width=2)
    # Glowing orange/yellow spark at tip
    d.ellipse([22, 2, 28, 8], fill=(255, 115, 24, 255))
    d.ellipse([23, 3, 27, 7], fill=(255, 232, 92, 255))
    d.point((25, 5), fill=(255, 255, 255, 255))
    img.save(os.path.join(OUT, "bomb.png"))


def make_cave_mushroom():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Bioluminescent soft aura
    d.ellipse([4, 4, 28, 24], fill=(45, 212, 191, 45))
    # Cream/cyan stem
    d.rounded_rectangle([12, 16, 20, 28], radius=3, fill=(214, 245, 240, 255), outline=(22, 78, 99, 255), width=2)
    # Glowing teal-blue cap
    d.chord([4, 6, 28, 24], start=180, end=360, fill=(20, 184, 166, 255), outline=(15, 62, 78, 255), width=2)
    d.rectangle([5, 14, 27, 18], fill=(20, 184, 166, 255))
    d.line([(5, 18), (27, 18)], fill=(15, 62, 78, 255), width=2)
    # Glowing spots
    for (sx, sy, r) in [(10, 10, 2), (17, 9, 2), (22, 12, 2), (14, 14, 1)]:
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(165, 243, 252, 255))
    img.save(os.path.join(OUT, "cave_mushroom.png"))


def make_geode():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Outer rocky shell
    d.polygon([(7, 14), (12, 6), (22, 7), (27, 15), (24, 25), (12, 27), (5, 21)],
              fill=(94, 86, 98, 255), outline=(28, 24, 34, 255))
    # Inner dark cavity
    d.polygon([(11, 15), (15, 10), (21, 11), (23, 17), (19, 22), (13, 22)],
              fill=(42, 24, 66, 255))
    # Sparkling amethyst & sapphire crystal shards inside
    d.polygon([(13, 17), (15, 11), (17, 17)], fill=(192, 132, 252, 255))
    d.polygon([(16, 19), (19, 12), (22, 18)], fill=(56, 189, 248, 255))
    d.polygon([(14, 21), (17, 15), (20, 21)], fill=(244, 114, 182, 255))
    # Sparkle
    d.point((15, 12), fill=(255, 255, 255, 255))
    d.point((19, 13), fill=(255, 255, 255, 255))
    img.save(os.path.join(OUT, "geode.png"))


def make_pickaxe(filename, head_main, head_hi, head_dark):
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Diagonal wooden handle
    d.line([(6, 26), (21, 11)], fill=(92, 54, 24, 255), width=4)
    d.line([(7, 25), (20, 12)], fill=(154, 96, 48, 255), width=2)
    # Curved pickaxe head
    pts = [(9, 6), (16, 4), (24, 8), (28, 16), (26, 23), (22, 21), (23, 15), (19, 11), (13, 9), (8, 10)]
    d.polygon(pts, fill=head_main, outline=head_dark)
    # Highlight edge
    d.line([(12, 6), (18, 6), (24, 11), (26, 18)], fill=head_hi, width=2)
    # Socket binding
    d.rectangle([18, 9, 22, 13], fill=head_dark)
    img.save(os.path.join(OUT, filename))


if __name__ == "__main__":
    make_bomb()
    make_cave_mushroom()
    make_geode()
    make_pickaxe("gold_pickaxe.png", (245, 190, 32, 255), (255, 246, 160, 255), (120, 72, 10, 255))
    make_pickaxe("diamond_pickaxe.png", (56, 204, 248, 255), (204, 248, 255, 255), (18, 78, 118, 255))
    print("Generated 5 mining icons successfully!")
