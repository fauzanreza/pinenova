#!/usr/bin/env python3
"""Generate crisp 128x32 (4-frame 32x32) pixel-art sprites for Forest Wolf & Forest Wisp."""
import os
from PIL import Image, ImageDraw

OUT = "/home/arzafr/coding/pinenova/src/assets/stardew"


def make_wolf():
    sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        bob = 1 if f in (1, 3) else 0
        leg_a = 1 if f == 1 else (-1 if f == 3 else 0)
        leg_b = -leg_a

        # Ground shadow
        d.ellipse([6, 26, 26, 30], fill=(0, 0, 0, 65))
        # Fluffy tail
        d.polygon([(4, 15 + bob), (9, 14 + bob), (10, 18 + bob), (5, 19 + bob)], fill="#525a66", outline="#22262e")
        d.point([(5, 16 + bob), (6, 15 + bob)], fill="#cbd5e1")
        # Back & front legs
        d.rectangle([10 + leg_a, 21 + bob, 12 + leg_a, 27], fill="#474e59", outline="#1e2229")
        d.rectangle([19 + leg_b, 21 + bob, 21 + leg_b, 27], fill="#5c6473", outline="#1e2229")
        d.rectangle([13 + leg_b, 22 + bob, 15 + leg_b, 27], fill="#393f47")
        d.rectangle([21 + leg_a, 22 + bob, 23 + leg_a, 27], fill="#393f47")
        # Body
        d.rounded_rectangle([9, 13 + bob, 23, 22 + bob], radius=3, fill="#646d7a", outline="#22262e")
        d.rectangle([11, 18 + bob, 21, 21 + bob], fill="#94a3b8")
        # Head & snout
        d.rounded_rectangle([19, 9 + bob, 28, 17 + bob], radius=2, fill="#6e7887", outline="#22262e")
        d.rectangle([25, 13 + bob, 30, 16 + bob], fill="#94a3b8", outline="#22262e")
        d.point([(29, 14 + bob)], fill="#111827")  # nose
        # Pointed ears
        d.polygon([(20, 9 + bob), (22, 5 + bob), (24, 9 + bob)], fill="#474e59", outline="#1e2229")
        d.polygon([(23, 9 + bob), (25, 6 + bob), (27, 9 + bob)], fill="#646d7a", outline="#1e2229")
        # Glowing amber eye
        d.rectangle([24, 11 + bob, 25, 12 + bob], fill="#facc15")
        sheet.paste(img, (f * 32, 0))
    sheet.save(os.path.join(OUT, "mob_wolf.png"))


def make_wisp():
    sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    offsets = [0, -2, -3, -1]
    for f in range(4):
        img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        by = offsets[f]
        # Soft outer cyan-teal glow
        d.ellipse([7, 7 + by, 25, 25 + by], fill=(56, 189, 248, 55))
        d.ellipse([10, 10 + by, 22, 22 + by], fill=(103, 232, 249, 135))
        # Trailing spirit tail
        d.polygon([(13, 19 + by), (19, 19 + by), (16 + (f % 2), 26 + by)], fill=(125, 211, 252, 165))
        # Bright core
        d.ellipse([12, 12 + by, 20, 20 + by], fill=(224, 242, 254, 240))
        d.ellipse([14, 14 + by, 18, 18 + by], fill=(255, 255, 255, 255))
        # Orbiting sparkle pixels
        d.point([(9 + f * 2, 11 + by), (22 - f, 19 + by)], fill=(186, 230, 253, 220))
        sheet.paste(img, (f * 32, 0))
    sheet.save(os.path.join(OUT, "mob_wisp.png"))


def make_owl():
    sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        bob = -1 if f in (1, 3) else 0
        wing_up = f in (1, 2)
        # Shadow
        d.ellipse([10, 26, 22, 29], fill=(0, 0, 0, 55))
        # Wings (flapping softly on frames 1 & 2)
        if wing_up:
            d.polygon([(6, 13 + bob), (11, 14 + bob), (11, 20 + bob), (5, 17 + bob)], fill="#6b4423", outline="#2e1a0b")
            d.polygon([(26, 13 + bob), (21, 14 + bob), (21, 20 + bob), (27, 17 + bob)], fill="#6b4423", outline="#2e1a0b")
        else:
            d.ellipse([8, 15 + bob, 13, 23 + bob], fill="#6b4423", outline="#2e1a0b")
            d.ellipse([19, 15 + bob, 24, 23 + bob], fill="#6b4423", outline="#2e1a0b")
        # Plump body & speckled belly
        d.ellipse([10, 12 + bob, 22, 25 + bob], fill="#8c5a32", outline="#2e1a0b")
        d.ellipse([12, 16 + bob, 20, 24 + bob], fill="#e6d3b3")
        d.point([(14, 18 + bob), (17, 19 + bob), (15, 21 + bob), (18, 22 + bob)], fill="#8c5a32")
        # Head + ear tufts
        d.ellipse([10, 7 + bob, 22, 16 + bob], fill="#9c663b", outline="#2e1a0b")
        d.polygon([(11, 8 + bob), (10, 5 + bob), (14, 8 + bob)], fill="#6b4423", outline="#2e1a0b")
        d.polygon([(21, 8 + bob), (22, 5 + bob), (18, 8 + bob)], fill="#6b4423", outline="#2e1a0b")
        # Big glowing amber nocturnal eyes + beak
        d.rectangle([12, 10 + bob, 14, 12 + bob], fill="#fef08a", outline="#1f140a")
        d.rectangle([18, 10 + bob, 20, 12 + bob], fill="#fef08a", outline="#1f140a")
        d.point([(13, 11 + bob), (19, 11 + bob)], fill="#111827")
        d.polygon([(15, 12 + bob), (17, 12 + bob), (16, 14 + bob)], fill="#f59e0b")
        # Feet
        d.line([(14, 25 + bob), (14, 27)], fill="#d97706", width=1)
        d.line([(18, 25 + bob), (18, 27)], fill="#d97706", width=1)
        sheet.paste(img, (f * 32, 0))
    sheet.save(os.path.join(OUT, "animal_owl.png"))


if __name__ == "__main__":
    make_wolf()
    make_wisp()
    make_owl()
    print("Generated mob_wolf.png, mob_wisp.png, and animal_owl.png!")
