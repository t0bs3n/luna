#!/usr/bin/env python3
"""Luna post-event data QA.

Validates an exported runs file against the framework:
  - every run has a valid primary/secondary pole (canonical names, never same-dimension opposites)
  - the primary|secondary pair exists in archetype_titles.json (224 combos)
  - all 8 per-dimension columns are PRESENT and hold a valid pole name or 'Balanced'
  - consent_agreed is set; client_id duplicates flagged
  - basic coverage stats (archetype spread, age bands, events)

and APPLIES THE PRE-REGISTERED SCREENING RULE (added 2026-08-19):
  - a run is excluded if the median item latency is below 2 s, or if the SUM of item
    deliberation times is below 30 s (decision 6, 19 Aug 2026: the record holds one timestamp
    per run and the item clock starts when the options appear, so wall-clock duration is not
    computable; the sum is smaller than elapsed time, so this is the stricter reading)
  - the excluded runs are listed, and a clean file is written next to the input on request

  This rule is specified in the study protocol (section 4) and in the preregistration (section F);
  it was applied to both completed cohorts. Until this date it existed in no shipped tool, so it
  was applied by hand, which is exactly the kind of gap this project keeps finding. Latency is
  deliberation time and unbounded (CODE_AUDIT N12), so the MEDIAN is used, never the mean.

Usage:
  python3 validate_runs.py runs.csv                 (phpMyAdmin CSV export, with header row)
  python3 validate_runs.py metaframe_runs_export.json   (triple-tap on-device export)
  python3 validate_runs.py runs.csv --write-clean   (also writes runs.screened.json)

Exit code 0 = clean, 1 = problems found.
"""
import csv, json, os, sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))

POLES = ["Scholar","Explorer","Analyst","Intuitionist","Visionary","Executor","Generalist","Specialist",
         "Healer","Tank","Bard","Lore Keeper","Settler","Scout","Enabler","Shotcaller"]
OPP = {"Scholar":"Explorer","Analyst":"Intuitionist","Visionary":"Executor","Generalist":"Specialist",
       "Healer":"Tank","Bard":"Lore Keeper","Settler":"Scout","Enabler":"Shotcaller"}
OPP.update({v:k for k,v in OPP.items()})
DIMS = ["learning","deciding","creating","contributing","coping","communicating","collaborating","leading"]

with open(os.path.join(HERE,"..","data","archetype_titles.json"),encoding="utf-8") as f:
    TITLES = json.load(f)["titles"]

def load(path):
    if path.lower().endswith(".json"):
        data = json.load(open(path,encoding="utf-8"))
        # phpMyAdmin "Export to JSON" format: list with header/database/table dicts
        if isinstance(data,list) and data and isinstance(data[0],dict) and data[0].get("type")=="header":
            tables=[x for x in data if isinstance(x,dict) and x.get("type")=="table"]
            return tables[0].get("data",[]) if tables else []   # rows already in DB column shape
        runs = data if isinstance(data,list) else data.get("runs",[])
        out=[]
        for r in runs:
            row = {"client_id":r.get("id",""),"event":r.get("event",""),
                   "primary_pole":r.get("primary",""),"secondary_pole":r.get("secondary",""),
                   "consent_agreed":"1" if (r.get("consent") or {}).get("agreed") else "0",
                   "age_band":(r.get("profile") or {}).get("age",""),
                   "play":"; ".join((r.get("profile") or {}).get("play") or []),
                   "core_totals":r.get("coreTotals"),
                   # carried through so the pre-registered screening rule can be applied to the
                   # on-device export as well as to the DB export (added 2026-08-19)
                   "responses":r.get("responses"),
                   # on-device export: it never passed through the DB's old 255-char column
                   "_device":True}
            # `dimensions` is a LIST of {dimension,left,right,net,dominant,strength} in the
            # on-device export, not a dict keyed by dimension. Accept both shapes.
            dims = r.get("dimensions") or []
            if isinstance(dims, list):
                dims = {x.get("dimension"): x for x in dims if isinstance(x, dict)}
            for d in DIMS:
                v = dims.get(d)
                row[d] = (v.get("dominant","") if isinstance(v,dict) else (v or ""))
            out.append(row)
        return out
    with open(path,newline="",encoding="utf-8-sig") as f:
        sample = f.read(4096); f.seek(0)
        try: delim = csv.Sniffer().sniff(sample, delimiters=",;").delimiter
        except csv.Error: delim = ","
        return list(csv.DictReader(f, delimiter=delim))

MIN_MEDIAN_LATENCY_MS = 2000   # PROTOCOL §4 / pre-registration Q6
MIN_SUM_LATENCY_MS    = 30000   # sum of item deliberation times, NOT wall-clock duration

def _responses(r):
    """The per-trial list, whether the export nests it (JSON) or stringifies it (CSV)."""
    v = r.get("responses")
    if isinstance(v, list): return v
    if isinstance(v, str) and v.strip():
        try:
            p = json.loads(v)
            return p if isinstance(p, list) else []
        except json.JSONDecodeError:
            return []
    return []

