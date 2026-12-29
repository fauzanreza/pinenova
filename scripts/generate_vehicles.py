#!/usr/bin/env python3
"""Generate crisp 4-directional pixel-art vehicle spritesheets (Motorbike & Car) + 4 vehicle item icons."""
import os
from PIL import Image, ImageDraw

ASSET_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
ITEM_DIR = os.path.join(ASSET_DIR, "items")
os.makedirs(ITEM_DIR, exist_ok=True)


def make_motorbike_sheet():
    # 4 frames of 32x32: 0=south, 1=west, 2=east, 3=north
    sheet = Image.new("RGBA", (128, 32), (0, 0, 0, 0))

    # Frame 0: South (front view)
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([10, 26, 22, 30], fill=(0, 0, 0, 75))
    d.rounded_rectangle([13, 21, 18, 29], radius=2, fill="#1f2937", outline="#0f172a")  # front tire
    d.rounded_rectangle([11, 13, 20, 23], radius=3, fill="#dc2626", outline="#450a0a")  # red fairing
    d.line([(8, 12), (23, 12)], fill="#cbd5e1", width=2)  # handlebars
    d.rectangle([7, 11, 9, 13], fill="#1e293b")
    d.rectangle([22, 11, 24, 13], fill="#1e293b")
    d.ellipse([13, 14, 18, 19], fill="#fef08a", outline="#78350f")  # round chrome headlight
    sheet.paste(im, (0, 0))

    # Frame 1 & 2: West & East (side profile)
    for idx, facing_east in ((1, False), (2, True)):
        im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.ellipse([4, 26, 28, 30], fill=(0, 0, 0, 75))
        # Wheels
        d.ellipse([4, 19, 12, 28], fill="#1f2937", outline="#0f172a")
        d.ellipse([6, 21, 10, 26], fill="#94a3b8")
        d.ellipse([20, 19, 28, 28], fill="#1f2937", outline="#0f172a")
        d.ellipse([22, 21, 26, 26], fill="#94a3b8")
        # Engine & exhaust pipe
        d.rectangle([11, 20, 20, 24], fill="#64748b", outline="#1e293b")
        d.line([(9, 24), (21, 24)], fill="#cbd5e1", width=2)
        # Body tank & leather seat
        d.polygon([(8, 18), (14, 14), (23, 15), (24, 20), (10, 20)], fill="#dc2626", outline="#450a0a")
        d.rounded_rectangle([13, 14, 19, 17], radius=1, fill="#78350f", outline="#291509")  # saddle
        # Handlebar & headlight on front (west = left)
        d.line([(9, 11), (11, 18)], fill="#cbd5e1", width=2)
        d.ellipse([5, 12, 9, 16], fill="#fef08a", outline="#475569")
        if facing_east:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        sheet.paste(im, (idx * 32, 0))

    # Frame 3: North (rear view)
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([10, 26, 22, 30], fill=(0, 0, 0, 75))
    d.rounded_rectangle([13, 21, 18, 29], radius=2, fill="#1f2937", outline="#0f172a")
    d.rounded_rectangle([11, 13, 20, 22], radius=3, fill="#b91c1c", outline="#450a0a")
    d.line([(8, 12), (23, 12)], fill="#94a3b8", width=2)
    d.rectangle([14, 17, 17, 19], fill="#ef4444", outline="#450a0a")  # taillight
    d.rectangle([19, 22, 21, 25], fill="#94a3b8")  # exhaust tip
    sheet.paste(im, (96, 0))

    sheet.save(os.path.join(ASSET_DIR, "vehicle_motorbike.png"))


