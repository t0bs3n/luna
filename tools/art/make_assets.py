"""Storybook watercolour material for Luna 1.12 (display only).
Writes into ./assets:
  paper.jpg        512 px tileable paper (cream, fibre grain, faint blooms)
  inkframe.png     border-image frame: wobbly sepia ink line 4 px inside the edge (8 px radius), faint wash bleed outside it
                   (slice 36, rendered at 12 px: border-image: url() 36 / 12px stretch)
  wash_gold.png, wash_blue.png, wash_stone.png   painted label washes for buttons (stretched 100% 100%)
  wash_stroke.png  long brush stroke (progress bar)
  divider.png      ink brush stroke with a small diamond
  card_paper.jpg   750 x 1050 card paper with darker deckled edge
  card_frame.png   750 x 1050 transparent ink frame for the trading card (double line, corner marks)
  card_wash.png    640 x 760 white-on-alpha wash blob, tinted per pole in the canvas
Run: python3 make_assets.py   (numpy, opencv-python, Pillow)"""
import os, math, numpy as np, cv2
from PIL import Image
OUT = os.path.join('assets', 'sb'); os.makedirs(OUT, exist_ok=True)   # run from source/: python3 tools/make_assets.py
rng = np.random.default_rng(7)
INK = (74, 58, 40)

