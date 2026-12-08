# Deploying Luna

Luna needs an ordinary web host with HTTPS, PHP 7.4 or later and a MySQL or MariaDB database. The live instance runs at `https://luna.alsob.de`; replace that address where yours differs.

## 1. The database

Import `server/schema.sql` into your database (phpMyAdmin: select the database, Import, choose the file). A table `runs` appears, empty. A table from before August 2026 needs `server/migrations/2026-08_core_totals.sql` once instead.

## 2. The collector

1. Make a configuration from `server/collect.config.example.php`: the database host, name, user and password, and a new **ingest key**, a long random string (`python3 -c "import secrets; print(secrets.token_hex(24))"`).
2. Put it **one folder above the web root** as `collect.config.php`, so the web server can never hand it out. If the host does not allow that, put it next to `collect.php`; the `.htaccess` in `server/` then refuses to serve it. Make it readable by the web server only.
3. Upload `server/collect.php` and `server/.htaccess` to the web root.
4. Open `https://luna.alsob.de/collect.php`: it should say `luna collector is live`.

If the game and the collector are on different addresses, add `define('ALLOWED_ORIGIN', 'https://where-the-game-is');` to the configuration.

## 3. The game

Build with the collector on, then upload the contents of `dist/` to the web root. Files on the server that are not in `dist/` (the collector, its configuration) are left alone.

```sh
LUNA_ENDPOINT="https://luna.alsob.de/collect.php?k=<ingest key>" \
LUNA_RESULT_URL="https://luna.alsob.de/r/" \
LUNA_OPERATOR_PIN="<4 to 12 digits, optional>" \
python3 tools/build.py
```

Then play once in a private window and check that a row appears in `runs`.

## Deploying from GitHub

The workflow **Deploy to luna.alsob.de** does the build, runs the tests and copies `dist/` over SSH, with one click. It never deletes anything on the server. Set it up once:

1. Make an SSH key for deploying only: `ssh-keygen -t ed25519 -f luna_deploy -N ""`. Add `luna_deploy.pub` to the server account's authorised keys (on All-Inkl: KAS, SSH access).
2. Get the server's host key: `ssh-keyscan <ssh host>`.
3. In the repository: Settings, Environments, New environment `production`. Optionally add yourself as a required reviewer, so every deploy waits for your approval. Then add these **environment secrets**:
   - `LUNA_ENDPOINT`: `https://luna.alsob.de/collect.php?k=<ingest key>`
   - `LUNA_OPERATOR_PIN`: the export PIN for festival iPads (optional)
   - `DEPLOY_HOST`, `DEPLOY_USER`: the SSH host and user
   - `DEPLOY_PATH`: the web root of luna.alsob.de on the server
   - `DEPLOY_SSH_KEY`: the content of the private key `luna_deploy`
   - `DEPLOY_KNOWN_HOSTS`: the output of step 2
4. Actions, Deploy to luna.alsob.de, Run workflow. Type the version you mean to deploy (for example `luna-1.12`); the workflow stops if it does not match the build. Tick "Also upload collect.php" only when the collector changed.

The run's summary lists the SHA-256 of the deployed files, for the deploy log and any registration that names the build.

## The iPads

On each iPad, in Safari: open the site once while online, Share, Add to Home Screen. Launched from the home screen it runs full screen and offline. Runs are stored on the iPad and reach the database by themselves the next time it is online. A new version arrives the same way: open the app once online.

The export for emergencies (only if `LUNA_OPERATOR_PIN` was set): three quick taps on the logo, enter the PIN, and the iPad saves every run it holds as `metaframe_runs_export.json`.

## Getting the data out

phpMyAdmin, table `runs`, Export (CSV or JSON). Then `python3 tools/validate_runs.py <export>` checks the runs and applies the screening rule; see [RECORD.md](RECORD.md) for every field.

## Rotating the credentials

Change the database password in the hosting panel and the ingest key in `collect.config.php`, then deploy the game again with the new `LUNA_ENDPOINT`. Devices that still hold runs from the old build will be refused (403) and park those runs; export them from the device and import them by hand if they matter. Rotate before an event, not during one.

## Going back

Every GitHub release has the built app attached (collector off). To return to an older version, run the deploy workflow on that version's tag. The cache name differs, so iPads pick it up the next time they are online.
