#!/usr/bin/env python3
"""Generates cozy Stardew/Minecraft-style village props: Village Well (48x48) & Street Lamp (32x48)."""

import os
from PIL import Image

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "assets", "stardew")


def px(img, x, y, col):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)


def rect(img, x, y, w, h, col):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            px(img, xx, yy, col)


def ellipse(img, cx, cy, rx, ry, col):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                px(img, x, y, col)


def generate_well():
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    O = (42, 26, 18, 255)
    # Shadow
    ellipse(img, 24, 43, 17, 4, (24, 34, 22, 110))
    # Stone well base
    rect(img, 10, 26, 28, 16, O)
    rect(img, 11, 27, 26, 14, (132, 134, 142, 255))
    # Stone brick highlights
    for row in range(2):
        y = 28 + row * 6
        for x in range(12, 34, 6):
            rect(img, x, y, 5, 4, (166, 168, 176, 255))
            rect(img, x, y + 3, 5, 1, (94, 96, 106, 255))
    # Water inside well
    ellipse(img, 24, 27, 11, 3, (52, 138, 198, 255))
    ellipse(img, 23, 27, 7, 1.5, (134, 208, 242, 255))
    # Wooden support posts
    rect(img, 12, 12, 4, 16, O)
    rect(img, 13, 13, 2, 14, (148, 96, 52, 255))
    rect(img, 32, 12, 4, 16, O)
    rect(img, 33, 13, 2, 14, (148, 96, 52, 255))
    # Crossbeam & rope
    rect(img, 14, 16, 20, 2, (116, 72, 38, 255))
    rect(img, 23, 18, 2, 7, (212, 186, 132, 255))
    # Pitched red shingle roof
    for dy in range(11):
        half_w = 5 + dy * 2
        y = 4 + dy
        for x in range(24 - half_w, 24 + half_w + 1):
            if x == 24 - half_w or x == 24 + half_w or dy == 0 or dy == 10:
                px(img, x, y, O)
            elif dy % 3 == 0:
                px(img, x, y, (142, 52, 44, 255))
            elif x < 24:
                px(img, x, y, (192, 82, 68, 255))
            else:
                px(img, x, y, (168, 66, 54, 255))
    img.save(os.path.join(OUT_DIR, "prop_well.png"))


def generate_lamp():
    img = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    O = (36, 24, 18, 255)
    # Shadow
    ellipse(img, 16, 44, 7, 2.5, (24, 34, 22, 100))
    # Warm glow halo around lantern
    ellipse(img, 16, 14, 11, 10, (255, 224, 118, 45))
    ellipse(img, 16, 14, 7, 6, (255, 234, 142, 70))
    # Iron/wood post
    rect(img, 13, 40, 6, 4, O)
    rect(img, 14, 41, 4, 2, (88, 92, 102, 255))
    rect(img, 14, 18, 4, 23, O)
    rect(img, 15, 19, 2, 21, (112, 74, 44, 255))
    # Lantern housing
    rect(img, 11, 9, 10, 10, O)
    rect(img, 12, 10, 8, 8, (255, 226, 112, 255))
    rect(img, 14, 11, 4, 5, (255, 252, 214, 255))
    # Roof cap
    rect(img, 9, 7, 14, 3, O)
    rect(img, 10, 8, 12, 1, (96, 100, 112, 255))
    rect(img, 13, 5, 6, 2, O)
    img.save(os.path.join(OUT_DIR, "prop_lamp.png"))


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    generate_well()
    generate_lamp()
    print("Generated prop_well.png & prop_lamp.png in:", OUT_DIR)