def vnoise(h, w, cell, seed=None):
    r = np.random.default_rng(seed) if seed is not None else rng
    g = r.random((h // cell + 3, w // cell + 3)).astype(np.float32)
    return cv2.resize(g, ((w // cell + 3) * cell, (h // cell + 3) * cell), interpolation=cv2.INTER_CUBIC)[:h, :w]

def wrapblur(a, s):
    p = int(s * 4) + 2; b = np.pad(a, p, mode='wrap')
    return cv2.GaussianBlur(b, (0, 0), s)[p:-p, p:-p]

def smooth(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

# ---------------- paper (tileable)
def paper(n=512):
    base = np.array([247, 241, 227], np.float32)
    f = rng.standard_normal((n, n)).astype(np.float32)
    grain = wrapblur(f, 0.7) * 3.2 + wrapblur(rng.standard_normal((n, n)).astype(np.float32), 2.5) * 6
    fib = np.zeros((n, n), np.float32)
    for _ in range(260):                                   # short paper fibres
        x, y = rng.integers(0, n, 2); a = rng.random() * math.pi; L = rng.integers(6, 22)
        for t in range(L):
            xx = int(x + math.cos(a) * t) % n; yy = int(y + math.sin(a) * t) % n; fib[yy, xx] += 1
    fib = wrapblur(fib, 0.6) * 9
    bloom = wrapblur(rng.standard_normal((n, n)).astype(np.float32), 40); bloom = bloom / (np.abs(bloom).max() + 1e-6) * 5
    img = base[None, None, :] + (grain - fib + bloom)[..., None] * np.array([1, 1, 1.15], np.float32)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{OUT}/paper.jpg', quality=84, optimize=True, progressive=True)

# ---------------- wobbly rounded-rect path
def rrect_pts(x0, y0, x1, y1, r, step=1.0):
    pts = []
    def arc(cx, cy, a0, a1):
        n = max(4, int(abs(a1 - a0) * r / step))
        for k in range(n):
            a = a0 + (a1 - a0) * k / n; pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    def line(ax, ay, bx, by):
        n = max(2, int(math.hypot(bx - ax, by - ay) / step))
        for k in range(n): pts.append((ax + (bx - ax) * k / n, ay + (by - ay) * k / n))
    line(x0 + r, y0, x1 - r, y0); arc(x1 - r, y0 + r, -math.pi / 2, 0)
    line(x1, y0 + r, x1, y1 - r); arc(x1 - r, y1 - r, 0, math.pi / 2)
    line(x1 - r, y1, x0 + r, y1); arc(x0 + r, y1 - r, math.pi / 2, math.pi)
    line(x0, y1 - r, x0, y0 + r); arc(x0 + r, y0 + r, math.pi, 1.5 * math.pi)
    return np.array(pts, np.float32)

def wobble(pts, amp, freq_cells=40, seed=None):
    """Offset a closed path along its normals by a periodic noise (sum of sines), so start and end meet."""
    n = len(pts); r = np.random.default_rng(seed); t = np.arange(n) / n
    kmax = max(3, n // freq_cells)
    off = np.zeros(n, np.float32)
    for k in range(1, kmax + 1):
        off += r.standard_normal() / k ** 0.9 * np.sin(2 * np.pi * k * t + r.random() * 6.283)
    off = off / (np.abs(off).max() + 1e-6) * amp
    d = np.roll(pts, -1, 0) - np.roll(pts, 1, 0); nrm = np.stack([-d[:, 1], d[:, 0]], 1)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-6
    return pts + nrm * off[:, None]

def ink_stroke(canvas, pts, width, alpha, seed=None, closed=True, taper=False):
    """Draw a hand-inked polyline into a float alpha canvas: width and darkness vary along the line."""
    r = np.random.default_rng(seed); n = len(pts)
    wv = cv2.resize(r.random((1, n // 60 + 3)).astype(np.float32), (n, 1), interpolation=cv2.INTER_CUBIC)[0]
    av = cv2.resize(r.random((1, n // 30 + 3)).astype(np.float32), (n, 1), interpolation=cv2.INTER_CUBIC)[0]
    tmp = np.zeros_like(canvas)
    rng_end = n if closed else n - 1
    for k in range(rng_end):
        a = pts[k]; b = pts[(k + 1) % n]
        w = width * (0.7 + 0.6 * wv[k]); al = alpha * (0.55 + 0.45 * av[k])
        if taper: w *= math.sin(math.pi * (k + .5) / n) ** 0.6
        cv2.line(tmp, (int(a[0] * 4), int(a[1] * 4)), (int(b[0] * 4), int(b[1] * 4)), float(al), max(1, int(w * 4)), cv2.LINE_AA)
    canvas[:] = np.maximum(canvas, tmp)

def rgba(alpha, color):
    h, w = alpha.shape
    out = np.zeros((h, w, 4), np.uint8); out[..., :3] = color; out[..., 3] = np.clip(alpha * 255, 0, 255)
    return Image.fromarray(out, 'RGBA')

def hi(h, w): return np.zeros((h * 4, w * 4), np.float32)          # 4x supersampled canvas (coords given at 1x, shift 2)
def down(c): return cv2.resize(c, (c.shape[1] // 4, c.shape[0] // 4), interpolation=cv2.INTER_AREA)

# ---------------- ink frame for border-image (36 px slice at 3x of a 12 px border)
def inkframe():
    S = 132; c = hi(S, S)
    p = wobble(rrect_pts(12, 12, S - 12, S - 12, 22), 1.2, 30, seed=3)
    ink_stroke(c, p, 3.4, 0.95, seed=4)
    p2 = wobble(rrect_pts(15, 15, S - 15, S - 15, 19), 1.0, 25, seed=5)       # a second, fainter pass of the pen
    ink_stroke(c, p2, 1.6, 0.30, seed=6)
    a = down(c)
    # faint wash bleed outside the line
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    d = np.minimum(np.minimum(xx, S - 1 - xx), np.minimum(yy, S - 1 - yy))
    bleed = (1 - smooth((d - 2) / 9)) * 0.10 * (0.6 + 0.8 * vnoise(S, S, 9))
    col = np.zeros((S, S, 4), np.float32)
    col[..., :3] = np.array([200, 160, 90], np.float32)
    col[..., 3] = bleed
    ink = np.zeros((S, S, 4), np.float32); ink[..., :3] = INK; ink[..., 3] = a
    outa = ink[..., 3] + col[..., 3] * (1 - ink[..., 3])
    outc = (ink[..., :3] * ink[..., 3:] + col[..., :3] * col[..., 3:] * (1 - ink[..., 3:])) / (outa[..., None] + 1e-6)
    Image.fromarray(np.dstack([outc, outa * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/inkframe.png', optimize=True)

# ---------------- watercolour wash blob (colour constant, pigment in alpha)
def wash(w, h, color, pad, radius, name, seed, strength=0.78, edge=0.32):
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    qx = np.abs(xx - w / 2) - (w / 2 - pad - radius); qy = np.abs(yy - h / 2) - (h / 2 - pad - radius)
    sd = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - radius
    sd = sd + (vnoise(h, w, max(8, h // 3), seed) - .5) * pad * 0.9 + (vnoise(h, w, 6, seed + 1) - .5) * pad * 0.25
    inside = smooth((-sd + 0.8) / 1.6)
    rim = np.exp(-np.maximum(-sd, 0) / max(3.0, h * 0.06)) * edge                          # pigment pools at the edge
    gran = (vnoise(h, w, 2, seed + 2) - .5) * 0.10 + (vnoise(h, w, 14, seed + 3) - .5) * 0.22
    a = inside * np.clip(strength + rim + gran, 0, 1)
    rgba(a, color).save(f'{OUT}/{name}', optimize=True)

def stroke(w, h, color, name, seed):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    t = xx / w
    half = (h / 2 - 2) * (0.75 + 0.25 * np.sin(np.pi * t) ** 0.3) + (vnoise(h, w, 30, seed)[h // 2][None, :] - .5) * 3
    d = np.abs(yy - h / 2) - half
    inside = smooth((-d + .8) / 1.6)
    a = inside * np.clip(0.75 + np.exp(-np.maximum(-d, 0) / 2.5) * 0.3 + (vnoise(h, w, 3, seed + 1) - .5) * 0.15, 0, 1)
    a *= smooth(t / 0.02) * smooth((1 - t) / 0.06)
    rgba(a, color).save(f'{OUT}/{name}', optimize=True)

def divider():
    W, H = 480, 60; c = hi(H, W)
    xs = np.linspace(40, 440, 400); ys = H / 2 + np.sin(xs / 60) * 2.0
    pl = np.stack([xs[xs < 222], ys[xs < 222]], 1); pr = np.stack([xs[xs > 258], ys[xs > 258]], 1)
    ink_stroke(c, pl, 2.2, 0.85, seed=11, closed=False, taper=True)
    ink_stroke(c, pr, 2.2, 0.85, seed=12, closed=False, taper=True)
    dia = np.array([[240, H / 2 - 9], [249, H / 2], [240, H / 2 + 9], [231, H / 2]], np.float32)
    cv2.fillPoly(c, [(dia * 4).astype(np.int32)], 0.85, cv2.LINE_AA, 0)
    for x in (214, 266):
        cv2.circle(c, (x * 4, int(H / 2 * 4)), 8, 0.8, -1, cv2.LINE_AA)
    rgba(down(c), INK).save(f'{OUT}/divider.png', optimize=True)

# ---------------- trading card chrome
def card_paper():
    W, H = 750, 1050
    tile = np.array(Image.open(f'{OUT}/paper.jpg')).astype(np.float32)
    img = np.tile(tile, (3, 2, 1))[:H, :W]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy))
    edge = np.exp(-d / 26) * (0.55 + 0.6 * vnoise(H, W, 18))                          # darker deckled edge
    warm = np.array([196, 160, 104], np.float32)
    img = img * (1 - edge[..., None] * 0.35) + warm * (edge[..., None] * 0.35)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{OUT}/card_paper.jpg', quality=86, optimize=True, progressive=True)

def card_frame():
    W, H = 750, 1050; c = hi(H, W)
    ink_stroke(c, wobble(rrect_pts(22, 22, W - 22, H - 22, 26), 1.1, 50, seed=21), 3.0, 0.95, seed=22)
    ink_stroke(c, wobble(rrect_pts(36, 36, W - 36, H - 36, 16), 0.9, 50, seed=23), 1.4, 0.70, seed=24)
    for (x, y) in [(36, 36), (W - 36, 36), (36, H - 36), (W - 36, H - 36)]:              # corner diamonds
        dia = np.array([[x, y - 10], [x + 10, y], [x, y + 10], [x - 10, y]], np.float32)
        cv2.fillPoly(c, [(dia * 4).astype(np.int32)], 0.9, cv2.LINE_AA, 0)
    rgba(down(c), INK).save(f'{OUT}/card_frame.png', optimize=True)

def card_wash():
    W, H = 640, 760
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rr = np.hypot((xx - W / 2) / (W * 0.46), (yy - H * 0.52) / (H * 0.46))
    rr = rr + (vnoise(H, W, 140, 31) - .5) * 0.16 + (vnoise(H, W, 26, 32) - .5) * 0.06
    inside = smooth((1 - rr) / 0.03)
    rim = np.exp(-np.maximum(1 - rr, 0) / 0.05) * 0.35
    gran = (vnoise(H, W, 3, 33) - .5) * 0.10 + (vnoise(H, W, 40, 34) - .5) * 0.30
    a = inside * np.clip(0.42 + rim + gran, 0, 1)
    rgba(a, (255, 255, 255)).resize((320, 380), Image.LANCZOS).save(f'{OUT}/card_wash.png', optimize=True)   # soft anyway; drawn scaled up

paper(); inkframe(); divider()
wash(480, 140, (214, 168, 84), 14, 40, 'wash_gold.png', 41)
wash(480, 140, (112, 146, 190), 14, 40, 'wash_blue.png', 42)
wash(480, 140, (176, 164, 140), 14, 40, 'wash_stone.png', 43, strength=0.6)
stroke(600, 22, (200, 150, 70), 'wash_stroke.png', 44)
card_paper(); card_frame(); card_wash()
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f'{OUT}/{f}'))
