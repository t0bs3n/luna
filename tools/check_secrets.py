#!/usr/bin/env python3
"""Refuse to let credentials into the repository. Run by CI on every push; run it yourself before a commit:
    python3 tools/check_secrets.py
Checks every tracked text file for
  * a collector URL with a real ingest key (?k= followed by a long token),
  * a filled-in DB_PASS or INGEST_KEY definition (placeholders such as YOUR_... are fine),
  * private keys,
  * any token whose SHA-256 matches a credential that was once live (kept as hashes only)."""
import hashlib, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RETIRED = {   # SHA-256 of credentials used by luna-1.11; rotate them, and never let them back in
    "8b939653ca0d371f0e909326a83c6da2272fa78abde7981c2ace9fef61b61ff4",
    "4a2c81279ead26a0cad931624ea03c4106d36e708b3bd7bcb819e34df1a9d980",
}
PATTERNS = [
    (re.compile(r"collect\.php\?k=(?!KEY\b|YOUR|TESTKEY|\$\{|<)[A-Za-z0-9_-]{16,}"), "collector URL with a real-looking ingest key"),
    (re.compile(r"define\(\s*'(?:DB_PASS|INGEST_KEY)'\s*,\s*'(?!YOUR_)[^']+'"), "filled-in credential in a PHP config"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"), "private key"),
]
TOKEN = re.compile(r"[A-Za-z0-9_\-]{12,64}")


def files():
    try:
        out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    except Exception:
        out = [os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(ROOT) if "/." not in d and "node_modules" not in d for f in fs]
    return [f for f in out if f and not f.startswith(("dist/", "node_modules/"))]


def main():
    bad = []
    for rel in files():
        p = os.path.join(ROOT, rel)
        try:
            with open(p, encoding="utf-8") as f:
                text = f.read()
        except (UnicodeDecodeError, IsADirectoryError, FileNotFoundError):
            continue                                   # binary files: images, fonts, video
        for rx, what in PATTERNS:
            if rel != "tools/check_secrets.py" and rx.search(text):
                bad.append("%s: %s" % (rel, what))
        for tok in set(TOKEN.findall(text)):
            if hashlib.sha256(tok.encode()).hexdigest() in RETIRED:
                bad.append("%s: contains a retired live credential" % rel)
    if bad:
        print("SECRETS FOUND, do not commit:\n  " + "\n  ".join(sorted(set(bad))))
        sys.exit(1)
    print("no secrets found in %d files" % len(files()))


if __name__ == "__main__":
    main()
