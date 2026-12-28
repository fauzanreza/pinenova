#!/usr/bin/env python3
"""
Generates crisp, cohesive pixel-art assets exclusively for Pinenova's City mode:
- city_asphalt.png (32x32)
- city_sidewalk.png (32x32)
- city_townhouse.png (128x128)
- city_cafe.png (128x128)
- city_mart.png (128x128)
- city_tower_blue.png (128x160)
- city_hall.png (128x160)
- city_fountain.png (64x64)
- city_lamp.png (32x64)
"""
import os
from PIL import Image, ImageDraw

OUT_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
os.makedirs(OUT_DIR, exist_ok=True)

OUTLINE = (34, 30, 38, 255)


def make_asphalt():
    img = Image.new("RGBA", (32, 32), (58, 62, 70, 255))
    d = ImageDraw.Draw(img)
    # Subtle asphalt grain
    for y in range(0, 32, 2):
        for x in range(0, 32, 2):
            v = ((x * 17 + y * 31) % 9) - 4
            c = (58 + v, 62 + v, 70 + v, 255)
            d.rectangle([x, y, x + 1, y + 1], fill=c)
    # Dashed warm-white/yellow lane marking in center
    d.rectangle([14, 4, 17, 13], fill=(238, 206, 98, 255))
    d.rectangle([14, 20, 17, 29], fill=(238, 206, 98, 255))
    # Subtle curb edge hints
    d.line([(0, 0), (0, 31)], fill=(45, 48, 55, 255))
    d.line([(31, 0), (31, 31)], fill=(45, 48, 55, 255))
    img.save(os.path.join(OUT_DIR, "city_asphalt.png"))


def make_sidewalk():
    img = Image.new("RGBA", (32, 32), (196, 198, 202, 255))
    d = ImageDraw.Draw(img)
    # 2x2 clean concrete paving slabs
    for sy in (0, 16):
        for sx in (0, 16):
            d.rectangle([sx, sy, sx + 15, sy + 15], fill=(204, 206, 210, 255), outline=(156, 160, 168, 255))
            d.line([(sx + 1, sy + 1), (sx + 14, sy + 1)], fill=(224, 226, 230, 255))
            d.line([(sx + 1, sy + 1), (sx + 1, sy + 14)], fill=(218, 220, 224, 255))
    img.save(os.path.join(OUT_DIR, "city_sidewalk.png"))


def draw_window(d, x, y, w, h, glass=(138, 205, 240, 255), frame=(58, 66, 82, 255)):
    d.rectangle([x, y, x + w, y + h], fill=frame, outline=OUTLINE)
    d.rectangle([x + 2, y + 2, x + w - 2, y + h - 2], fill=glass)
    # Reflection highlight
    d.line([(x + 3, y + 3), (x + w - 4, y + 3)], fill=(215, 242, 255, 255))
    d.line([(x + 3, y + 4), (x + 3, y + h - 4)], fill=(190, 230, 250, 255))
    # Cross mullion
    mx = x + w // 2
    my = y + h // 2
    d.line([(mx, y + 2), (mx, y + h - 2)], fill=frame)
    d.line([(x + 2, my), (x + w - 2, my)], fill=frame)


