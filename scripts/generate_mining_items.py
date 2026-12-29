#!/usr/bin/env python3
"""Generate crisp 16x16 pixel-art item icons for Pinenova v0.8.0 Mining & Gems."""
import os
from PIL import Image, ImageDraw

OUT_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew/items"
os.makedirs(OUT_DIR, exist_ok=True)


def new_icon():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def save(img, name):
    img.save(os.path.join(OUT_DIR, f"{name}.png"))


def make_coal():
    img, d = new_icon()
    d.polygon([(4, 4), (10, 3), (13, 7), (11, 13), (5, 13), (2, 9)], fill="#2b2d36", outline="#111217")
    d.polygon([(5, 5), (9, 5), (10, 8), (6, 9)], fill="#454957")
    d.point([(6, 6), (8, 6)], fill="#71778a")
    save(img, "coal")


def make_gold_ore():
    img, d = new_icon()
    d.polygon([(3, 5), (8, 2), (13, 6), (12, 13), (4, 13), (2, 9)], fill="#696d78", outline="#282a30")
    d.rectangle([5, 5, 7, 7], fill="#facc15")
    d.rectangle([9, 8, 11, 10], fill="#eab308")
    d.point([(5, 5), (9, 8), (6, 10)], fill="#fef08a")
    save(img, "gold_ore")


def make_diamond():
    img, d = new_icon()
    d.polygon([(8, 2), (13, 6), (8, 14), (3, 6)], fill="#38bdf8", outline="#0c4a6e")
    d.polygon([(8, 3), (11, 6), (8, 12), (5, 6)], fill="#7dd3fc")
    d.polygon([(8, 3), (10, 6), (8, 7), (6, 6)], fill="#e0f2fe")
    d.point([(7, 5), (8, 4)], fill="#ffffff")
    save(img, "diamond")


def make_aether_crystal():
    img, d = new_icon()
    d.polygon([(8, 1), (12, 6), (10, 14), (6, 14), (4, 6)], fill="#a855f7", outline="#3b0764")
    d.polygon([(8, 3), (10, 6), (9, 12), (7, 12), (6, 6)], fill="#d8b4fe")
    d.point([(8, 4), (7, 6), (8, 8)], fill="#ffffff")
    save(img, "aether_crystal")


def make_iron_pickaxe():
    img, d = new_icon()
    d.line([(3, 13), (11, 5)], fill="#784824", width=2)
    d.arc([4, 2, 14, 11], 210, 45, fill="#cbd5e1", width=3)
    d.line([(6, 3), (12, 5), (13, 9)], fill="#f8fafc", width=1)
    d.point([(11, 4), (12, 6)], fill="#ffffff")
    save(img, "iron_pickaxe")


def make_iron_sword():
    img, d = new_icon()
    d.line([(13, 2), (5, 10)], fill="#cbd5e1", width=3)
    d.line([(13, 2), (6, 9)], fill="#f8fafc", width=1)
    d.line([(3, 9), (7, 13)], fill="#d97706", width=2)
    d.line([(4, 12), (2, 14)], fill="#784824", width=2)
    save(img, "iron_sword")


if __name__ == "__main__":
    for fn in [make_coal, make_gold_ore, make_diamond, make_aether_crystal, make_iron_pickaxe, make_iron_sword]:
        fn()
    print("Generated 6 mining & gem icons in", OUT_DIR)
