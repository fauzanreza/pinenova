#!/usr/bin/env python3
"""Generate a crisp 64x64 pixel-art Mine Cave Entrance sprite for Pinenova."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew", "mine_entrance.png")
os.makedirs(os.path.dirname(OUT), exist_ok=True)


def make_mine_entrance():
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Rocky cliff mound backdrop (rounded boulder silhouette)
    d.polygon(
        [(4, 58), (6, 26), (16, 12), (32, 7), (48, 12), (58, 26), (60, 58)],
        fill=(78, 82, 92, 255),
        outline=(28, 30, 38, 255),
    )
    # Stone facets / highlights
    d.polygon([(8, 54), (10, 28), (19, 16), (32, 11), (45, 16), (54, 28), (56, 54)], fill=(104, 110, 122, 255))
    d.polygon([(12, 24), (20, 14), (32, 10), (44, 14), (50, 22), (32, 18)], fill=(134, 142, 156, 255))
    # Moss patches on top of the cave ridge
    d.ellipse([14, 10, 30, 18], fill=(74, 148, 68, 255))
    d.ellipse([34, 11, 48, 19], fill=(64, 134, 60, 255))
    d.ellipse([22, 8, 38, 15], fill=(92, 172, 78, 255))

    # Deep dark cavern tunnel opening
    d.rounded_rectangle([17, 25, 47, 58], radius=10, fill=(14, 12, 20, 255))
    d.rounded_rectangle([20, 28, 44, 58], radius=8, fill=(8, 7, 14, 255))

    # Wooden mine timber support frame (Stardew / Minecraft mineshaft beams!)
    # Top lintel beam
    d.rectangle([13, 21, 51, 28], fill=(120, 68, 32, 255), outline=(46, 24, 10, 255), width=2)
    d.line([(15, 23), (49, 23)], fill=(166, 102, 52, 255), width=1)
    # Left & right vertical pillars
    d.rectangle([15, 27, 22, 58], fill=(108, 60, 28, 255), outline=(46, 24, 10, 255), width=2)
    d.rectangle([42, 27, 49, 58], fill=(108, 60, 28, 255), outline=(46, 24, 10, 255), width=2)
    # Diagonal corner braces
    d.line([(22, 33), (27, 28)], fill=(86, 46, 20, 255), width=3)
    d.line([(42, 33), (37, 28)], fill=(86, 46, 20, 255), width=3)

    # Mini steel minecart tracks leading into the dark tunnel!
    d.line([(26, 44), (24, 60)], fill=(148, 163, 184, 255), width=2)
    d.line([(38, 44), (40, 60)], fill=(148, 163, 184, 255), width=2)
    for ry in (47, 51, 55, 59):
        d.line([(23, ry), (41, ry)], fill=(116, 68, 34, 255), width=2)

    # Warm glowing entrance torch mounted on the right timber post
    d.rectangle([48, 36, 51, 45], fill=(92, 52, 22, 255))
    d.ellipse([46, 30, 54, 38], fill=(249, 115, 22, 210))
    d.ellipse([48, 32, 52, 36], fill=(254, 240, 138, 255))

    # Small pickaxe emblem plaque on top lintel
    d.rectangle([28, 22, 36, 27], fill=(234, 179, 8, 255), outline=(66, 32, 6, 255))

    img.save(OUT)
    print(f"Saved {OUT}")


if __name__ == "__main__":
    make_mine_entrance()