def make_townhouse():
    # Modern 2-story cozy city townhouse (Player's Home in City!)
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Soft drop shadow
    d.ellipse([10, 112, 118, 126], fill=(20, 22, 28, 80))
    # Main warm ivory stucco facade
    d.rectangle([16, 46, 112, 120], fill=(242, 234, 218, 255), outline=OUTLINE, width=2)
    # Stone base trim
    d.rectangle([16, 108, 112, 120], fill=(148, 152, 162, 255), outline=OUTLINE, width=2)
    # Modern slate-teal pitched roof
    d.polygon([(8, 52), (24, 20), (104, 20), (120, 52)], fill=(58, 96, 114, 255), outline=OUTLINE)
    d.polygon([(14, 48), (27, 24), (101, 24), (114, 48)], fill=(72, 118, 138, 255))
    for rx in range(22, 108, 10):
        d.line([(rx, 24), (rx - 4, 48)], fill=(48, 82, 98, 255))
    # Rooftop skylight & chimney
    d.rectangle([86, 10, 98, 24], fill=(158, 86, 68, 255), outline=OUTLINE, width=2)
    d.rectangle([84, 8, 100, 12], fill=(116, 62, 48, 255), outline=OUTLINE)
    # 2nd floor balcony with flowers!
    draw_window(d, 26, 56, 22, 20)
    draw_window(d, 80, 56, 22, 20)
    draw_window(d, 54, 56, 20, 20)
    d.rectangle([22, 74, 106, 80], fill=(92, 64, 44, 255), outline=OUTLINE)
    for fx in (30, 42, 64, 86, 96):
        d.ellipse([fx - 3, 70, fx + 3, 76], fill=(244, 114, 182, 255))
        d.ellipse([fx - 1, 72, fx + 1, 74], fill=(254, 240, 138, 255))
    # Ground floor modern entrance door + warm porch lamp
    d.rectangle([52, 88, 76, 120], fill=(122, 74, 46, 255), outline=OUTLINE, width=2)
    d.rectangle([56, 92, 72, 104], fill=(176, 224, 245, 255), outline=OUTLINE)
    d.ellipse([69, 106, 73, 110], fill=(250, 204, 21, 255))
    # Porch lantern
    d.ellipse([78, 90, 84, 96], fill=(254, 240, 138, 255), outline=OUTLINE)
    # Ground windows + potted plants
    draw_window(d, 24, 88, 20, 18)
    draw_window(d, 86, 88, 18, 18)
    d.rectangle([42, 112, 48, 120], fill=(176, 92, 58, 255), outline=OUTLINE)
    d.ellipse([40, 104, 50, 114], fill=(74, 168, 86, 255), outline=OUTLINE)
    img.save(os.path.join(OUT_DIR, "city_townhouse.png"))


def make_cafe():
    # Aesthetic City Cafe & Flower Boutique
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([10, 112, 118, 126], fill=(20, 22, 28, 80))
    # Cream brick building body
    d.rectangle([14, 34, 114, 120], fill=(248, 236, 214, 255), outline=OUTLINE, width=2)
    # Flat modern parapet roof with dark wood fascia
    d.rectangle([10, 24, 118, 38], fill=(64, 84, 72, 255), outline=OUTLINE, width=2)
    d.rectangle([38, 16, 90, 32], fill=(255, 248, 232, 255), outline=OUTLINE, width=2)
    # Coffee cup emblem on rooftop sign
    d.rectangle([56, 20, 72, 28], fill=(138, 82, 48, 255), outline=OUTLINE)
    d.arc([69, 21, 76, 27], 270, 90, fill=OUTLINE, width=2)
    # Striped sage-green & cream awning!
    for i in range(10):
        ax = 14 + i * 10
        col = (74, 148, 108, 255) if i % 2 == 0 else (255, 250, 240, 255)
        d.rectangle([ax, 64, ax + 10, 78], fill=col, outline=OUTLINE)
    # Upper floor cozy cafe windows
    draw_window(d, 24, 42, 24, 18, glass=(254, 236, 186, 255))
    draw_window(d, 54, 42, 20, 18, glass=(254, 236, 186, 255))
    draw_window(d, 80, 42, 24, 18, glass=(254, 236, 186, 255))
    # Big panoramic cafe glass windows & glass double door
    draw_window(d, 20, 82, 28, 28, glass=(254, 228, 166, 255))
    draw_window(d, 80, 82, 28, 28, glass=(254, 228, 166, 255))
    d.rectangle([52, 82, 76, 120], fill=(92, 62, 44, 255), outline=OUTLINE, width=2)
    d.rectangle([55, 86, 63, 114], fill=(254, 236, 186, 255), outline=OUTLINE)
    d.rectangle([65, 86, 73, 114], fill=(254, 236, 186, 255), outline=OUTLINE)
    # Cute flower boxes & sidewalk cafe table
    d.rectangle([18, 110, 46, 120], fill=(138, 86, 52, 255), outline=OUTLINE)
    for fx in (22, 30, 38, 42):
        d.ellipse([fx - 3, 104, fx + 3, 110], fill=(244, 114, 182, 255))
    d.rectangle([82, 110, 108, 120], fill=(138, 86, 52, 255), outline=OUTLINE)
    for fx in (86, 94, 102):
        d.ellipse([fx - 3, 104, fx + 3, 110], fill=(251, 191, 36, 255))
    img.save(os.path.join(OUT_DIR, "city_cafe.png"))


