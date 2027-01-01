#!/usr/bin/env python3
"""Generate a crisp 32x32 pixel-art player-dug Mine Shaft (Lubang Tambang) sprite."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew", "mine_shaft.png")
os.makedirs(os.path.dirname(OUT), exist_ok=True)


def make_mine_shaft():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Dug dirt rim around the pit
    d.rounded_rectangle([1, 3, 30, 30], radius=5, fill=(108, 74, 44, 255), outline=(44, 28, 16, 255), width=1)
    # Wooden support frame around shaft opening
    d.rounded_rectangle([3, 5, 28, 28], radius=3, fill=(138, 82, 38, 255), outline=(56, 30, 12, 255), width=2)
    # Deep dark vertical shaft
    d.rectangle([6, 8, 25, 25], fill=(10, 9, 16, 255))
    # Subtle depth rim inside shaft
    d.rectangle([6, 8, 25, 11], fill=(28, 24, 38, 255))

    # Wooden ladder rails & rungs descending into darkness
    d.rectangle([10, 8, 12, 25], fill=(166, 102, 46, 255))
    d.rectangle([19, 8, 21, 25], fill=(166, 102, 46, 255))
    for ry in (11, 15, 19, 23):
        d.rectangle([11, ry, 20, ry + 1], fill=(217, 154, 68, 255))

    # Small glowing lantern / torch peg at top-right corner
    d.ellipse([24, 4, 29, 9], fill=(249, 115, 22, 230))
    d.ellipse([25, 5, 28, 8], fill=(254, 240, 138, 255))

    img.save(OUT)
    print(f"Saved {OUT}")


if __name__ == "__main__":
    make_mine_shaft()
