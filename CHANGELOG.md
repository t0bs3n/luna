# Changelog

Every version is recorded with each run (`app_version`), so a row in the database always names the build that produced it. Items, scoring, the record and the take-home link have not changed since luna-1.11; the parity test holds every later version to that.

## Server, 17 December 2026

- **Security headers.** `server/.htaccess` now also sends HSTS, `nosniff`, `Referrer-Policy: same-origin`, `X-Frame-Options: SAMEORIGIN` and a Permissions-Policy that switches off camera, microphone and location. The game is unchanged; the headers go live with the next deploy that uploads the collector files.

## luna-1.12 (deployed 17 December 2026)

The storybook release, and the first version on GitHub.

- **Art.** New watercolour art throughout: fifteen backgrounds, the falcon and all sixteen character portraits. The title scene paints itself in, pencil lines and then the wash, in about 2 s; a tap skips it, and nothing plays under reduced motion. The chambers show their paintings still, so nothing moves behind the text participants read (chamber paint-ins were tried and dropped as distracting). The illustrations were made with AI image tools and reviewed by the metaframe team, and the game says so on its title screen, under the reading, on the take-home page and on the saved card.
- **Look.** Alegreya as the book face, cream paper panels with an ink frame, buttons as painted labels, a brush-stroke progress bar.
- **Result.** A two-step reveal: a trading card is dealt first (front: portrait, name, Primary and Secondary, one-line reading; back: both spider charts and "Who to look out for", the two companion Styles). "See your full reading" opens the reading underneath. "Save my card" saves both sides as one picture, through the share sheet on phones. The take-home page opens with the same card.
- **Wording.** Four slots use the wording of metaframe.md §6.8: "Approaches to explore", "Who to look out for", the companions described as people who could help, and the full caveat. Eleven archetype readings were reworded to drop the em dash (`summary.reading` differs for those eleven; nothing else does). The new paintings have no glowing shard on a pedestal, so the scene text no longer mentions one: the button reads "Face the trial", the line after a choice says the stair above lights up, two chamber voices speak for the Tower instead of the shard, and the summit is an open platform with eight stones around a compass, one for every floor climbed. The questions and the two answers in every chamber are unchanged.
- **Size.** 10.2 MB down to 5.4 MB: first load 5.1 s on 4G (1.11: 8.6 s). Phones in a browser fetch only the three portraits their own card needs; Data Saver skips all background downloads.
- **Symbols.** The sixteen metaframe Style symbols, metagame's design recoloured gold and blue by layer, mark the pole a participant leans towards in "Where you stand" (in the game and on the take-home page) and stand beside the two companions on the card. The companions on the card show the whole figure, so their costume tells who they are.
- **Safari.** WebKit ignores `backface-visibility` on the card canvases, so the back of the card showed through the front, mirrored, on iPhones and iPads. The face turned away is now hidden as well.
- **Accessibility.** Zoom is no longer blocked (WCAG 1.4.4); the QR code has a text alternative; screen readers skip the reading while the card is shown; the card turns with Enter and Space.
- **Security.** A Content-Security-Policy on both pages. The collector holds no credentials any more (they come from a configuration file outside the web root or from the environment), checks the shape of every run, limits runs per minute without storing anything about the sender, and answers 503 rather than 4xx when busy, so devices keep their runs and retry. The hidden on-device export is off unless a PIN is set at build time.
- **Source.** One plain source tree in `src/` that runs unbuilt, one build script without dependencies and with reproducible output, shared content for the game and the take-home page, the art pipeline as one command, and a test suite that runs on every push.

## luna-1.11 (deployed 28 September 2026)

Code-audit fixes: participant state no longer carries over between runs on shared hardware, the take-home page and the in-app card agree on every run, the export is PIN-protected, the upload queue is race-free with a 20 s timeout and a 60 s retry, `core_totals` is recorded. A "Where you stand" block explains each dimension; the school-subjects pill was removed. The event label was dropped (cohorts are separated by timestamp).

## Earlier

- **luna-1.10** strength-aware flex text.
- **luna-1.9** full text sanity pass.
- **luna-1.8** flex tie-break and a rewrite of "where you shine".
- **luna-1.7** plain-language pass for non-native speakers.
- **luna-1.6** coping option A reworded.
- **luna-1.5** mobile overlap fix and a language pass.
- **luna-1.4** the 224 poetic titles as the headline.
- **luna-1.3** epithet renames.
- **luna-1.2** epithet headline and favicon.
- **luna-1.1** runs are collected at the reveal.
- **luna-1.0** first version (June 2026).
