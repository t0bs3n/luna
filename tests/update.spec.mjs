// A device that has the game stored offline must pick up a new build on its own: right away on the title
// screen, and never in the middle of a climb (then on the next return to the title).
import { test, expect } from '@playwright/test';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';

test.use({ serviceWorkers: 'allow', reducedMotion: 'reduce' });

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let server, port, current;
const builds = {};

test.beforeAll(async () => {
  // build B: the same game with a marker in the title and its own cache name, as a new deploy would have
  const a = path.join(ROOT, 'dist'), b = fs.mkdtempSync(path.join(os.tmpdir(), 'luna-b-'));
  fs.cpSync(a, b, { recursive: true });
  const idx = path.join(b, 'index.html');
  fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('<title>', '<title>BUILD-B '));
  const sw = path.join(b, 'sw.js');
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const CACHE = "([^"]+)";/, 'const CACHE = "$1-b";'));
  Object.assign(builds, { a, b }); current = a;
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(current, p);
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); port = server.address().port;
});
test.afterAll(() => { server.close(); fs.rmSync(builds.b, { recursive: true, force: true }); });

async function installA(page) {
  current = builds.a;
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();                                                     // now served by the service worker
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  expect(await page.title()).not.toContain('BUILD-B');
}

test('a new build arrives by itself on the title screen', async ({ page }) => {
  await installA(page);
  current = builds.b;                                                      // deploy
  await page.reload();                                                     // the stored A loads, finds the new sw.js...
  await expect.poll(() => page.title(), { timeout: 20_000 }).toContain('BUILD-B');   // ...and switches to B by itself
});

test('nobody is reloaded in the middle of a climb', async ({ page }) => {
  await installA(page);
  await page.evaluate(() => { resetParticipant(); consent.agreed = true; start(); });
  current = builds.b;
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
  await page.waitForTimeout(4000);
  expect(await page.title(), 'still the climb that was started').not.toContain('BUILD-B');
  expect(await page.evaluate(() => document.querySelector('#trial.on') !== null)).toBe(true);
  await page.evaluate(() => toAttract());                                  // Finish or restart returns to the title
  await expect.poll(() => page.title(), { timeout: 20_000 }).toContain('BUILD-B');
});
