#!/usr/bin/env python3
"""Build Luna from src/ into dist/.

    python3 tools/build.py                 # collector off: safe for tests, demos and GitHub Pages
    LUNA_ENDPOINT=https://.../collect.php?k=KEY python3 tools/build.py   # collector on (deploy only)

What it does
  * index.html: inlines every stylesheet, script, image, font and video, so the game is one file that
    works offline on a festival iPad. The card portraits (cards/) stay
    separate files that are fetched after load.
  * r/index.html (the take-home page): inlines its stylesheet and scripts; its images stay files.
  * Copies the service worker, manifest, icons and favicon.
  * Checks the archetype catalogue in data/ against the literals in the game (drift check).

The build needs nothing beyond Python 3. Images are stored in src/assets already encoded for
delivery, so the build only base64-encodes them and is byte-for-byte reproducible.

Configuration, all optional, read from the environment:
  LUNA_ENDPOINT      collector URL including ?k=<ingest key>; empty (default) switches the collector off
  LUNA_RESULT_URL    absolute URL of the take-home page for the QR code; default: r/ next to the game
  LUNA_OPERATOR_PIN  PIN for the hidden export of runs stored on a device; default: export disabled
  LUNA_DEMO          1 adds a small banner saying nothing is recorded (the public demo; needs the collector off)
  LUNA_OUT           output folder, default dist
"""
import base64, glob, hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, os.environ.get("LUNA_OUT", "dist"))
MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4"}


def read(rel):
    with open(os.path.join(SRC, rel), encoding="utf-8") as f:
        return f.read()


def data_uri(rel):
    p = os.path.join(SRC, "assets", rel)
    with open(p, "rb") as f:
        return "data:%s;base64,%s" % (MIME[os.path.splitext(p)[1].lower()], base64.b64encode(f.read()).decode())


def assemble(page_rel):
    """Replace <link rel=stylesheet href=X/> and <script src=X></script> by the file's content."""
    base = os.path.dirname(page_rel)
    t = read(page_rel)

    def css(m):
        return "<style>" + read(os.path.normpath(os.path.join(base, m.group(1)))) + "</style>"

    def js(m):
        return "<script>" + read(os.path.normpath(os.path.join(base, m.group(1)))) + "</script>"

    t = re.sub(r'<link rel="stylesheet" href="([^"]+)"/>', css, t)
    t = re.sub(r'<script src="([^"]+)"></script>', js, t)
    return t


# ---- drift check: the archetype names and readings in the game must match the catalogue ----------
# data/archetype_titles.json and data/archetype_readings.json are generated from the metaframe
# catalogue. Typography (curly quotes) and the instrument's US spelling are normalised away.
_REGISTER = [("organised", "organized"), ("organisation", "organization"), ("summarise", "summarize"),
             ("recognise", "recognize"), ("analyse", "analyze"), ("behaviour", "behavior"),
             ("colour", "color"), ("counsellor", "counselor")]


def _norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("—", "-").replace("–", "-").lower()
    for br, us in _REGISTER:
        s = s.replace(br, us)
    return " ".join(s.split())


def _literal(name, text):
    m = re.search(r"const %s\s*=\s*(\{.*?\})\s*;\s*\n" % name, text, re.S)
    if not m:
        sys.exit("drift check: no %s literal found" % name)
    return json.loads(m.group(1))


def drift_check(text):
    problems = []
    for lit, fn, key in (("ARCH", "archetype_titles.json", "titles"), ("ARCHDESC", "archetype_readings.json", "readings")):
        with open(os.path.join(ROOT, "data", fn), encoding="utf-8") as f:
            ref = json.load(f)[key]
        app = _literal(lit, text)
        if set(ref) != set(app):
            problems.append("%s: key sets differ" % lit)
        problems += ["%s[%r]: %r vs %r" % (lit, k, ref[k], app[k]) for k in sorted(set(ref) & set(app)) if _norm(ref[k]) != _norm(app[k])]
    if problems:
        print("ABORT: the game and data/ disagree on %d archetype text(s):" % len(problems))
        for p in problems[:20]:
            print("  " + p)
        sys.exit(3)
    print("drift check: the game agrees with data/ on all archetype names and readings")


