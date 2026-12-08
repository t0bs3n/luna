#!/usr/bin/env python3
"""Regenerate Luna's images in src/ from the art masters. Needed only when the art changes.

    pip install -r tools/art/requirements.txt
    python3 tools/art/make_art.py path/to/art-masters      # folder with chamber_*, scene_*, pole_*, falcon_master PNGs

The masters (about 70 MB of PNG) are not kept in git; download luna-art-masters.zip from the
GitHub release. To change one picture, replace that master and run this script, then
`python3 tools/build.py` and the tests.

The four scripts next to this one do the actual work and are kept as they were used for 1.12:
  process_assets_v2.py  chamber and scene backgrounds, the falcon, the sixteen head medallions
  make_assets.py        the storybook material: paper, ink frame, painted washes, card paper and frame
  make_portraits.py     the sixteen trading-card portraits
  make_icons.py         app icons and favicon
This driver runs them in a scratch folder laid out the way they expect, then encodes the results
for delivery (JPEG quality 72, 256-colour PNG) and writes them into src/.
"""
import glob, io, os, shutil, subprocess, sys, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(ROOT, "src")


def deliver(src, dst, maxpx=None):
    """Encode one image the way the game ships it (same rules as the 1.12 build)."""
    ext = os.path.splitext(src)[1].lower()
    raw = open(src, "rb").read()
    im = Image.open(io.BytesIO(raw))
    buf = io.BytesIO()
    if maxpx:
        if max(im.size) > maxpx:
            im.thumbnail((maxpx, maxpx), Image.LANCZOS)
        if ext in (".jpg", ".jpeg"):
            im.convert("RGB").save(buf, "JPEG", quality=84, optimize=True)
        else:
            im.convert("RGBA").quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(buf, "PNG", optimize=True)
        data = buf.getvalue()
    else:
        if ext in (".jpg", ".jpeg"):
            im.convert("RGB").save(buf, "JPEG", quality=72, optimize=True, progressive=True)
        else:
            im.convert("RGBA").quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(buf, "PNG", optimize=True)
        data = buf.getvalue() if len(buf.getvalue()) < len(raw) else raw
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "wb") as f:
        f.write(data)


def run(script, cwd, *args):
    subprocess.run([sys.executable, os.path.join(HERE, script)] + list(args), cwd=cwd, check=True)


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        sys.exit(__doc__)
    masters = os.path.abspath(sys.argv[1])
    tmp = tempfile.mkdtemp(prefix="luna-art-")
    try:
        work = os.path.join(tmp, "source")                  # the layout the scripts were written for
        for d in ("assets/ui", "assets/sb", "art-source", "cards"):
            os.makedirs(os.path.join(work, d))
        os.makedirs(os.path.join(tmp, "app", "r", "heads"))
        os.symlink(masters, os.path.join(work, "art-source", "v2"))
        run("process_assets_v2.py", work)
        run("make_assets.py", work)
        run("make_portraits.py", work, os.path.join(work, "art-source"), os.path.join(work, "cards"))
        run("make_icons.py", work, os.path.join(masters, "falcon_master.png"))
        A, S = os.path.join(work, "assets"), os.path.join(SRC, "assets")
        for f in glob.glob(os.path.join(A, "chamber_*.jpg")) + glob.glob(os.path.join(A, "scene_*.jpg")) + [os.path.join(A, "falcon_master.png")]:
            deliver(f, os.path.join(S, os.path.basename(f)))
        for f in glob.glob(os.path.join(A, "ui", "head_pole_*.png")):
            deliver(f, os.path.join(S, "ui", os.path.basename(f)), maxpx=320)
            shutil.copy(f, os.path.join(SRC, "r", "heads", os.path.basename(f)))
        for n in os.listdir(os.path.join(S, "sb")):                # only the material the game uses
            deliver(os.path.join(A, "sb", n), os.path.join(S, "sb", n))
        for n in ("card_paper.jpg", "card_frame.png", "card_wash.png", "divider.png"):
            shutil.copy(os.path.join(A, "sb", n), os.path.join(SRC, "cards", n))
        for n in ("paper.jpg", "inkframe.png", "divider.png"):
            shutil.copy(os.path.join(A, "sb", n), os.path.join(SRC, "r", n))
        for f in glob.glob(os.path.join(work, "cards", "portrait_*.png")):
            shutil.copy(f, os.path.join(SRC, "cards", os.path.basename(f)))
        for f in glob.glob(os.path.join(tmp, "app", "icons", "*.png")):
            shutil.copy(f, os.path.join(SRC, "icons", os.path.basename(f)))
        shutil.copy(os.path.join(tmp, "app", "favicon.ico"), os.path.join(SRC, "favicon.ico"))
        print("art written to src/. Next: python3 tools/build.py, then the tests.")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
