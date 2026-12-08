"""App icons and favicon for Luna 1.12 from the v2 falcon (storybook look: cream paper, a gold watercolour wash,
the falcon's head and shoulders). Writes ../app/icons/icon-512.png, icon-192.png, icon-180.png (apple-touch, opaque)
and ../app/favicon.ico (16, 32, 48, 64; head only, so it stays legible in a browser tab).
Run from source/: python3 tools/make_icons.py [path to falcon_master.png]
Run by tools/art/make_art.py with the falcon master as argument. Needs Pillow, numpy."""
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
cands = [sys.argv[1]] if len(sys.argv) > 1 else [os.path.join("art-source", "v2", "falcon_master.png"),
                                                   os.path.join("..", "..", "source", "art-source", "v2", "falcon_master.png")]
src = next(p for p in cands if os.path.exists(p))
falcon = Image.open(src).convert("RGBA")
a = np.array(falcon)[..., 3]; ys, xs = np.nonzero(a > 40)
bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max(); bw, bh = bx1 - bx0, by1 - by0
cx = (bx0 + bx1) / 2
paper = Image.open(os.path.join("assets", "sb", "paper.jpg")).convert("RGB")
wash = Image.open(os.path.join("assets", "sb", "card_wash.png")).convert("RGBA")
GOLD, INK = (201, 150, 62), (74, 58, 40)

def background(S, rounded=False):
    bg = Image.new("RGB", (S, S))
    t = paper.resize((S, S)) if S <= paper.width else paper
    for x in range(0, S, t.width):
        for y in range(0, S, t.height): bg.paste(t, (x, y))
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    d = np.hypot((xx - S / 2) / (S / 2), (yy - S / 2) / (S / 2))
    edge = np.clip((d - 0.75) / 0.6, 0, 1)[..., None] * 0.22                  # warm deckled edge
    arr = np.array(bg).astype(np.float32) * (1 - edge) + np.array([196, 160, 104], np.float32) * edge
    bg = Image.fromarray(arr.clip(0, 255).astype(np.uint8)).convert("RGBA")
    w = np.array(wash.resize((int(S * 0.86), int(S * 0.86 * wash.height / wash.width)), Image.LANCZOS)).astype(np.float32)
    w[..., :3] = GOLD; w[..., 3] *= 0.85
    wi = Image.fromarray(w.astype(np.uint8), "RGBA")
    bg.alpha_composite(wi, ((S - wi.width) // 2, int(S * 0.06)))
    return bg

def bust(S, head_only=False):
    """Square crop of the falcon from the top of the figure: head and shoulders, or the head alone."""
    side = bh * (0.36 if head_only else 0.58)
    x0, y0 = cx - side / 2, by0 - side * (0.04 if head_only else 0.02)
    crop = falcon.crop((int(x0), int(y0), int(x0 + side), int(y0 + side)))
    return crop.resize((S, S), Image.LANCZOS)

def app_icon(S):
    R = 1024
    im = background(R)
    b = bust(int(R * 0.92)); ba = np.array(b); shd = np.zeros_like(ba); shd[..., :3] = (40, 28, 14); shd[..., 3] = (ba[..., 3] * 0.35).astype(np.uint8); sh = Image.fromarray(shd, 'RGBA')
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    ox, oy = (R - b.width) // 2, R - b.height + int(R * 0.02)                  # the bust rises from the bottom edge
    im.alpha_composite(sh, (ox + 6, oy + 12)); im.alpha_composite(b, (ox, oy))
    return im.convert("RGB").resize((S, S), Image.LANCZOS)

def fav(S):
    R = 256
    im = Image.new("RGBA", (R, R), (0, 0, 0, 0))
    m = Image.new("L", (R, R), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, R - 1, R - 1), radius=56, fill=255)
    bg = background(R); bg.putalpha(m); im.alpha_composite(bg)
    b = bust(int(R * 1.0), head_only=True); im.alpha_composite(b, (0, int(R * 0.04)))
    im.putalpha(Image.fromarray(np.minimum(np.array(im)[..., 3], np.array(m))))
    return im.resize((S, S), Image.LANCZOS)

os.makedirs(os.path.join("..", "app", "icons"), exist_ok=True)
for S in (512, 192, 180):
    ic = app_icon(S); q = ic.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(os.path.join("..", "app", "icons", "icon-%d.png" % S), optimize=True)
fav(256).save(os.path.join("..", "app", "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print("icons from", src)
