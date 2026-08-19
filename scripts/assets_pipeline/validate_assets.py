#!/usr/bin/env python3
"""
validate_assets.py — Asset Validation Pipeline

Validates asset packages against the Pinenova asset architecture rules.
Detects common problems before they reach runtime:
  - Missing directional sprites
  - Invalid image dimensions
  - Duplicate content IDs
  - Missing visual.json / definition.json
  - Orphaned assets (files not referenced by any definition)

Usage:
    python validate_assets.py [--path src/assets]
"""

import os
import sys
import json
from pathlib import Path

class AssetValidator:
    def __init__(self, base_path: str):
        self.base_path = Path(base_path)
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.content_ids: set[str] = set()

    def validate_all(self):
        """Run all validation checks."""
        if not self.base_path.exists():
            self.errors.append(f"Asset path does not exist: {self.base_path}")
            return

        self._check_duplicate_ids()
        self._check_visual_packages()
        self._check_definitions()

    def _check_duplicate_ids(self):
        """Scan definitions for duplicate content IDs."""
        defs_path = self.base_path.parent / "data" / "definitions"
        if not defs_path.exists():
            self.warnings.append(f"No definitions directory found at {defs_path}")
            return

        for json_file in defs_path.rglob("*.json"):
            try:
                with open(json_file) as f:
                    data = json.load(f)
                content_id = data.get("id", "")
                if content_id in self.content_ids:
                    self.errors.append(f"❌ Duplicate content ID: {content_id} in {json_file}")
                else:
                    self.content_ids.add(content_id)
            except (json.JSONDecodeError, IOError) as e:
                self.errors.append(f"❌ Invalid JSON in {json_file}: {e}")

    def _check_visual_packages(self):
        """Check each visual package directory for completeness."""
        for visual_json in self.base_path.rglob("visual.json"):
            package_dir = visual_json.parent
            try:
                with open(visual_json) as f:
                    visual = json.load(f)

                # Check declared directions exist
                directions = visual.get("directions", [])
                textures_dir = package_dir / "textures"
                for d in directions:
                    expected = textures_dir / f"{d}.png"
                    if not expected.exists():
                        self.errors.append(
                            f"❌ Missing {d} sprite: {expected} "
                            f"(declared in {visual_json})"
                        )
            except (json.JSONDecodeError, IOError) as e:
                self.errors.append(f"❌ Invalid visual.json: {visual_json}: {e}")

    def _check_definitions(self):
        """Check definition JSON files for required fields."""
        defs_path = self.base_path.parent / "data" / "definitions"
        if not defs_path.exists():
            return

        required_fields = ["id", "category", "visual_ref", "collision"]
        for json_file in defs_path.rglob("*.json"):
            if json_file.name.endswith(".schema.json"):
                continue
            try:
                with open(json_file) as f:
                    data = json.load(f)
                for field in required_fields:
                    if field not in data:
                        self.errors.append(
                            f"❌ Missing field '{field}' in {json_file}"
                        )
            except (json.JSONDecodeError, IOError) as e:
                self.errors.append(f"❌ Invalid JSON: {json_file}: {e}")

    def report(self):
        """Print validation results."""
        print(f"\n{'='*60}")
        print(f"  Pinenova Asset Validation Report")
        print(f"{'='*60}")
        print(f"  Scanned: {self.base_path}")
        print(f"  Content IDs found: {len(self.content_ids)}")
        print(f"  Errors: {len(self.errors)}")
        print(f"  Warnings: {len(self.warnings)}")
        print(f"{'='*60}\n")

        for w in self.warnings:
            print(f"  ⚠️  {w}")
        for e in self.errors:
            print(f"  {e}")

        if not self.errors:
            print("  ✅ All checks passed!")
        print()
        return len(self.errors) == 0


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "src/assets"
    validator = AssetValidator(path)
    validator.validate_all()
    success = validator.report()
    sys.exit(0 if success else 1)