# ---- configuration -----------------------------------------------------------------------------------
def configure(t):
    """Fill in js/config.js from the environment and open the CSP for the collector's origin only."""
    endpoint = os.environ.get("LUNA_ENDPOINT", "").strip()
    result_url = os.environ.get("LUNA_RESULT_URL", "").strip()
    pin = os.environ.get("LUNA_OPERATOR_PIN", "").strip()
    for name, val in (("LUNA_ENDPOINT", endpoint), ("LUNA_RESULT_URL", result_url)):
        if val and not re.match(r"^https://[A-Za-z0-9.-]+(:[0-9]+)?(/[^\s\"'<>]*)?$", val):
            sys.exit("%s must be an https URL" % name)
    if pin and not re.match(r"^[0-9]{4,12}$", pin):
        sys.exit("LUNA_OPERATOR_PIN must be 4 to 12 digits")

    def setconst(t, name, js_value):
        t, n = re.subn(r"^const %s=[^\n]*" % name, lambda m: "const %s=%s;" % (name, js_value), t, count=1, flags=re.M)
        assert n == 1, name + " not found in js/config.js"
        return t

    if endpoint:
        t = setconst(t, "CLOUD_ENDPOINT", json.dumps(endpoint))
        origin = re.match(r"^https://[^/]+", endpoint).group(0)
        assert t.count("connect-src 'self';") == 1
        t = t.replace("connect-src 'self';", "connect-src 'self' %s;" % origin)
    if result_url:
        t = setconst(t, "RESULT_URL", json.dumps(result_url if result_url.endswith("/") else result_url + "/"))
    if pin:
        t = setconst(t, "OPERATOR_PIN", json.dumps(pin))
    if os.environ.get("LUNA_DEMO") == "1":
        if endpoint:
            sys.exit("LUNA_DEMO needs the collector off: a demo must not send anything")
        t, n = re.subn(r"<body[^>]*>", lambda m: m.group(0) + DEMO_BANNER[len("<body>"):], t, count=1)
        assert n == 1
    return t


DEMO_BANNER = ('<body>\n<div role="note" style="position:fixed;z-index:9999;left:50%;bottom:6px;transform:translateX(-50%);'
               'background:rgba(40,28,14,.82);color:#f6ecd2;font:13px/1.3 Georgia,serif;padding:5px 12px;border-radius:12px;'
               'pointer-events:none;text-align:center;max-width:92vw">Demo copy: nothing you choose here is sent or stored.</div>')


# ---- the game ----------------------------------------------------------------------------------------
STATIC = ["falcon_master.png", "ui/logo_meta.png", "ui/logo_uia.png", "intro_scene_hub.mp4",
          "fonts/alegreya-latin-wght-normal.woff2", "fonts/alegreya-latin-wght-italic.woff2",
          "fonts/alegreya-sc-latin-500-normal.woff2", "fonts/alegreya-sc-latin-700-normal.woff2",
          "sb/paper.jpg", "sb/inkframe.png", "sb/wash_gold.png", "sb/wash_stone.png", "sb/wash_stroke.png",
          "sb/divider.png", "sb/card_paper.jpg", "sb/card_frame.png", "sb/card_wash.png"]


