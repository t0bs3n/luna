#!/usr/bin/env python3
"""The sixteen metaframe Style symbols for Luna, from metagame's icon set (6 December 2026).

    python3 tools/art/make_symbols.py path/to/metaframe-icons/rot/png-1024

Takes the framed red originals, recolours them to Luna's palette (gold for the Personal Mastery
styles, blue for the Team Synergy styles, the colours of the dimension names and charts), scales
them to 96 px and writes src/mf/symbol_<pole>.png. Recolouring keeps every pixel's alpha and only
replaces the single colour, so the shapes are exactly metagame's.

The symbols are metagame's design, used in Luna with permission and recoloured with its agreement.
They are not covered by the content licence (see LICENSE-CONTENT.md). Needs Pillow and numpy."""
import os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "src", "mf")
PM = {"Learning", "Deciding", "Creating", "Contributing"}
GOLD, BLUE = (0x8C, 0x65, 0x26), (0x4F, 0x74, 0xA6)
SPRITE = {"Scholar": "pole_01_scholar", "Explorer": "pole_02_explorer", "Analyst": "pole_03_analyst", "Intuitionist": "pole_04_intuitionist",
          "Visionary": "pole_05_visionary", "Executor": "pole_06_executor", "Generalist": "pole_07_generalist", "Specialist": "pole_08_specialist",
          "Healer": "pole_09_healer", "Tank": "pole_10_tank", "Bard": "pole_11_bard", "Lore Keeper": "pole_12_lorekeeper",
          "Settler": "pole_13_settler", "Scout": "pole_14_scout", "Enabler": "pole_15_enabler", "Shotcaller": "pole_16_shotcaller"}


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        sys.exit(__doc__)
    os.makedirs(OUT, exist_ok=True)
    done = 0
    for f in sorted(os.listdir(sys.argv[1])):
        m = re.match(r"^\d\d-([A-Za-z]+)-([A-Za-z-]+)\.png$", f)      # framed variants only ("-ohne-Rahmen" is for under 32 px)
        if not m or f.endswith("-ohne-Rahmen.png"):
            continue
        dim, style = m.group(1), m.group(2).replace("-", " ")
        a = np.array(Image.open(os.path.join(sys.argv[1], f)).convert("RGBA"))
        a[..., :3] = GOLD if dim in PM else BLUE
        im = Image.fromarray(a, "RGBA").resize((96, 96), Image.LANCZOS)    # 32 px on screen, sharp up to 3x displays
        im = im.quantize(32, method=Image.Quantize.FASTOCTREE)           # one colour plus its edge alphas
        im.save(os.path.join(OUT, "symbol_%s.png" % SPRITE[style]), optimize=True)
        done += 1
    assert done == 16, "expected 16 framed symbols, found %d" % done
    print("16 symbols written to src/mf/")


if __name__ == "__main__":
    main()
