#!/usr/bin/env python3
"""
build_manifests.py — Manifest Generator

Scans src/assets/ and generates a manifest JSON that lists
all available visual packages. The runtime uses this manifest
to discover and load assets without hardcoding paths.

Output: src/assets/manifest.json
"""

import os
import json
import sys
from pathlib import Path

def build_manifest(assets_path: str) -> dict:
    base = Path(assets_path)
    manifest = {"version": 1, "packages": []}

    for visual_json in base.rglob("visual.json"):
        pkg_dir = visual_json.parent
        rel_path = pkg_dir.relative_to(base)

        try:
            with open(visual_json) as f:
                visual = json.load(f)

            manifest["packages"].append({
                "id": visual.get("id", str(rel_path).replace(os.sep, ".")),
                "path": str(rel_path),
                "directions": visual.get("directions", []),
                "animations": list(visual.get("animations", {}).keys()),
                "states": visual.get("states", []),
            })
        except (json.JSONDecodeError, IOError) as e:
            print(f"Warning: skipping {visual_json}: {e}")

    return manifest


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "src/assets"
    manifest = build_manifest(path)
    output = os.path.join(path, "manifest.json")
    with open(output, "w") as f:
        json.dump(manifest, f, indent=2)
    print(f"Manifest written to {output}")
    print(f"  {len(manifest['packages'])} packages found.")
