// End to end: a game built with the collector switched on sends its run to server/collect.php, and the
// row in the database holds what the game recorded. Needs PHP and MySQL/MariaDB; skipped without
// LUNA_DB_HOST, LUNA_DB_NAME, LUNA_DB_USER and LUNA_DB_PASS (CI provides them).
import { test, expect } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';

const DB = ['LUNA_DB_HOST', 'LUNA_DB_NAME', 'LUNA_DB_USER', 'LUNA_DB_PASS'];
test.skip(DB.some(k => !process.env[k]), 'no test database configured');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const KEY = 'e2e-' + Math.random().toString(36).slice(2);
const sql = q => execFileSync('mysql', ['-h', process.env.LUNA_DB_HOST, '-u', process.env.LUNA_DB_USER, '-p' + process.env.LUNA_DB_PASS, process.env.LUNA_DB_NAME, '-N', '-e', q], { encoding: 'utf8' }).trim();

let php, web, out;
test.beforeAll(async () => {
  sql('DROP TABLE IF EXISTS runs; ' + fs.readFileSync(path.join(ROOT, 'server/schema.sql'), 'utf8'));
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'luna-e2e-'));
  execFileSync('python3', ['tools/build.py'], { cwd: ROOT, env: { ...process.env, LUNA_OUT: path.relative(ROOT, out), LUNA_ENDPOINT: `https://luna.alsob.de/collect.php?k=${KEY}` } });
  php = spawn('php', ['-S', '127.0.0.1:8973', '-t', path.join(ROOT, 'server')], { env: { ...process.env, LUNA_INGEST_KEY: KEY, LUNA_ALLOWED_ORIGIN: 'http://127.0.0.1:8974', TMPDIR: out }, stdio: 'ignore' });
  web = spawn('node', [path.join(ROOT, 'tests/serve.mjs'), out, '8974'], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
});
test.afterAll(() => { php?.kill(); web?.kill(); fs.rmSync(out, { recursive: true, force: true }); });

test('a run reaches the database intact', async ({ page }) => {
  // the built game posts to https://luna.alsob.de/collect.php; hand that request to the local collector
  await page.route('https://luna.alsob.de/collect.php**', async route => {
    const u = new URL(route.request().url());
    route.fulfill({ response: await route.fetch({ url: 'http://127.0.0.1:8973/collect.php' + u.search }) });
  });
  await page.goto('http://127.0.0.1:8974/index.html');
  const rec = await page.evaluate(async () => {
    resetParticipant(); consent.agreed = true; profile.age = '18-24'; start();
    for (let k = 0; k < ALL.length; k++) { approach(); choose(k % ALL[step].o.length); afterBeat(); }
    for (let i = 0; i < 50 && JSON.parse(localStorage.getItem('mf_queue') || '[]').length; i++) await new Promise(r => setTimeout(r, 100));
    return { ...window._record, queued: JSON.parse(localStorage.getItem('mf_queue') || '[]').length };
  });
  expect(rec.queued, 'the queue emptied: the collector accepted the run').toBe(0);
  const row = sql(`SELECT app_version, primary_pole, secondary_pole, consent_agreed, JSON_LENGTH(responses), core_totals FROM runs WHERE client_id='${rec.id}'`).split('\t');
  expect(row.slice(0, 5)).toEqual([rec.app_version, rec.primary, rec.secondary, '1', String(rec.responses.length)]);
  expect(JSON.parse(row[5])).toEqual(rec.coreTotals);
  expect(sql('SELECT COUNT(*) FROM runs')).toBe('1');
});
