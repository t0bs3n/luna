#!/usr/bin/env python3
"""Tests for server/collect.php against a real MySQL or MariaDB.

    LUNA_DB_HOST=127.0.0.1 LUNA_DB_NAME=luna_test LUNA_DB_USER=luna LUNA_DB_PASS=... python3 tests/collector/test_collector.py

Starts `php -S` on the collector with a test ingest key, creates the table from server/schema.sql,
and checks every answer the game relies on (2xx accepted, 4xx final, 5xx retry later)."""
import json, os, subprocess, sys, tempfile, time, urllib.error, urllib.request, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEY = "test-ingest-key-" + uuid.uuid4().hex
PORT = int(os.environ.get("LUNA_TEST_PORT", "8971"))
URL = "http://127.0.0.1:%d/collect.php" % PORT
DB = {k: os.environ[k] for k in ("LUNA_DB_HOST", "LUNA_DB_NAME", "LUNA_DB_USER", "LUNA_DB_PASS")}


def sql(q):
    return subprocess.run(["mysql", "-h", DB["LUNA_DB_HOST"], "-u", DB["LUNA_DB_USER"], "-p" + DB["LUNA_DB_PASS"], DB["LUNA_DB_NAME"], "-N", "-e", q],
                          capture_output=True, text=True, check=True).stdout.strip()


def call(method="POST", body=None, key=KEY, raw=None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    q = "" if key is None else "?k=" + key
    req = urllib.request.Request(URL + q, data=data, method=method, headers={"Content-Type": "text/plain;charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def record(**over):
    r = {"id": uuid.uuid4().hex, "timestamp": "2026-12-08T10:00:00.000Z", "app_version": "luna-1.12",
         "consent": {"agreed": True, "ts": "2026-12-08T09:58:00.000Z"}, "profile": {"age": "18-24", "play": ["Strategy (Civ, StarCraft)", "Other"], "pref": []},
         "responses": [{"trial": i, "choice": 0, "latency_ms": 1200} for i in range(10)],
         "totals": {"Scholar": 2}, "coreTotals": {"Scholar": 2}, "primary": "Scholar", "secondary": "Healer",
         "dimensions": [{"dimension": "learning", "dominant": "Scholar"}], "summary": {"reading": "x", "teammates": ["Explorer", "Tank"]}}
    r.update(over)
    return r


def main():
    with open(os.path.join(ROOT, "server", "schema.sql")) as f:
        sql("DROP TABLE IF EXISTS runs; " + f.read())
    env = dict(os.environ, LUNA_INGEST_KEY=KEY, LUNA_MAX_PER_MINUTE="40", TMPDIR=tempfile.mkdtemp())   # fresh rate counter
    srv = subprocess.Popen(["php", "-S", "127.0.0.1:%d" % PORT, "-t", os.path.join(ROOT, "server")], env=env,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    fails = []
    def check(name, got, want):
        ok = got == want
        print(("ok   " if ok else "FAIL ") + name + ("" if ok else "  got %r, want %r" % (got, want)))
        if not ok:
            fails.append(name)
    try:
        time.sleep(1)
        check("GET says live", call("GET"), (200, "luna collector is live"))
        check("OPTIONS preflight", call("OPTIONS")[0], 204)
        check("wrong key is refused (final)", call(body=record(), key="nope"), (403, "err: key"))
        check("missing key is refused (final)", call(body=record(), key=None), (403, "err: key"))
        check("no consent is refused (final)", call(body=record(consent={"agreed": False})), (403, "err: consent"))
        check("unknown primary is refused", call(body=record(primary="Wizard")), (400, "err: shape"))
        check("unknown secondary is refused", call(body=record(secondary="<b>x</b>")), (400, "err: shape"))
        check("responses not a list", call(body=record(responses="1,2,3")), (400, "err: shape"))
        check("too many responses", call(body=record(responses=[{}] * 21)), (400, "err: shape"))
        check("not JSON", call(raw=b"hello"), (400, "err: json"))
        check("JSON nested too deep", call(raw=(b"[" * 40) + (b"]" * 40)), (400, "err: json"))
        check("empty body", call(raw=b""), (400, "err: size"))
        check("over 128 KB", call(raw=b"{" + b" " * 140000 + b"}"), (400, "err: size"))
        check("PUT not allowed", call("PUT", body=record())[0], 405)
        check("no row from any refused call", sql("SELECT COUNT(*) FROM runs"), "0")
        good = record()
        check("a real run is stored", call(body=good), (200, "ok"))
        check("re-sent run is a no-op", call(body=good), (200, "ok"))
        check("exactly one row for it", sql("SELECT COUNT(*) FROM runs WHERE client_id='%s'" % good["id"]), "1")
        row = sql("SELECT app_version, primary_pole, secondary_pole, age_band, play, learning, consent_agreed, JSON_LENGTH(responses) FROM runs WHERE client_id='%s'" % good["id"]).split("\t")
        check("fields land in the right columns", row, ["luna-1.12", "Scholar", "Healer", "18-24", "Strategy (Civ, StarCraft); Other", "Scholar", "1", "10"])
        legacy = record(id="", app_version="luna-1.0", coreTotals=None, secondary="", event="luna-pilot")
        legacy.pop("coreTotals")
        check("a luna-1.0 record still goes in", call(body=legacy), (200, "ok"))
        check("its core_totals stays NULL", sql("SELECT COUNT(*) FROM runs WHERE app_version='luna-1.0' AND core_totals IS NULL"), "1")
        odd = record(profile={"age": ["x"], "play": [{"a": 1}, "Other"]}, dimensions=[{"dimension": ["x"]}, "y"], summary="<script>")
        check("odd field types are tolerated, not trusted", call(body=odd), (200, "ok"))
        check("nothing identifying is stored", sql("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_NAME='runs' AND COLUMN_NAME REGEXP 'ip|agent|cookie|mail|user'"), "0")
        codes = [call(body=record())[0] for _ in range(45)]
        check("a flood gets 503 (devices retry later)", 503 in codes and all(c in (200, 503) for c in codes), True)
    finally:
        srv.terminate()
    # a server without configuration answers 503, so devices keep their runs
    bare = {k: v for k, v in os.environ.items() if not k.startswith("LUNA_")}
    srv = subprocess.Popen(["php", "-S", "127.0.0.1:%d" % PORT, "-t", os.path.join(ROOT, "server")], env=bare,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        check("unconfigured server says retry later", call(body=record()), (503, "err: config"))
    finally:
        srv.terminate()
    print("\n%d failed" % len(fails) if fails else "\nall collector checks passed")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
