"""Card portraits: 600 x 800 transparent PNGs, one per pole, named portrait_<sprite>.png.
Each pole from its v2 cut-out in <art-source>/v2/ when it exists; otherwise cut out of the older grey-background
image in <art-source>/ as a stand-in (flood fill from the border, small sparkles dropped).
Usage: python3 make_portraits.py <art-source dir> <out dir>"""
import sys, os, glob, numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
W, H = 600, 800
def fit(im):
    a = np.array(im)[..., 3]; ys, xs = np.nonzero(a > 12)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    s = min((W - 40) / im.width, (H - 30) / im.height); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); c.alpha_composite(im, ((W - im.width) // 2, H - 14 - im.height)); return c
def cutout(path):
    rgb = np.array(Image.open(path).convert('RGB')).astype(np.int16)
    h, w = rgb.shape[:2]; bg = np.median(np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3)]), 0)
    near = (np.abs(rgb - bg).max(2) < 22).astype(np.uint8)
    mask = np.zeros((h + 2, w + 2), np.uint8); flood = near.copy()
    for (x, y) in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        cv2.floodFill(flood, mask, (x, y), 2)
    fg = (flood != 2).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); keep = np.zeros(n, bool); keep[big] = True
    # keep pieces that sit close to the body (weapons, effects held in hand), drop far-off sparkles
    near_body = cv2.dilate((lab == big).astype(np.uint8), np.ones((25, 25)))
    for i in range(1, n):
        if i != big and st[i, cv2.CC_STAT_AREA] > 60 and near_body[lab == i].any(): keep[i] = True
    fg = keep[lab].astype(np.float32)
    x, y, bw, bh = st[big, :4]                                       # trim wide effects to the body plus a margin
    clip = np.zeros_like(fg); clip[max(0, y - bh // 8):y + bh + bh // 8, max(0, x - bw // 4):x + bw + bw // 4] = 1
    fg *= clip
    fg = cv2.GaussianBlur(cv2.erode(fg, np.ones((2, 2))), (0, 0), 0.8)
    rgba = np.dstack([rgb.clip(0, 255).astype(np.uint8), (fg * 255).astype(np.uint8)])
    return Image.fromarray(rgba, 'RGBA')
# for every pole the v2 master wins; the older image is the stand-in only while no v2 master exists
names = sorted({os.path.basename(f) for d in (src, os.path.join(src, 'v2')) for f in glob.glob(os.path.join(d, 'pole_[01][0-9]_*.png'))})
files = [os.path.join(src, 'v2', n) if os.path.exists(os.path.join(src, 'v2', n)) else os.path.join(src, n) for n in names]
for f in files:
    name = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGBA') if '/v2/' in f else cutout(f)
    p = fit(im)
    if 'enabler' in name and os.sep + 'v2' + os.sep not in f: p = fit(p.crop((175, 470, 450, 786)))   # stand-in: the old Enabler's light swirls fill the sheet, keep the figure
    q = p.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    o = os.path.join(out, f'portrait_{name}.png'); q.save(o, optimize=True)
    print(name, os.path.getsize(o))
