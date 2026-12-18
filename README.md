# Luna: The Mage Tower of Choice

[![Tests](https://github.com/t0bs3n/luna/actions/workflows/ci.yml/badge.svg)](https://github.com/t0bs3n/luna/actions/workflows/ci.yml)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25331172.svg)](https://doi.org/10.5281/zenodo.25331172)
**[Try the demo](https://t0bs3n.github.io/luna/)** (nothing you choose there is sent or stored)

Luna is a short game that tells participants something about how they work. A falcon mage climbs a tower of ten chambers; in each chamber the participant decides how to act, and at the summit the tower names them: one of sixteen Styles as Primary, one as Secondary, 224 archetypes in all, with two companions who come at the work from the other side. The result is dealt as a trading card that people can keep, and a take-home page opens the same card on any phone through a QR code. A climb takes about five minutes.

Behind the game sits the **metaframe**, a framework of eight dimensions in two layers: Personal Mastery (Learning, Deciding, Creating, Contributing) and Team Synergy (Coping, Communicating, Collaborating, Leading), each spanned by two poles such as Scholar and Explorer or Enabler and Shotcaller (Lenke, Ruhland, & Scholz, 2023). Most self-assessments ask people to rate statements about themselves; Luna asks them to play, and the idea, borrowed from Matthew Garcia-Dunn, is "play, don't show". Luna has been used at LAN festivals, in a first-year bachelor class at the University of Agder and in workshops, and the anonymous results feed the research on whether the framework holds.

> **Please read before use.** The result describes *indicative behavioural preferences*, for reflection and team conversation. The instrument has not yet established reliability or validity. It does not measure ability or predict how well two people will work together, and it must not be used for hiring, selection, promotion or any other high-stakes decision about a person.

## What is in this repository

```
src/            the game and the take-home page, as plain HTML, CSS and JavaScript (runs unbuilt)
  index.html      markup of the game
  js/items.js     the instrument: the eight trials, the summit, the profile questions
  js/content.js   the sixteen poles, the 224 archetypes and every result text
  js/config.js    collector address, take-home address, version (filled in by the build)
  js/game.js      flow, scoring, record, offline queue
  js/mfcard.js    the trading card, drawn on canvas (shared with the take-home page)
  js/storybook.js the two-step reveal
  css/, assets/, cards/, icons/, sw.js, manifest.webmanifest
  r/              the take-home page
server/         the collector (collect.php), the database table, migrations
data/           archetype names and readings as generated from the metaframe catalogue
tools/          build.py, the secret scanner, the post-event data check, the art pipeline
tests/          browser tests (Playwright) and collector tests
docs/           how it works, the data record, how to deploy
```

## Quick start

You need Python 3 and, for the tests, Node 22.

```sh
python3 tools/build.py          # builds dist/ with the collector off
npm run serve                   # http://127.0.0.1:8080/  (npm run dev serves src/ unbuilt)
npm install && npx playwright install
npm test                        # build plus the whole browser suite
```

The build turns `src/` into `dist/`. The game becomes a single `index.html` with every image, font and stylesheet inlined, because a festival iPad has to run it offline all day; the card portraits stay separate files that load in the background. The build needs nothing beyond Python, and it is reproducible: the same source gives the same bytes. Configuration comes from environment variables (`LUNA_ENDPOINT`, `LUNA_RESULT_URL`, `LUNA_OPERATOR_PIN`, `LUNA_DEMO`), described at the top of `tools/build.py`. Without them, nothing is ever sent anywhere.

## Tests

Every push runs the full suite on GitHub (the badge above). It checks, among other things:

- that every one of 400 recorded climbs gives exactly the result luna-1.11 gave, choice by choice (`tests/parity.spec.mjs`);
- that the take-home page shows what the game showed (`tests/takehome.spec.mjs`);
- a full climb clicked through on iPhones and iPads in Safari's engine, Android phones and tablets in Chrome, and desktop Chrome, Safari and Firefox, each with and without reduced motion (`tests/flow.spec.mjs`);
- accessibility on every screen (axe, WCAG 2.1 AA), offline use, broken and hostile take-home links;
- the collector against a real MySQL database, and a run travelling from the game into the database intact;
- that no credential ever enters the repository (`tools/check_secrets.py`).

## Privacy

Luna is anonymous by design, and the design is checked rather than assumed. The record holds no name, email, IP address, user agent or cookie, and the database table has no column for any of them; the collector refuses a run without consent. The take-home link carries the result after the `#`, which browsers never send to a server, so opening a card transmits nothing. Both pages carry a Content-Security-Policy that lets them load only their own files and talk to one address, the collector. The full record is documented in [docs/RECORD.md](docs/RECORD.md).

## Deploying

The live instance runs at luna.alsob.de. [docs/DEPLOY.md](docs/DEPLOY.md) covers the database, the collector, installing the game on iPads, deploying from GitHub with one click, and getting the data out.

## Citing

Use the citation on the right-hand side of this page (from [CITATION.cff](CITATION.cff)). Every release is archived on Zenodo: [10.5281/zenodo.25331172](https://doi.org/10.5281/zenodo.25331172) always points to the latest version; luna-1.12 itself is [10.5281/zenodo.25331173](https://doi.org/10.5281/zenodo.25331173). For the framework itself, cite the working paper: Lenke, F., Ruhland, M., & Scholz, T. M. (2023). *The metaframe framework* (Working Paper No. 001, Version 1.1). metagame. https://themetagame.ai/assets/metaframe_working_paper_001.pdf

## Licence

The code is under the [MIT licence](LICENSE). The content (the items, the archetype names and readings, all other texts, the illustrations and videos) is under [CC BY-NC 4.0](LICENSE-CONTENT.md): free to reuse with credit for non-commercial purposes. The Alegreya fonts are under the SIL Open Font Licence, and the QR code generator by Kazuhiko Arase is under MIT.

## Credits

Luna and the metaframe were developed by Tobias M. Scholz at the University of Agder, together with metagame; the framework was formulated with Friederike Lenke and Matthias Ruhland. The illustrations were made with AI image tools and reviewed by the metaframe team, as the game itself says on its title screen. The sixteen Style symbols are metagame's design, used with permission.
