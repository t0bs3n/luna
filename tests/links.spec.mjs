// A take-home link is data in the URL. Broken or hostile links must show the "incomplete" message and run nothing.
import { test, expect } from '@playwright/test';
import { watch } from './helpers.mjs';

const HOSTILE = ['', 'garbage', '<img src=x onerror=window.__pwn=1>', encodeURIComponent('<script>window.__pwn=1</script>'), 'v1.99.99.99.99', 'v1.0.8.4',
  'v1.' + '9.'.repeat(5000) + '9', 'v1.-1.-5.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0', 'v1.0.8.4.0.4.0.4.0.4.0.4.0.4.0.4.0.4.0"onload="window.__pwn=1',
  'v1.__proto__.constructor.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0', 'javascript:window.__pwn=1', 'v1.1e9.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0'];

for (const [i, h] of HOSTILE.entries()) {
  test(`hostile take-home link ${i + 1} is rejected`, async ({ page }) => {
    const seen = await watch(page);
    await page.goto('r/index.html#' + h);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => !!window.__pwn)).toBe(false);
    expect(await page.evaluate(() => !!window._cardData)).toBe(false);
    await expect(page.locator('#oops')).toBeVisible();
    expect(seen.errors).toEqual([]);
  });
}