def screen(rows):
    """Apply the pre-registered rule. Returns (kept, dropped, unscreenable)."""
    kept, dropped, unscreenable = [], [], []
    for i, r in enumerate(rows, 1):
        lat = [x.get("latency_ms") for x in _responses(r)]
        lat = sorted(v for v in lat if isinstance(v, (int, float)) and v >= 0)
        tag = f"row {i} (client_id={str(r.get('client_id') or '?')[:8]})"
        if not lat:
            unscreenable.append(f"{tag}: no per-trial latencies in the export, cannot screen")
            kept.append(r); continue
        n = len(lat)
        med = lat[n // 2] if n % 2 else (lat[n // 2 - 1] + lat[n // 2]) / 2
        total = sum(lat)
        why = []
        if med < MIN_MEDIAN_LATENCY_MS: why.append(f"median {med:.0f} ms < {MIN_MEDIAN_LATENCY_MS}")
        if total < MIN_SUM_LATENCY_MS: why.append(f"deliberation sum {total/1000:.1f} s < {MIN_SUM_LATENCY_MS/1000:.0f} s")
        (dropped if why else kept).append(r)
        if why: dropped[-1] = r; r["_screen_reason"] = f"{tag}: " + "; ".join(why)
    return kept, dropped, unscreenable


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    write_clean = "--write-clean" in sys.argv
    if len(args) != 1: print(__doc__); sys.exit(2)
    rows = load(args[0])

    kept, dropped, unscreenable = screen(rows)
    print(f"screening (PROTOCOL §4): {len(rows)} runs -> {len(kept)} retained, {len(dropped)} excluded")
    for r in dropped[:20]: print("  EXCLUDED:", r.get("_screen_reason"))
    if dropped[20:]: print(f"  ... +{len(dropped)-20} more")
    for u in unscreenable[:10]: print("  UNSCREENABLE:", u)
    if unscreenable:
        print("  ^ these were kept. Screening cannot be verified for them; say so in the report.")
    if write_clean:
        out = os.path.splitext(args[0])[0] + ".screened.json"
        with open(out, "w", encoding="utf-8") as f:
            json.dump([{k: v for k, v in r.items() if k not in ("_screen_reason", "_device")} for r in kept], f,
                      indent=1, ensure_ascii=False)
        print(f"  written: {out}")
    print()
    rows = kept
    errs, warns = [], []
    seen_ids = Counter(r.get("client_id","") for r in rows if r.get("client_id"))
    for cid,n in seen_ids.items():
        if n>1: errs.append(f"duplicate client_id {cid} x{n} (dedupe failed?)")
    arch = Counter(); events = Counter(); ages = Counter()
    for i,r in enumerate(rows,1):
        p,s = r.get("primary_pole",""), r.get("secondary_pole","")
        tag = f"row {i} (client_id={str(r.get('client_id') or '?')[:8]})"
        if p not in POLES: errs.append(f"{tag}: bad primary '{p}'")
        if s not in POLES: errs.append(f"{tag}: bad secondary '{s}'")
        if p in POLES and s in POLES:
            if s==p: errs.append(f"{tag}: primary == secondary")
            elif OPP.get(p)==s: errs.append(f"{tag}: secondary is primary's opposite ({p}/{s})")
            elif f"{p}|{s}" not in TITLES: errs.append(f"{tag}: no archetype title for {p}|{s}")
            else: arch[TITLES[f'{p}|{s}']]+=1
        for d in DIMS:
            v = r.get(d,"")
            if v in (None,""):
                errs.append(f"{tag}: {d} is missing/empty")      # presence was never checked before 2026-08-19
            elif v!="Balanced" and v not in POLES:
                errs.append(f"{tag}: {d}='{v}' not a pole/Balanced")
        if str(r.get("consent_agreed","")).strip() not in ("1","true","True"):
            warns.append(f"{tag}: consent_agreed not set")
        events[r.get("event","")]+=1; ages[r.get("age_band","") or "(none)"]+=1
        # the pre-1.11 collector cut `play` to 255 characters, mid-word and without warning
        pl = r.get("play") or ""
        # Only the DB path could truncate; the on-device JSON export never passed through the 255-char
        # column, so an exactly-255-char value there is a coincidence, not a defect.
        if len(pl)==255 and not r.get("_device"):
            errs.append(f"{tag}: play is exactly 255 chars, truncated by the old collector")
        ct = r.get("core_totals")
        if ct in (None,"",{}) or ct=="{}": warns.append(f"{tag}: no core_totals (client older than luna-1.11)")
    print(f"runs: {len(rows)} | events: {dict(events)} | age bands: {dict(ages)}")
    print(f"distinct archetypes: {len(arch)} / 224 | top: {arch.most_common(5)}")
    for w in warns[:20]: print("WARN:",w)
    if warns[20:]: print(f"... +{len(warns)-20} more warnings")
    if errs:
        print(f"\nFAILED: {len(errs)} error(s):"); [print(" -",e) for e in errs[:50]]
        sys.exit(1)
    print("\nOK: data is structurally clean.")

if __name__=="__main__": main()
