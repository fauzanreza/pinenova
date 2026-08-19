#!/usr/bin/env python3
import os
import json
from pathlib import Path
from PIL import Image, ImageDraw

def create_image(path, size, color, text=None, text_color="white"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img = Image.new("RGBA", size, color)
    if text:
        d = ImageDraw.Draw(img)
        d.text((4, 4), text, fill=text_color)
    img.save(path)
    print(f"Created {path}")

def create_visual_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
    print(f"Created {path}")

base = Path("src/assets")

# Player
player_dir = base / "characters" / "player" / "default"
create_image(player_dir / "textures" / "north.png", (32, 32), "green", "N")
create_image(player_dir / "textures" / "south.png", (32, 32), "green", "S")
create_image(player_dir / "textures" / "east.png", (32, 32), "green", "E")
create_image(player_dir / "textures" / "west.png", (32, 32), "green", "W")
create_visual_json(player_dir / "visual.json", {
    "id": "characters.player.default",
    "directions": ["north", "south", "east", "west"],
    "anchor": "bottom",
    "native_size": [32, 32]
})

# Tree
tree_dir = base / "vegetation" / "tree" / "pine" / "large"
create_image(tree_dir / "textures" / "default.png", (32, 64), "darkgreen", "Tree")
create_visual_json(tree_dir / "visual.json", {
    "id": "vegetation.tree.pine.large",
    "directions": ["default"],
    "anchor": "bottom",
    "native_size": [32, 64]
})

# Chair
chair_dir = base / "furniture" / "chair" / "wood" / "basic"
create_image(chair_dir / "textures" / "default.png", (32, 32), "brown", "Chair")
create_visual_json(chair_dir / "visual.json", {
    "id": "furniture.chair.wood.basic",
    "directions": ["default"],
    "anchor": "bottom",
    "native_size": [32, 32]
})

# Rock
rock_dir = base / "rock" / "boulder" / "granite_medium"
create_image(rock_dir / "textures" / "default.png", (32, 32), "gray", "Rock")
create_visual_json(rock_dir / "visual.json", {
    "id": "rock.boulder.granite_medium",
    "directions": ["default"],
    "anchor": "bottom",
    "native_size": [32, 32]
})

print("Placeholder assets generated successfully!")
