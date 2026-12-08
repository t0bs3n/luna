// Accessibility: axe-core on every screen a participant sees (WCAG 2.1 A and AA rules).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ reducedMotion: 'reduce' });

async function axe(page, label) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const found = r.violations.map(v => `${label}: ${v.id} (${v.impact}) ${v.help} :: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
  return found;
}

test('every screen passes axe', async ({ page }) => {
  const found = [];
  await page.goto('index.html'); await page.waitForTimeout(300);
  found.push(...await axe(page, 'title'));
  await page.click('#attract'); found.push(...await axe(page, 'prologue'));
  await page.click('#prologue .btn'); found.push(...await axe(page, 'consent'));
  await page.click('#consent .agree'); await page.click('#enterBtn'); found.push(...await axe(page, 'profile'));
  await page.click('#q-age .chip >> nth=1'); await page.click('#bio .btn.big');
  await page.locator('#framing .btn.go').click(); found.push(...await axe(page, 'trial framing'));
  await page.locator('#card .opt').first().waitFor(); found.push(...await axe(page, 'trial options'));
  await page.evaluate(() => { for (let s = step; s < ALL.length; s++) { approach(); choose(0); afterBeat(); } });
  await page.waitForTimeout(1500); found.push(...await axe(page, 'card'));
  await page.click('#herogo'); await page.waitForTimeout(400); found.push(...await axe(page, 'reading'));
  const pay = await page.evaluate(() => resultPayload());
  await page.goto('r/index.html#' + pay); await page.waitForFunction(() => window._cardData); found.push(...await axe(page, 'take-home'));
  expect(found).toEqual([]);
});
