# Contributing

Thank you for looking. Issues and pull requests are welcome, especially on accessibility, translations and browser problems.

## The one rule

**The instrument does not change without a new version.** The trials, options and scoring in `src/js/items.js` and `src/js/game.js` are what every collected run refers to. A change there makes a different instrument: it needs a new `APP_VERSION`, a new reference file for the parity test and, for research use, a new registration. Display changes (look, layout, texts around the result) are fine, and the parity test will tell you whether you touched more than you meant to.

## Working on it

```sh
npm install && npx playwright install
npm run dev        # serves src/ unbuilt at http://127.0.0.1:8080/, edit and reload
npm test           # builds dist/ and runs the browser tests
python3 tools/check_secrets.py
```

The collector tests need PHP and a MySQL or MariaDB database (`tests/collector/test_collector.py` says how). Continuous integration runs everything on every push.

## House style

- The instrument and the result texts are in US English; documentation is in British English.
- No em dashes in any text a participant sees (the build refuses them).
- Archetype names and readings come from the metaframe catalogue. Change them there, regenerate `data/`, then the game; the build's drift check stops a mismatch.
- When you bump `APP_VERSION` in `src/js/config.js`, change the version in the cache name in `src/sw.js` with it. A test checks that the two agree. Every build also adds a fingerprint to the cache name by itself, so installed devices pick up any new build, even one that keeps the version.
