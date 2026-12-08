// Festival iPads run offline: the service worker must cache the app and reload it without a network.
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('the app reloads offline from its cache', async ({ page, context }) => {
  await page.goto('index.html');
  const cache = await page.evaluate(async () => { await navigator.serviceWorker.ready; return caches.keys(); });
  expect(cache).toEqual([expect.stringMatching(/^mtoc-luna-/)]);
  await page.reload(); await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#attract')).toHaveClass(/on/);
  expect(await page.evaluate(() => APP_VERSION)).toMatch(/^luna-/);
});

test('cache name and app version agree', async ({ page, request }) => {
  await page.goto('index.html');
  const v = await page.evaluate(() => APP_VERSION);
  const sw = await (await request.get('sw.js')).text();
  expect(sw).toMatch(new RegExp(`"mtoc-${v.replace(/\./g, "\\.")}-[0-9a-f]{10}"`));
});
