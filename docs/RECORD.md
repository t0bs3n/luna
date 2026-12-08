# The run record

At the summit, before the card is dealt, the game assembles one record of the climb. It is stored on the device at once (so it survives a lost connection), queued, and sent to the collector, which writes one row into the `runs` table. This page describes both, for anyone analysing the data.

## What is not in it

No name, email, IP address, user agent, cookie or device identifier. The `id` is a random value made for this one run; it exists so that a run sent twice is stored once, and it cannot be linked to a person or to their other runs.

## The record (JSON, as sent)

| Field | Content |
|---|---|
| `id` | random id of this run (deduplication only) |
| `timestamp` | device clock at the summit, ISO 8601 |
| `app_version` | the build, e.g. `luna-1.12` |
| `consent` | `{agreed, version, ts}`: the consent screen's answer, its version and the time |
| `profile` | `{age, play, pref}`: age band, genres played, preferred play (the profile screen) |
| `responses` | one entry per trial, in order: `step`, `dimension`, `type` (`single` or `mixed`), `choice` (option text), `pole` and `score` (single trials) or `scores` (mixed trials), `side`, and `latency_ms`, the time from the options appearing to the tap |
| `coreTotals` | points per pole from the eight dimension trials only: **use this for pole strength** |
| `totals` | points per pole including the two summit trials; not a clean pole-strength vector |
| `primary`, `secondary` | the two Styles the result names |
| `dimensions` | per dimension: the two poles, `net` (right minus left), `dominant`, `strength` |
| `summary` | what the result screen showed: archetype, title, reading, the two companions (`teammates`) and the other texts |

The take-home link encodes only `v1.<primary>.<secondary>.<sixteen core totals>` after the `#`; everything on the take-home page is computed from that.

## The table (`server/schema.sql`)

One row per run. `client_id` holds `id`; `client_ts` holds `timestamp`; `received_at` is the server clock. The eight columns `learning` to `leading` hold the dominant pole per dimension, for quick filtering. `totals`, `core_totals`, `responses` and `summary` are JSON. `event` is filled only for the waves before luna-1.11; later cohorts are separated by their timestamp window.

## Screening and checking an export

`python3 tools/validate_runs.py runs.csv` (a phpMyAdmin export) or `... metaframe_runs_export.json` (the on-device export) checks every run against the framework (valid poles, a known archetype, consent, duplicates) and applies the pre-registered screening rule: a run is excluded when its median item latency is below 2 s or its summed deliberation time below 30 s. `--write-clean` writes the screened file.

## Scoring, briefly

Each of the eight dimension trials adds points to one pole of its dimension; the two summit trials add points across poles (`mixed`) and do not enter the Primary and Secondary ranking. The ranking uses the eight dimension trials only (`coreTotals`), with ties broken as in `ranked()` in `src/js/game.js`. The first companion is the opposite pole of the Primary. The second is the opposite of the Secondary; when Primary and Secondary sit in the same layer, it is instead the opposite of the strongest pole in the other layer, so the two companions cover both Personal Mastery and Team Synergy.
