# How Luna is put together

Luna has to work in two very different places: on a festival iPad that may be offline for a whole day, and on a participant's own phone that opens a link once. The design follows from that. The game is one self-contained file that a service worker keeps on the device, the take-home page is a small separate page that needs no server at all, and the only server part, the collector, does one thing: it stores a run.

## The pieces

```
 game (dist/index.html, offline)                   take-home page (dist/r/index.html)
   ten trials -> result -> card                      reads #v1.<p>.<s>.<16 totals> from the link
   record -> device storage -> queue                 draws the same card, saves it
        |  when online                                sends nothing anywhere
        v
 collector (server/collect.php) -> MySQL table `runs`
```

- **The game** keeps every finished run on the device and in an upload queue. The queue is sent when the device is online, retried every 60 s, and an item the server refuses for good (any 4xx) is parked instead of blocking the others; a 5xx or a network error keeps it for later.
- **The take-home page** gets the result only from the part of the link after `#`, which browsers never send. It shares `src/js/content.js` and `src/js/mfcard.js` with the game, so the two cannot drift apart; a test opens 150 results on both and compares them.
- **The collector** checks the ingest key, consent and the shape of the run, limits runs per minute without recording anything about the sender, and writes one row. A run sent twice is stored once.

## Source and build

`src/` is plain HTML, CSS and JavaScript that runs as it is (`npm run dev`). The scripts load in this order: `vendor/qrcode.js`, `js/content.js` (poles, archetypes, texts), `js/items.js` (the instrument), `js/config.js`, `js/game.js`, `js/mfcard.js`, `js/storybook.js`. They share one global scope, as the game always has.

`tools/build.py` makes `dist/`:

1. Inlines stylesheets and scripts into the two pages.
2. Checks the archetype names and readings in the game against `data/`, which is generated from the metaframe catalogue, and stops on a mismatch.
3. Fills in `js/config.js` from the environment and opens the Content-Security-Policy for the collector's address only.
4. Replaces every `assets/...` reference with the file as a data URI, and injects the maps for the images chosen at run time (chambers, scenes, heads).
5. Copies the service worker, manifest, icons and the card portraits (`cards/`).

Images in `src/assets/` are stored already encoded for delivery, so the build only base64-encodes them and the output is identical on every machine. When the art changes, `tools/art/make_art.py` regenerates them from the masters (see that file).

## Versions and caches

`APP_VERSION` in `src/js/config.js` goes into every record. The service worker caches the app under `mtoc-<version>-<fingerprint>`, where the build computes the fingerprint from the built files, so every build has its own cache name. The game asks for a newer build each time it starts. When one has arrived, it reloads at once if it is on the title screen, and otherwise the next time it returns there, so nobody is interrupted mid-climb. Tests check that the version and the cache name agree, and that an update arrives in both situations.
