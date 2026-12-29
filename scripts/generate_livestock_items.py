#!/usr/bin/env python3
"""Generate crisp 16x16 pixel-art item icons for Pinenova hunting, livestock & cooking."""
import os
from PIL import Image, ImageDraw

OUT_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew/items"
os.makedirs(OUT_DIR, exist_ok=True)


def new_icon():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def save(img, name):
    img.save(os.path.join(OUT_DIR, f"{name}.png"))


def make_raw_beef():
    img, d = new_icon()
    d.rounded_rectangle([2, 4, 13, 12], radius=3, fill="#8f2424", outline="#3b1010")
    d.rounded_rectangle([3, 5, 12, 11], radius=2, fill="#d94141")
    d.line([(5, 6), (8, 8), (11, 7)], fill="#ffd8d8", width=1)
    d.rectangle([5, 9, 7, 10], fill="#f7e8d8")
    save(img, "raw_beef")


def make_steak():
    img, d = new_icon()
    d.rounded_rectangle([2, 4, 13, 12], radius=3, fill="#522614", outline="#261007")
    d.rounded_rectangle([3, 5, 12, 11], radius=2, fill="#8c4220")
    d.line([(4, 6), (7, 10)], fill="#3d1a0b", width=1)
    d.line([(7, 5), (10, 10)], fill="#3d1a0b", width=1)
    d.line([(10, 6), (12, 9)], fill="#3d1a0b", width=1)
    d.point([(5, 6), (9, 7)], fill="#e09a56")
    save(img, "steak")


def make_raw_chicken():
    img, d = new_icon()
    d.ellipse([3, 4, 11, 11], fill="#f2b8a2", outline="#6e3a2b")
    d.ellipse([4, 5, 9, 9], fill="#ffd3c2")
    d.line([(10, 9), (13, 12)], fill="#f5f0e6", width=2)
    d.point([(13, 11), (12, 13)], fill="#ffffff")
    save(img, "raw_chicken")


def make_roast_chicken():
    img, d = new_icon()
    d.ellipse([3, 4, 11, 11], fill="#b85a1c", outline="#4a2008")
    d.ellipse([4, 5, 9, 9], fill="#e08434")
    d.point([(6, 6), (7, 6)], fill="#ffd98a")
    d.line([(10, 9), (13, 12)], fill="#f5f0e6", width=2)
    d.point([(13, 11), (12, 13)], fill="#ffffff")
    save(img, "roast_chicken")


def make_raw_mutton():
    img, d = new_icon()
    d.ellipse([3, 3, 12, 10], fill="#b53344", outline="#4a111a")
    d.ellipse([4, 4, 10, 8], fill="#e8586b")
    d.rectangle([6, 9, 8, 13], fill="#f5efe6", outline="#6e5a49")
    d.point([(6, 5), (8, 6)], fill="#ffd4dc")
    save(img, "raw_mutton")


def make_lamb_stew():
    img, d = new_icon()
    d.pieslice([2, 5, 13, 14], 0, 180, fill="#734424", outline="#2e180a")
    d.ellipse([2, 6, 13, 10], fill="#c76828", outline="#3d1e0b")
    d.rectangle([5, 7, 7, 8], fill="#6e2e14")
    d.rectangle([9, 7, 10, 8], fill="#62a844")
    d.point([(5, 4), (8, 3), (10, 4)], fill="#e8e8e8")
    save(img, "lamb_stew")


def make_leather():
    img, d = new_icon()
    d.polygon([(3, 3), (7, 2), (12, 3), (13, 7), (12, 13), (8, 12), (4, 13), (2, 8)], fill="#9c5a2b", outline="#3b1e0a")
    d.polygon([(5, 4), (10, 4), (11, 11), (5, 11)], fill="#ba723c")
    d.point([(6, 6), (9, 9)], fill="#7a421b")
    save(img, "leather")


def make_wool():
    img, d = new_icon()
    d.ellipse([3, 4, 12, 12], fill="#ece9e0", outline="#6e6a60")
    d.ellipse([2, 6, 8, 11], fill="#f7f5f0")
    d.ellipse([7, 4, 13, 10], fill="#ffffff")
    d.ellipse([5, 7, 11, 12], fill="#e0ddd3")
    save(img, "wool")


def make_feather():
    img, d = new_icon()
    d.line([(3, 13), (12, 3)], fill="#e6dcc8", width=1)
    d.polygon([(5, 10), (11, 2), (13, 4), (8, 11)], fill="#ffffff", outline="#7a7a85")
    d.line([(6, 9), (11, 4)], fill="#d9e4ec", width=1)
    save(img, "feather")


def make_egg():
    img, d = new_icon()
    d.ellipse([4, 2, 11, 13], fill="#f5ead4", outline="#6e5a44")
    d.ellipse([5, 3, 10, 11], fill="#fff9eb")
    d.point([(6, 5), (6, 6)], fill="#ffffff")
    save(img, "egg")


def make_milk():
    img, d = new_icon()
    d.rectangle([5, 2, 10, 5], fill="#b5c9d6", outline="#324452")
    d.rounded_rectangle([4, 5, 11, 14], radius=2, fill="#e6f2fa", outline="#324452")
    d.rectangle([5, 7, 10, 13], fill="#ffffff")
    d.rectangle([5, 4, 10, 4], fill="#5c9ad6")
    save(img, "milk")


def make_omelette():
    img, d = new_icon()
    d.ellipse([2, 4, 13, 12], fill="#f0b62b", outline="#6e440a")
    d.ellipse([3, 5, 12, 10], fill="#ffd859")
    d.point([(6, 7), (9, 8), (8, 6)], fill="#4a9e3b")
    save(img, "omelette")


def make_cheese():
    img, d = new_icon()
    d.polygon([(2, 11), (13, 11), (13, 6), (7, 3), (2, 7)], fill="#f2b824", outline="#6e4808")
    d.polygon([(2, 7), (7, 3), (13, 6), (8, 7)], fill="#ffe066")
    d.ellipse([5, 8, 7, 10], fill="#c78814")
    d.point([(10, 8), (11, 9)], fill="#c78814")
    save(img, "cheese")


def make_leather_bag():
    img, d = new_icon()
    d.arc([5, 2, 10, 7], 180, 360, fill="#4d260b", width=2)
    d.rounded_rectangle([3, 5, 12, 14], radius=2, fill="#8c4a1c", outline="#331706")
    d.rectangle([4, 6, 11, 9], fill="#b0622a")
    d.rectangle([7, 8, 8, 10], fill="#ffd447")
    save(img, "leather_bag")


if __name__ == "__main__":
    for fn in [
        make_raw_beef, make_steak, make_raw_chicken, make_roast_chicken,
        make_raw_mutton, make_lamb_stew, make_leather, make_wool,
        make_feather, make_egg, make_milk, make_omelette, make_cheese,
        make_leather_bag,
    ]:
        fn()
    print("Generated 14 hunting/livestock/cooking item icons in", OUT_DIR)