def make_mart():
    # Modern City Cooperative / Mini-Mart
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([10, 112, 118, 126], fill=(20, 22, 28, 80))
    # Crisp white-blue modern commercial building
    d.rectangle([12, 36, 116, 120], fill=(236, 242, 248, 255), outline=OUTLINE, width=2)
    # Bold blue & gold modern store fascia
    d.rectangle([10, 24, 118, 44], fill=(37, 99, 235, 255), outline=OUTLINE, width=2)
    d.rectangle([12, 42, 116, 48], fill=(250, 204, 21, 255), outline=OUTLINE)
    # Rooftop emblem box
    d.rectangle([34, 14, 94, 30], fill=(29, 78, 216, 255), outline=OUTLINE, width=2)
    d.rectangle([42, 19, 86, 25], fill=(254, 240, 138, 255))
    # Bright showcase glass windows & automatic sliding doors
    draw_window(d, 18, 56, 30, 50, glass=(186, 230, 253, 255))
    draw_window(d, 80, 56, 30, 50, glass=(186, 230, 253, 255))
    # Sliding glass doors
    d.rectangle([50, 66, 78, 120], fill=(51, 65, 85, 255), outline=OUTLINE, width=2)
    d.rectangle([53, 70, 63, 116], fill=(147, 197, 253, 255), outline=OUTLINE)
    d.rectangle([65, 70, 75, 116], fill=(147, 197, 253, 255), outline=OUTLINE)
    # Colorful produce display crates outside
    d.rectangle([18, 108, 44, 120], fill=(180, 116, 62, 255), outline=OUTLINE)
    for cx in (22, 28, 34, 40):
        d.ellipse([cx - 2, 105, cx + 2, 110], fill=(239, 68, 68, 255))
    d.rectangle([84, 108, 110, 120], fill=(180, 116, 62, 255), outline=OUTLINE)
    for cx in (88, 94, 100, 106):
        d.ellipse([cx - 2, 105, cx + 2, 110], fill=(34, 197, 94, 255))
    img.save(os.path.join(OUT_DIR, "city_mart.png"))


