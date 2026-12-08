// The take-home page (opened from the QR code) must show exactly what the game showed.
import { test, expect } from '@playwright/test';
import { climbs, mulberry32 } from './helpers.mjs';

test('take-home page agrees with the game on 150 climbs', async ({ page, context }) => {
  test.setTimeout(400_000);   // 150 page loads; slow on a busy CI machine
  const rnd = mulberry32(42), picks = Array.from({ length: 150 }, () => Array.from({ length: 10 }, () => Math.floor(rnd() * 4)));
  await page.goto('index.html');
  const game = await climbs(page, picks);
  const r = await context.newPage();
  for (const [i, g] of game.entries()) {
    await r.goto('about:blank');
    await r.goto('r/index.html#' + g.payload);
    await r.waitForFunction(() => window._cardData);
    const c = await r.evaluate(() => ({ primary: _cardData.primary, secondary: _cardData.secondary, title: _cardData.title, archetype: _cardData.archetype,
      reading: _cardData.reading, mates: _cardData.mates, nets: _cardData.dims.map(x => x.net) }));
    expect(c, `climb ${i + 1}, ${g.payload}`).toEqual({ primary: g.primary, secondary: g.secondary, title: g.title, archetype: g.archetype, reading: g.reading, mates: g.mates, nets: g.nets });
  }
});

test('companions are two, never the participant\'s own Primary or Secondary', async ({ page }) => {
  const rnd = mulberry32(7), picks = Array.from({ length: 200 }, () => Array.from({ length: 10 }, () => Math.floor(rnd() * 4)));
  await page.goto('index.html');
  for (const g of await climbs(page, picks)) {
    expect(g.mates).toHaveLength(2);
    expect(g.mates).not.toContain(g.primary);
    expect(g.mates).not.toContain(g.secondary);
  }
});
