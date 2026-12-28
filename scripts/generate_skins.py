#!/usr/bin/env python3
"""
Generates 6 Stardew Valley-style playable character skins (128x192 -> 4x4 of 32x48)
into src/assets/stardew/skins/ for the Minecraft-style Skin Wardrobe Menu.
"""

import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)
import generate_stardew_sprites as base

SKINS_DIR = os.path.join(os.path.dirname(SCRIPT_DIR), "src", "assets", "stardew", "skins")


def save_skin(filename: str, palette: dict, accessory: str = "none", beard: bool = False):
    os.makedirs(SKINS_DIR, exist_ok=True)
    old_out = base.OUT_DIR
    base.OUT_DIR = SKINS_DIR
    base.build_character_sheet(filename, palette, accessory=accessory, beard=beard)
    base.OUT_DIR = old_out


def main():
    outline = (48, 30, 22, 255)
    shadow = (28, 46, 24, 90)
    eye = (36, 26, 32, 255)
    glint = (255, 255, 255, 255)
    blush = (244, 154, 146, 255)

    # 1. Farmer Klasik (Topi Jerami & Overall Biru)
    save_skin("skin_farmer.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (162, 102, 58, 255), "h": (122, 72, 40, 255), "d": (86, 48, 28, 255),
        "S": (250, 208, 174, 255), "s": (222, 174, 138, 255),
        "T": (226, 86, 72, 255), "t": (196, 66, 56, 255), "u": (158, 48, 42, 255),
        "P": (72, 114, 176, 255), "p": (52, 86, 142, 255),
        "A": (244, 204, 78, 255), "B": (94, 58, 36, 255),
        "Y": (244, 212, 118, 255), "y": (212, 176, 84, 255), "r": (196, 64, 58, 255),
    }, accessory="straw", beard=False)

    # 2. Florist Ceria (Rambut Pirang, Pita Merah, Gaun Hijau)
    save_skin("skin_florist.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (250, 216, 122, 255), "h": (224, 174, 76, 255), "d": (184, 132, 48, 255),
        "S": (252, 214, 182, 255), "s": (226, 182, 148, 255),
        "T": (106, 178, 108, 255), "t": (82, 152, 86, 255), "u": (62, 122, 68, 255),
        "P": (88, 156, 92, 255), "p": (66, 126, 70, 255),
        "A": (248, 240, 222, 255), "B": (118, 76, 48, 255),
        "r": (226, 76, 104, 255),
    }, accessory="ribbon", beard=False)

    # 3. Pandai Besi (Janggut, Tunik Terakota, Apron Kulit)
    save_skin("skin_blacksmith.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (112, 76, 56, 255), "h": (78, 50, 36, 255), "d": (54, 34, 24, 255),
        "S": (236, 188, 152, 255), "s": (206, 156, 122, 255),
        "T": (198, 104, 62, 255), "t": (168, 82, 46, 255), "u": (132, 62, 34, 255),
        "P": (122, 80, 50, 255), "p": (84, 56, 38, 255),
        "A": (224, 186, 92, 255), "B": (62, 42, 32, 255),
    }, accessory="none", beard=True)

    # 4. Kesatria Baja (Rambut Perak, Zirah Baja & Jubah Biru)
    save_skin("skin_knight.png", {
        "o": (34, 34, 48, 255), "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (224, 232, 244, 255), "h": (178, 190, 212, 255), "d": (132, 146, 170, 255),
        "S": (248, 210, 178, 255), "s": (220, 176, 142, 255),
        "T": (196, 206, 222, 255), "t": (154, 166, 186, 255), "u": (112, 124, 144, 255),
        "P": (64, 98, 168, 255), "p": (46, 72, 132, 255),
        "A": (244, 202, 72, 255), "B": (88, 96, 112, 255),
    }, accessory="none", beard=False)

    # 5. Penyihir Hutan (Rambut Ungu Gelap, Jubah Ungu & Emas)
    save_skin("skin_mage.png", {
        "o": (38, 24, 52, 255), "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (162, 108, 212, 255), "h": (118, 68, 168, 255), "d": (82, 44, 122, 255),
        "S": (250, 214, 186, 255), "s": (224, 182, 152, 255),
        "T": (136, 76, 186, 255), "t": (104, 54, 152, 255), "u": (76, 36, 114, 255),
        "P": (88, 48, 126, 255), "p": (64, 34, 96, 255),
        "A": (250, 212, 88, 255), "B": (58, 36, 78, 255),
        "r": (250, 212, 88, 255),
    }, accessory="ribbon", beard=False)

    # 6. Petualang Rimba (Rambut Hitam, Jaket Zamrud & Celana Cokelat)
    save_skin("skin_adventurer.png", {
        "o": outline, "G": shadow, "e": eye, "w": glint, "b": blush,
        "H": (78, 72, 82, 255), "h": (48, 44, 52, 255), "d": (30, 28, 34, 255),
        "S": (244, 198, 162, 255), "s": (214, 166, 130, 255),
        "T": (58, 148, 104, 255), "t": (42, 118, 82, 255), "u": (30, 88, 62, 255),
        "P": (136, 98, 66, 255), "p": (102, 72, 48, 255),
        "A": (218, 74, 64, 255), "B": (72, 48, 34, 255),
    }, accessory="none", beard=False)

    print("Generated 6 playable skins in:", SKINS_DIR)


if __name__ == "__main__":
    main()
