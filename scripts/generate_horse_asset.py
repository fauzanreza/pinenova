"""Generate a crisp 128x32 (4 frames of 32x32) Stardew-style chestnut Horse spritesheet."""
from PIL import Image, ImageDraw
import os

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "stardew", "animal_horse.png")

# Warm cohesive Stardew palette (no mixels — clean 2x2 pixel blocks on 32x32 grid!)
OUTLINE = (46, 28, 18, 255)
COAT = (168, 96, 52, 255)
COAT_HI = (204, 128, 76, 255)
COAT_SH = (128, 68, 34, 255)
MANE = (64, 38, 24, 255)
BLAZE = (245, 232, 210, 255)
HOOF = (44, 34, 30, 255)
SADDLE = (182, 54, 48, 255)
SADDLE_GOLD = (242, 202, 92, 255)
SHADOW = (24, 36, 18, 90)


def px(draw, ox, x, y, col):
    draw.rectangle([ox + x * 2, y * 2, ox + x * 2 + 1, y * 2 + 1], fill=col)


def draw_horse_frame(draw, frame_idx):
    ox = frame_idx * 32
    bob = -1 if frame_idx in (1, 3) else 0
    leg_shift = 1 if frame_idx == 1 else (-1 if frame_idx == 3 else 0)

    # Soft ground shadow
    draw.ellipse([ox + 5, 26, ox + 27, 31], fill=SHADOW)

    # Tail (wags slightly per frame)
    tail_y = 7 + bob
    px(draw, ox, 2, tail_y, MANE)
    px(draw, ox, 1, tail_y + 1, MANE)
    px(draw, ox, 1 + (1 if frame_idx == 2 else 0), tail_y + 2, MANE)
    px(draw, ox, 1, tail_y + 3, OUTLINE)

    # Back legs & front legs
    legs = [
        (4, 11 + (0 if leg_shift <= 0 else -1)),
        (6, 11 + (0 if leg_shift >= 0 else -1)),
        (10, 11 + (0 if leg_shift >= 0 else -1)),
        (12, 11 + (0 if leg_shift <= 0 else -1)),
    ]
    for lx, ly in legs:
        px(draw, ox, lx, ly - 1, COAT_SH)
        px(draw, ox, lx, ly, COAT_SH)
        px(draw, ox, lx, ly + 1, COAT)
        px(draw, ox, lx, ly + 2, HOOF)

    # Torso (16x16 logical pixel grid scaled 2x -> 32x32)
    for y in range(6 + bob, 11 + bob):
        for x in range(3, 13):
            col = COAT_HI if y == 6 + bob else (COAT_SH if y == 10 + bob else COAT)
            px(draw, ox, x, y, col)
    # Torso outline top/bottom
    for x in range(3, 13):
        px(draw, ox, x, 5 + bob, OUTLINE)
    for x in range(4, 12):
        px(draw, ox, x, 11 + bob, OUTLINE)
    for y in range(6 + bob, 11 + bob):
        px(draw, ox, 2, y, OUTLINE)

    # Cozy red-and-gold saddle blanket
    for y in range(6 + bob, 9 + bob):
        for x in range(6, 10):
            px(draw, ox, x, y, SADDLE)
    px(draw, ox, 6, 9 + bob, SADDLE_GOLD)
    px(draw, ox, 7, 9 + bob, SADDLE_GOLD)
    px(draw, ox, 8, 9 + bob, SADDLE_GOLD)
    px(draw, ox, 9, 9 + bob, SADDLE_GOLD)

    # Neck & Mane
    for y in range(3 + bob, 7 + bob):
        px(draw, ox, 11, y, MANE)
        px(draw, ox, 12, y, COAT)
        px(draw, ox, 13, y, COAT_HI)

    # Head & Ears
    px(draw, ox, 12, 1 + bob, OUTLINE)
    px(draw, ox, 13, 1 + bob, COAT_HI)
    for y in range(2 + bob, 5 + bob):
        for x in range(12, 15):
            px(draw, ox, x, y, COAT)
    px(draw, ox, 15, 3 + bob, BLAZE)  # cute white snout blaze
    px(draw, ox, 15, 4 + bob, COAT_SH)
    px(draw, ox, 13, 3 + bob, OUTLINE)  # bright dark eye
    px(draw, ox, 11, 2 + bob, MANE)


def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    img = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for f in range(4):
        draw_horse_frame(draw, f)
    img.save(OUT_PATH)
    print(f"Saved crisp Horse spritesheet -> {OUT_PATH}")


if __name__ == "__main__":
    main()
