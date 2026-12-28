#!/usr/bin/env python3
"""
Precision Chroma-Key & 4x4 Sprite Auto-Aligner for AI-Generated Stardew x Anime Chibi Spritesheets.
- Removes bright neon green (#00FF00) background cleanly with spill/fringe suppression.
- Slices 4 rows x 4 columns cleanly, trims each character cell to its exact bounding box,
  scales proportionally (preserving crisp pixel feel) to fit 32x48 (height ~44px, feet grounded at y=46),
  and outputs standard 128x192 PNG spritesheets ready for Phaser 3!
"""
from collections import deque
import glob
import os
import shutil
from PIL import Image

ARTIFACT_DIR = "/home/arzafr/.gemini/antigravity/brain/2bad6d23-6b23-4c71-87c1-1ddb249e0c91"
BASE_DIR = "/home/arzafr/coding/pinenova/src/assets/stardew"
SKIN_DIR = os.path.join(BASE_DIR, "skins")

MAPPINGS = [
    ("raw_skin_farmer", os.path.join(SKIN_DIR, "skin_farmer.png")),
    ("raw_skin_florist", os.path.join(SKIN_DIR, "skin_florist.png")),
    ("raw_skin_blacksmith", os.path.join(SKIN_DIR, "skin_blacksmith.png")),
    ("raw_skin_knight", os.path.join(SKIN_DIR, "skin_knight.png")),
    ("raw_skin_mage", os.path.join(SKIN_DIR, "skin_mage.png")),
    ("raw_skin_adventurer", os.path.join(SKIN_DIR, "skin_adventurer.png")),
    ("raw_npc_maya", os.path.join(BASE_DIR, "npc_maya.png")),
    ("raw_npc_bram", os.path.join(BASE_DIR, "npc_bram.png")),
    ("raw_npc_oren", os.path.join(BASE_DIR, "npc_oren.png")),
    ("raw_v2_npc_dokter", os.path.join(BASE_DIR, "npc_dokter.png")),
    ("raw_v2_npc_sinta", os.path.join(BASE_DIR, "npc_sinta.png")),
    ("raw_v2_npc_nala", os.path.join(BASE_DIR, "npc_nala.png")),
]


