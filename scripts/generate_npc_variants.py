#!/usr/bin/env python3
"""
Creates distinct, cohesive Stardew x Anime Chibi NPC spritesheet variants (128x192)
from our studio-quality AI anime chibi bases so EVERY villager has a unique hair & outfit look!
- npc_ratna.png  : Warm brunette hair + emerald co-op dress (Ibu Ratna, Penjaga Koperasi)
- npc_dokter.png : Sleek dark navy-black hair + crisp white-mint medical dress (Dokter Sari)
- npc_sinta.png  : Soft lavender-violet hair + royal indigo dress (Sinta Dewi & villagers)
- npc_nala.png   : Cute auburn-chestnut hair + sunny coral-peach dress (Nala & villagers)
- npc_darma.png  : Silver-haired grandpa in warm olive-green ranch vest (Kakek Darma vs Kakek Oren!)
- npc_bima.png   : Energetic dark-brown hair boy in green adventurer tunic (Bima & young male villagers)
"""
import os
import shutil
from PIL import Image

BASE_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
SKIN_DIR = os.path.join(BASE_DIR, "skins")


def transform_sheet(src_path: str, dst_path: str, fn):
    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    pix = img.load()
    for y in range(h):
        ly = y % 48
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            nr, ng, nb = fn(r, g, b, ly)
            pix[x, y] = (max(0, min(255, nr)), max(0, min(255, ng)), max(0, min(255, nb)), a)
    img.save(dst_path)
    print(f"Created unique NPC sprite: {dst_path}")


def is_blonde_hair(r, g, b, ly):
    # Blonde hair pixels in skin_florist / npc_maya: warm golden yellow (r > g > b, r-b > 55)
    return r > 135 and g > 85 and (r - b) > 48 and not (r > 230 and g > 190 and b > 155)


def is_pink_dress(r, g, b, ly):
    return ly >= 22 and r > 130 and r > g + 22 and b >= g - 10


def to_ratna(r, g, b, ly):
    # Base: skin_florist.png (emerald skirt + cream blouse) -> shift blonde hair to warm chestnut brunette!
    if is_blonde_hair(r, g, b, ly):
        return (int(r * 0.56), int(g * 0.42), int(b * 0.36))
    return (r, g, b)


def to_dokter(r, g, b, ly):
    # Base: npc_maya.png -> dark sleek navy-black hair + crisp white-mint clinic uniform!
    if is_blonde_hair(r, g, b, ly):
        return (int(b * 0.45 + 24), int(b * 0.52 + 28), int(b * 0.72 + 44))
    if is_pink_dress(r, g, b, ly):
        lum = int(0.4 * r + 0.4 * g + 0.2 * b)
        return (min(252, lum + 35), min(255, lum + 48), min(252, lum + 44))
    return (r, g, b)


def to_sinta(r, g, b, ly):
    # Base: npc_maya.png -> soft lavender-purple hair + royal indigo-blue dress!
    if is_blonde_hair(r, g, b, ly):
        return (int(r * 0.72), int(g * 0.56), min(255, int(r * 0.88)))
    if is_pink_dress(r, g, b, ly):
        return (int(g * 0.72), int(g * 0.88), min(255, int(r * 1.05)))
    return (r, g, b)


def to_nala(r, g, b, ly):
    # Base: npc_maya.png -> rich auburn-reddish hair + sunny golden-amber dress!
    if is_blonde_hair(r, g, b, ly):
        return (int(r * 0.78), int(g * 0.44), int(b * 0.32))
    if is_pink_dress(r, g, b, ly):
        return (min(255, int(r * 1.02)), min(255, int(r * 0.84)), int(b * 0.52))
    return (r, g, b)


def to_darma(r, g, b, ly):
    # Base: npc_oren.png -> shift brown vest to warm olive-emerald ranch vest so Kakek Darma != Kakek Oren!
    if ly >= 22 and r > 80 and r > b + 20 and g > 45:
        return (int(g * 0.85), min(255, int(r * 0.92)), int(b * 0.75))
    return (r, g, b)


if __name__ == "__main__":
    florist = os.path.join(SKIN_DIR, "skin_florist.png")
    maya = os.path.join(BASE_DIR, "npc_maya.png")
    oren = os.path.join(BASE_DIR, "npc_oren.png")
    adv = os.path.join(SKIN_DIR, "skin_adventurer.png")

    transform_sheet(florist, os.path.join(BASE_DIR, "npc_ratna.png"), to_ratna)
    transform_sheet(maya, os.path.join(BASE_DIR, "npc_dokter.png"), to_dokter)
    transform_sheet(maya, os.path.join(BASE_DIR, "npc_sinta.png"), to_sinta)
    transform_sheet(maya, os.path.join(BASE_DIR, "npc_nala.png"), to_nala)
    transform_sheet(oren, os.path.join(BASE_DIR, "npc_darma.png"), to_darma)
    shutil.copyfile(adv, os.path.join(BASE_DIR, "npc_bima.png"))
    print("All 6 new distinct NPC spritesheets generated!")
