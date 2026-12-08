#!/usr/bin/env python3
"""Backgrounds, falcon and head medallions for luna-1.12 (run by tools/art/make_art.py).
Reads the v2 masters in art-source/v2/ (made with an AI image tool: transparent PNG characters,
no watermark), so no grey keying and no inpainting are needed. Writes into assets/ here:
  chamber_* / scene_*  -> assets/*.jpg (1300 px wide, q86)
  falcon_master        -> assets/falcon_master.png (cropped to the figure, 820 px high)
  pole_NN_*            -> assets/ui/head_pole_NN_*.png (360 px medallion) and ../app/r/heads/
Poles without a v2 master keep their 1.11 medallion. Needs only Pillow and numpy."""
import os, glob
from PIL import Image
V2 = next((d for d in (os.path.join("art-source", "v2"), os.path.join("..", "..", "source", "art-source", "v2")) if os.path.isdir(d)), os.path.join("art-source", "v2"))
A = "assets"; UI = os.path.join(A, "ui"); RH = os.path.join("..", "app", "r", "heads")
def crop_alpha(im):
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
done = {"bg": 0, "poles": []}
for p in sorted(glob.glob(os.path.join(V2, "chamber_*.png")) + glob.glob(os.path.join(V2, "scene_*.png"))):
    im = Image.open(p).convert("RGB"); w, h = im.size
    im = im.resize((1300, round(h * 1300 / w)), Image.LANCZOS)
    im.save(os.path.join(A, os.path.splitext(os.path.basename(p))[0] + ".jpg"), quality=86); done["bg"] += 1
f = os.path.join(V2, "falcon_master.png")
if os.path.exists(f):
    im = crop_alpha(Image.open(f).convert("RGBA"))
    im.resize((round(im.width * 820 / im.height), 820), Image.LANCZOS).save(os.path.join(A, "falcon_master.png"))
for p in sorted(glob.glob(os.path.join(V2, "pole_*.png"))):
    im = crop_alpha(Image.open(p).convert("RGBA"))
    side = int(max(im.size) * 1.14); sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2), im)
    sq = sq.resize((360, 360), Image.LANCZOS); nm = "head_" + os.path.splitext(os.path.basename(p))[0] + ".png"
    sq.save(os.path.join(UI, nm)); sq.save(os.path.join(RH, nm)); done["poles"].append(nm[10:12])
print("v2 backgrounds:", done["bg"], "| v2 medallions:", ",".join(done["poles"]) or "none")