def remove_green_bg(img: Image.Image) -> Image.Image:
    """Border BFS flood-fill chroma-key so interior green clothes/eyes are NEVER punched out!"""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pix = rgba.load()
    bg_r, bg_g, bg_b, _ = pix[2, 2]

    def is_bg(r, g, b):
        green_dom = g - max(r, b)
        dist_bg = abs(r - bg_r) + abs(g - bg_g) + abs(b - bg_b)
        return (g > 140 and green_dom > 48) or dist_bg < 68

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = pix[x, y]
            if is_bg(r, g, b):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = pix[x, y]
                if is_bg(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        pix[cx, cy] = (0, 0, 0, 0)
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = pix[nx, ny]
                    if is_bg(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Also clear interior trapped neon-green pockets (e.g. between ponytail & shoulder)
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            if g > 195 and (g - max(r, b)) > 85:
                pix[x, y] = (0, 0, 0, 0)

    # Gentle despill only on pixels adjacent to transparent background
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            if (pix[x + 1, y][3] == 0 or pix[x - 1, y][3] == 0 or pix[x, y + 1][3] == 0 or pix[x, y - 1][3] == 0):
                if g > 120 and (g - max(r, b)) > 26:
                    pix[x, y] = (r, min(g, max(r, b) + 10), b, a)
    return rgba


def _find_4_bands(profile: list[int], total_len: int) -> list[tuple[int, int]]:
    """Find 4 character intervals along an axis using transparent-valley detection!"""
    # Step 1: find contiguous non-zero intervals
    intervals = []
    in_seg = False
    start = 0
    for i, v in enumerate(profile):
        if v > 0 and not in_seg:
            in_seg = True
            start = i
        elif v == 0 and in_seg:
            in_seg = False
            if i - start >= max(8, total_len // 40):
                intervals.append((start, i))
    if in_seg and total_len - start >= max(8, total_len // 40):
        intervals.append((start, total_len))

    # If we cleanly got exactly 4 bands, return them with 2px safety pad!
    if len(intervals) == 4:
        return [(max(0, a - 1), min(total_len, b + 1)) for a, b in intervals]

    # Otherwise, find 3 deepest local minima near 1/4, 2/4, 3/4 of the active content span
    nz = [i for i, v in enumerate(profile) if v > 0]
    if not nz:
        step = total_len / 4.0
        return [(int(round(i * step)), int(round((i + 1) * step))) for i in range(4)]

    c0, c1 = nz[0], nz[-1] + 1
    span = c1 - c0
    cuts = [c0]
    for k in (1, 2, 3):
        ideal = c0 + int(round(span * k / 4.0))
        win = max(10, int(span * 0.11))
        lo = max(cuts[-1] + 8, ideal - win)
        hi = min(c1 - 8, ideal + win)
        best_pos = ideal
        best_val = 10**9
        for p in range(lo, hi + 1):
            # Prefer exact 0 valleys closest to ideal
            val = profile[p] * 1000 + abs(p - ideal)
            if val < best_val:
                best_val = val
                best_pos = p
        cuts.append(best_pos)
    cuts.append(c1)
    return [(cuts[i], cuts[i + 1]) for i in range(4)]


def _keep_main_sprite_only(cell: Image.Image) -> Image.Image:
    """Remove tiny disconnected stray fragments from neighboring cells while preserving all real sprite parts."""
    w, h = cell.size
    pix = cell.load()
    visited = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            if pix[x, y][3] == 0 or visited[y * w + x]:
                continue
            q = deque([(x, y)])
            visited[y * w + x] = 1
            pts = []
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        idx = ny * w + nx
                        if not visited[idx] and pix[nx, ny][3] > 0:
                            visited[idx] = 1
                            q.append((nx, ny))
            comps.append(pts)

    if len(comps) <= 1:
        return cell

    comps.sort(key=len, reverse=True)
    main_size = len(comps[0])
    # Erase any tiny fragment (< 8% of main body) that sits near the left/right border
    for pts in comps[1:]:
        if len(pts) < max(30, int(main_size * 0.08)):
            for cx, cy in pts:
                pix[cx, cy] = (0, 0, 0, 0)
    return cell


def process_sheet(src_path: str, dst_path: str):
    raw = Image.open(src_path)
    clean = remove_green_bg(raw)
    w, h = clean.size
    pix = clean.load()

    # 1. Detect 4 horizontal row bands accurately (handles uneven margins!)
    row_prof = [sum(1 for x in range(w) if pix[x, y][3] > 0) for y in range(h)]
    row_bands = _find_4_bands(row_prof, h)

    out = Image.new("RGBA", (128, 192), (0, 0, 0, 0))

    # Compute uniform scale across all 16 frames based on median sprite height so character never jumps size!
    crops = []
    heights = []
    for row, (y0, y1) in enumerate(row_bands):
        col_prof = [sum(1 for y in range(y0, y1) if pix[x, y][3] > 0) for x in range(w)]
        col_bands = _find_4_bands(col_prof, w)
        for col, (x0, x1) in enumerate(col_bands):
            cell = clean.crop((x0, y0, x1, y1))
            cell = _keep_main_sprite_only(cell)
            bbox = cell.getbbox()
            if bbox:
                trimmed = cell.crop(bbox)
                crops.append((row, col, trimmed))
                heights.append(trimmed.height)
            else:
                crops.append((row, col, None))

    if not heights:
        print(f"WARNING: Empty spritesheet {src_path}")
        return

    heights.sort()
    ref_h = heights[len(heights) // 2]
    target_h = 44.0  # crisp Stardew chibi height inside 32x48 frame
    scale = target_h / max(1.0, float(ref_h))

    for row, col, trimmed in crops:
        if trimmed is None:
            continue
        nw = max(1, min(32, int(round(trimmed.width * scale))))
        nh = max(1, min(46, int(round(trimmed.height * scale))))
        # Use LANCZOS for clean downscale from 1024px AI output, then crisp alpha threshold!
        resized = trimmed.resize((nw, nh), Image.Resampling.LANCZOS)
        rp = resized.load()
        for ry in range(nh):
            for rx in range(nw):
                r, g, b, a = rp[rx, ry]
                if a < 110:
                    rp[rx, ry] = (0, 0, 0, 0)
                else:
                    rp[rx, ry] = (r, g, b, 255)

        px_x = col * 32 + (32 - nw) // 2
        px_y = row * 48 + (47 - nh)  # feet grounded cleanly at y = 46!
        out.paste(resized, (px_x, px_y), resized)

    out.save(dst_path)
    print(f"Processed {os.path.basename(src_path)} -> {dst_path} (128x192)")


if __name__ == "__main__":
    done = 0
    for prefix, dst_path in MAPPINGS:
        candidates = sorted(
            glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix}_*.*"))
            + glob.glob(os.path.join(BASE_DIR, f"{prefix}.*"))
        )
        if candidates:
            process_sheet(candidates[-1], dst_path)
            done += 1
        else:
            print(f"Pending: {prefix}")
    # Keep player_sheet.png synced with skin_farmer.png
    farmer_dst = os.path.join(SKIN_DIR, "skin_farmer.png")
    if os.path.exists(farmer_dst):
        shutil.copyfile(farmer_dst, os.path.join(BASE_DIR, "player_sheet.png"))
    print(f"Done! Processed {done}/9 AI Stardew x Anime spritesheets.")