def make_tower():
    # High-rise modern blue-glass city apartment / office tower (128x160!)
    img = Image.new("RGBA", (128, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([10, 144, 118, 158], fill=(20, 22, 28, 85))
    # Main tall steel-blue architectural tower
    d.rectangle([18, 18, 110, 152], fill=(203, 213, 225, 255), outline=OUTLINE, width=2)
    # Rooftop mechanical penthouse & green roof garden!
    d.rectangle([28, 6, 100, 20], fill=(71, 85, 105, 255), outline=OUTLINE, width=2)
    d.rectangle([18, 16, 110, 24], fill=(51, 65, 85, 255), outline=OUTLINE, width=2)
    for gx in (24, 34, 94, 104):
        d.ellipse([gx - 4, 10, gx + 4, 18], fill=(74, 180, 96, 255), outline=OUTLINE)
    # 4 floors of sleek blue-glass curtain windows
    for floor_y in (30, 56, 82, 108):
        draw_window(d, 26, floor_y, 20, 18, glass=(125, 211, 252, 255))
        draw_window(d, 54, floor_y, 20, 18, glass=(186, 230, 253, 255))
        draw_window(d, 82, floor_y, 20, 18, glass=(125, 211, 252, 255))
    # Ground floor dark granite lobby & glowing glass entrance
    d.rectangle([18, 130, 110, 152], fill=(51, 65, 85, 255), outline=OUTLINE, width=2)
    d.rectangle([50, 132, 78, 152], fill=(254, 240, 138, 255), outline=OUTLINE, width=2)
    d.line([(64, 132), (64, 152)], fill=OUTLINE, width=2)
    # Lobby canopy
    d.rectangle([44, 128, 84, 133], fill=(30, 41, 59, 255), outline=OUTLINE)
    img.save(os.path.join(OUT_DIR, "city_tower_blue.png"))


def make_city_hall():
    # Grand Civic City Hall with white marble columns & golden clock tower (128x160!)
    img = Image.new("RGBA", (128, 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([8, 144, 120, 158], fill=(20, 22, 28, 85))
    # Clock tower spire
    d.rectangle([46, 12, 82, 52], fill=(241, 236, 224, 255), outline=OUTLINE, width=2)
    d.polygon([(42, 16), (64, 2), (86, 16)], fill=(180, 62, 54, 255), outline=OUTLINE)
    # Golden clock face
    d.ellipse([54, 20, 74, 40], fill=(254, 249, 195, 255), outline=(180, 130, 40, 255), width=2)
    d.line([(64, 30), (64, 23)], fill=OUTLINE, width=2)
    d.line([(64, 30), (70, 30)], fill=OUTLINE, width=2)
    # Main grand civic hall body
    d.rectangle([12, 52, 116, 152], fill=(244, 240, 232, 255), outline=OUTLINE, width=2)
    # Classic triangular pediment roof
    d.polygon([(8, 56), (64, 36), (120, 56)], fill=(180, 62, 54, 255), outline=OUTLINE)
    d.polygon([(22, 54), (64, 42), (106, 54)], fill=(235, 228, 212, 255), outline=OUTLINE)
    # Upper arched windows
    draw_window(d, 20, 64, 20, 22, glass=(254, 240, 180, 255))
    draw_window(d, 54, 64, 20, 22, glass=(254, 240, 180, 255))
    draw_window(d, 88, 64, 20, 22, glass=(254, 240, 180, 255))
    # 4 white marble civic columns
    for cx in (22, 42, 86, 106):
        d.rectangle([cx - 5, 92, cx + 5, 144], fill=(255, 253, 248, 255), outline=(148, 152, 160, 255), width=2)
    # Grand double wooden-gold entrance doors + stone steps
    d.rectangle([50, 104, 78, 144], fill=(122, 68, 42, 255), outline=OUTLINE, width=2)
    d.line([(64, 104), (64, 144)], fill=OUTLINE, width=2)
    d.rectangle([42, 144, 86, 152], fill=(196, 198, 204, 255), outline=OUTLINE, width=2)
    img.save(os.path.join(OUT_DIR, "city_hall.png"))


def make_fountain():
    # Modern marble city plaza fountain (64x64)
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([6, 46, 58, 62], fill=(20, 24, 30, 70))
    # Outer marble basin
    d.ellipse([6, 26, 58, 58], fill=(226, 232, 240, 255), outline=OUTLINE, width=2)
    # Sparkling blue water pool
    d.ellipse([12, 31, 52, 53], fill=(56, 189, 248, 255), outline=(14, 116, 144, 255))
    d.ellipse([16, 34, 48, 50], fill=(125, 211, 252, 255))
    # Center tiered pedestal
    d.rectangle([28, 16, 36, 42], fill=(203, 213, 225, 255), outline=OUTLINE)
    d.ellipse([20, 18, 44, 28], fill=(226, 232, 240, 255), outline=OUTLINE)
    d.ellipse([24, 20, 40, 25], fill=(56, 189, 248, 255))
    # Sparkling water jets
    d.arc([20, 6, 32, 24], 180, 360, fill=(224, 242, 254, 255), width=2)
    d.arc([32, 6, 44, 24], 180, 360, fill=(224, 242, 254, 255), width=2)
    img.save(os.path.join(OUT_DIR, "city_fountain.png"))


def make_city_lamp():
    # Sleek modern-classic city street lamp (32x64)
    img = Image.new("RGBA", (32, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([10, 56, 22, 62], fill=(20, 24, 30, 75))
    # Dark wrought-iron post
    d.rectangle([13, 52, 19, 60], fill=(51, 65, 85, 255), outline=OUTLINE)
    d.rectangle([14, 18, 18, 54], fill=(71, 85, 105, 255), outline=OUTLINE)
    # Warm glowing globe lantern
    d.ellipse([6, 4, 26, 24], fill=(254, 240, 138, 90))
    d.ellipse([10, 8, 22, 20], fill=(254, 249, 195, 255), outline=OUTLINE, width=2)
    d.ellipse([13, 11, 17, 15], fill=(255, 255, 255, 255))
    img.save(os.path.join(OUT_DIR, "city_lamp.png"))


if __name__ == "__main__":
    make_asphalt()
    make_sidewalk()
    make_townhouse()
    make_cafe()
    make_mart()
    make_tower()
    make_city_hall()
    make_fountain()
    make_city_lamp()
    print("Generated 9 bespoke City pixel-art assets cleanly!")