def make_car_sheet():
    # 4 frames of 48x48: 0=south, 1=west, 2=east, 3=north (cozy open-top touring convertible!)
    sheet = Image.new("RGBA", (192, 48), (0, 0, 0, 0))

    # Frame 0: South (front view)
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([7, 39, 41, 46], fill=(0, 0, 0, 85))
    # Tires
    d.rounded_rectangle([8, 34, 14, 44], radius=2, fill="#1e293b", outline="#090d16")
    d.rounded_rectangle([34, 34, 40, 44], radius=2, fill="#1e293b", outline="#090d16")
    # Main body & cabin
    d.rounded_rectangle([9, 14, 39, 40], radius=5, fill="#2563eb", outline="#172554")
    d.rounded_rectangle([12, 16, 36, 25], radius=2, fill="#78350f", outline="#291509")  # open leather interior
    d.rounded_rectangle([11, 23, 37, 29], radius=2, fill="#bae6fd", outline="#1e3a8a")  # windshield
    d.rounded_rectangle([11, 29, 37, 39], radius=3, fill="#3b82f6", outline="#172554")  # hood
    # Chrome grille & twin headlights
    d.rectangle([19, 34, 29, 38], fill="#cbd5e1", outline="#334155")
    d.ellipse([12, 32, 17, 37], fill="#fef08a", outline="#78350f")
    d.ellipse([31, 32, 36, 37], fill="#fef08a", outline="#78350f")
    d.rectangle([10, 39, 38, 41], fill="#e2e8f0", outline="#334155")  # chrome bumper
    sheet.paste(im, (0, 0))

    # Frame 1 & 2: West & East (side profile)
    for idx, facing_east in ((1, False), (2, True)):
        im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.ellipse([4, 39, 44, 46], fill=(0, 0, 0, 85))
        # Open cabin backrest & seat
        d.rounded_rectangle([19, 18, 34, 28], radius=3, fill="#78350f", outline="#291509")
        # Windshield angled
        d.polygon([(14, 26), (18, 17), (21, 17), (17, 26)], fill="#bae6fd", outline="#1e3a8a")
        # Sleek touring car chassis
        d.rounded_rectangle([4, 25, 44, 38], radius=5, fill="#2563eb", outline="#172554")
        d.rectangle([7, 27, 41, 30], fill="#60a5fa")  # highlight trim
        d.line([(6, 33), (42, 33)], fill="#e2e8f0", width=1)  # chrome side strip
        # Headlight (left = west) & taillight (right)
        d.ellipse([3, 27, 7, 32], fill="#fef08a", outline="#78350f")
        d.rectangle([42, 28, 44, 32], fill="#ef4444", outline="#450a0a")
        # Front & rear wheels with hubcaps
        for wx in (9, 31):
            d.ellipse([wx, 33, wx + 10, 43], fill="#1e293b", outline="#090d16")
            d.ellipse([wx + 3, 36, wx + 7, 40], fill="#cbd5e1")
        if facing_east:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        sheet.paste(im, (idx * 48, 0))

    # Frame 3: North (rear view)
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([7, 39, 41, 46], fill=(0, 0, 0, 85))
    d.rounded_rectangle([8, 34, 14, 44], radius=2, fill="#1e293b", outline="#090d16")
    d.rounded_rectangle([34, 34, 40, 44], radius=2, fill="#1e293b", outline="#090d16")
    d.rounded_rectangle([9, 14, 39, 40], radius=5, fill="#1d4ed8", outline="#172554")
    d.rounded_rectangle([12, 16, 36, 23], radius=2, fill="#bae6fd", outline="#1e3a8a")  # front windshield peek
    d.rounded_rectangle([12, 22, 36, 29], radius=2, fill="#78350f", outline="#291509")  # open cabin
    d.rounded_rectangle([11, 29, 37, 39], radius=3, fill="#2563eb", outline="#172554")  # trunk
    d.rectangle([12, 33, 17, 36], fill="#ef4444", outline="#450a0a")  # left taillight
    d.rectangle([31, 33, 36, 36], fill="#ef4444", outline="#450a0a")  # right taillight
    d.rectangle([21, 34, 27, 37], fill="#fde047", outline="#78350f")  # license plate
    d.rectangle([10, 39, 38, 41], fill="#e2e8f0", outline="#334155")
    sheet.paste(im, (144, 0))

    sheet.save(os.path.join(ASSET_DIR, "vehicle_car.png"))


def make_icons():
    # 1. fuel_can.png (red jerrycan)
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 4, 13, 14], radius=2, fill="#dc2626", outline="#450a0a")
    d.rectangle([6, 2, 11, 5], fill="#b91c1c", outline="#450a0a")
    d.rectangle([4, 2, 6, 4], fill="#facc15", outline="#78350f")  # nozzle cap
    d.line([(5, 7), (11, 12)], fill="#991b1b", width=1)
    d.line([(11, 7), (5, 12)], fill="#991b1b", width=1)
    im.save(os.path.join(ITEM_DIR, "fuel_can.png"))

    # 2. horse_saddle.png (leather saddle + stirrup)
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(2, 6), (5, 4), (11, 4), (14, 7), (12, 11), (4, 11)], fill="#92400e", outline="#3b1806")
    d.polygon([(4, 6), (11, 6), (11, 9), (5, 9)], fill="#b45309")
    d.line([(8, 10), (8, 13)], fill="#78350f", width=1)
    d.rectangle([7, 13, 9, 14], fill="#cbd5e1")
    im.save(os.path.join(ITEM_DIR, "horse_saddle.png"))

    # 3. motorbike_key.png
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([2, 4, 9, 11], fill="#dc2626", outline="#450a0a")
    d.point([(5, 7)], fill="#fef08a")
    d.line([(9, 7), (14, 7)], fill="#cbd5e1", width=2)
    d.rectangle([12, 8, 14, 10], fill="#94a3b8")
    im.save(os.path.join(ITEM_DIR, "motorbike_key.png"))

    # 4. car_key.png
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([2, 3, 9, 12], radius=2, fill="#1d4ed8", outline="#172554")
    d.rectangle([4, 5, 7, 7], fill="#60a5fa")
    d.point([(5, 9)], fill="#facc15")
    d.line([(9, 7), (14, 7)], fill="#e2e8f0", width=2)
    d.rectangle([11, 8, 14, 10], fill="#94a3b8")
    im.save(os.path.join(ITEM_DIR, "car_key.png"))


if __name__ == "__main__":
    make_motorbike_sheet()
    make_car_sheet()
    make_icons()
    print("Generated vehicle_motorbike.png, vehicle_car.png, and 4 vehicle item icons!")
