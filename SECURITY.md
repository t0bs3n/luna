# Security

## Reporting a problem

If you find a way to get at participants' data, to make the collector store something it should not, or to make the game or the take-home page run code they should not, please do not open a public issue. Use GitHub's private vulnerability reporting: the **Security and quality** tab of this repository, "Report a vulnerability" (or https://github.com/t0bs3n/luna/security/advisories/new). You will hear back within a week.

## How Luna is built to be safe

- **Anonymous by design.** No name, email, IP address, user agent or cookie is collected, and the `runs` table has no column for any of them. The collector refuses runs without consent.
- **Nothing leaves the page except one record.** Both pages carry a Content-Security-Policy: they load only their own files, and the game may connect to one address, the collector. The take-home page connects to nothing; its result sits after the `#` of the link, which browsers never send.
- **No participant text.** Participants tap options; nothing they could type is ever rendered as code. Take-home links are parsed as numbers into fixed tables, and broken or hostile links are rejected (`tests/links.spec.mjs`).
- **No credentials in the repository.** The collector reads them from a configuration file outside the web root or from the environment. `tools/check_secrets.py` runs on every push and also recognises credentials that were once live.

## Known and accepted

- **The ingest key is public.** It travels inside the built game, as any key a browser sends must. It stops random spam, not a determined sender; the collector therefore checks the shape and consent of every run and limits runs per minute.
- **The operator PIN is not a secret either.** On festival iPads, three quick taps on the logo and the PIN export the runs stored on that device. The PIN sits in the built page; it prevents an accidental export, nothing more. It is off unless set at build time (`LUNA_OPERATOR_PIN`).
- **Inline scripts.** The game is one offline file, so the policy allows inline script. It still blocks every outside script and connection.