def build_game():
    t = assemble("index.html")
    drift_check(t)
    t = configure(t)
    # images chosen at run time come from maps injected below
    for old, new in (("`url(assets/${D.img}.jpg)`", "`url(${CHAMBERS[D.img]})`"),
                     ("`url(assets/${bg}.jpg)`", "`url(${SCENES[bg]})`"),
                     ("`assets/ui/head_${SPRITE[p]}.png`", "HEADS[SPRITE[p]]"),
                     ("`mf/symbol_${SPRITE[p]}.png`", "SYMBOLS[SPRITE[p]]")):
        assert old in t, "dynamic image lookup not found: " + old
        t = t.replace(old, new)
    for rel in STATIC:
        t = t.replace("assets/" + rel, data_uri(rel))
    name = lambda f: os.path.splitext(os.path.basename(f))[0]
    needed = set(re.findall(r'img:"(chamber_[a-z0-9_]+)"', t))
    chambers = {name(f): data_uri(os.path.basename(f)) for f in sorted(glob.glob(os.path.join(SRC, "assets", "chamber_*.jpg"))) if name(f) in needed}
    scenes = {name(f): data_uri(os.path.basename(f)) for f in sorted(glob.glob(os.path.join(SRC, "assets", "scene_*.jpg")))}
    heads = {name(f)[5:]: data_uri("ui/" + os.path.basename(f)) for f in sorted(glob.glob(os.path.join(SRC, "assets", "ui", "head_pole_*.png")))}
    symbols = {name(f)[7:]: "data:image/png;base64," + base64.b64encode(open(f, "rb").read()).decode() for f in sorted(glob.glob(os.path.join(SRC, "mf", "symbol_pole_*.png")))}
    assert len(chambers) == len(needed) >= 10 and len(scenes) >= 5 and len(heads) == 16 and len(symbols) == 16
    js_map = lambda d: "{" + ",".join('"%s":"%s"' % kv for kv in d.items()) + "}"
    t = t.replace("<script>\n", "<script>\nconst CHAMBERS=%s;\nconst SCENES=%s;\nconst HEADS=%s;\nconst SYMBOLS=%s;\n" % (js_map(chambers), js_map(scenes), js_map(heads), js_map(symbols)), 1)
    left = re.findall(r"assets/", t)
    assert not left, "unresolved asset references: %d" % len(left)
    assert "—" not in t, "an em dash slipped into the game"
    return t


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "r"))
    game = build_game()
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(game)
    takehome = assemble("r/index.html")
    assert "—" not in takehome, "an em dash slipped into the take-home page"
    with open(os.path.join(OUT, "r", "index.html"), "w", encoding="utf-8") as f:
        f.write(takehome)
    for d in ("cards", "icons", "mf"):
        shutil.copytree(os.path.join(SRC, d), os.path.join(OUT, d))
    for f in ("sw.js", "manifest.webmanifest", "favicon.ico"):
        shutil.copy(os.path.join(SRC, f), OUT)
    for f in os.listdir(os.path.join(SRC, "r")):
        p = os.path.join(SRC, "r", f)
        if f == "index.html" or f.endswith((".js", ".css")):
            continue
        (shutil.copytree if os.path.isdir(p) else shutil.copy)(p, os.path.join(OUT, "r", f))
    # every build gets its own cache name, so a device that has the app stored picks up any new build
    h = hashlib.sha256()
    for d, _, fs in sorted(os.walk(OUT)):
        for f in sorted(fs):
            if f != "sw.js":
                with open(os.path.join(d, f), "rb") as fh:
                    h.update(os.path.relpath(os.path.join(d, f), OUT).encode() + b"\0" + fh.read())
    swp = os.path.join(OUT, "sw.js")
    with open(swp, encoding="utf-8") as f:
        sw = f.read()
    sw, n = re.subn(r'const CACHE = "(mtoc-[^"]+)";', lambda m: 'const CACHE = "%s-%s";' % (m.group(1), h.hexdigest()[:10]), sw, count=1)
    assert n == 1, "cache name not found in sw.js"
    with open(swp, "w", encoding="utf-8") as f:
        f.write(sw)
    on = bool(os.environ.get("LUNA_ENDPOINT"))
    print("built %s: index.html %d bytes, collector %s" % (os.path.relpath(OUT, ROOT), os.path.getsize(os.path.join(OUT, "index.html")), "ON" if on else "off"))


if __name__ == "__main__":
    main()
