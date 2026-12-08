// The scoring must give exactly the results luna-1.11 gave. 400 recorded climbs, replayed choice by choice.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { climbs } from './helpers.mjs';

const fx = JSON.parse(fs.readFileSync(new URL('./fixtures/parity_luna-1.11.json', import.meta.url)));

for (let start = 0; start < fx.runs.length; start += 100) {
  test(`results match luna-1.11, climbs ${start + 1} to ${start + 100}`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.goto('index.html');
    const ref = fx.runs.slice(start, start + 100);
    const got = await climbs(page, ref.map(r => r.picks));
    got.forEach((g, i) => {
      const r = ref[i], summ = { ...g.summary }; delete summ.reading;
      const at = `climb ${start + i + 1}`;
      expect(g.primary, at).toBe(r.primary);
      expect(g.secondary, at).toBe(r.secondary);
      expect(g.coreTotals, at).toEqual(r.coreTotals);
      expect(g.totals, at).toEqual(r.totals);
      expect(g.dimensions, at).toEqual(r.dimensions);
      expect(summ, at).toEqual(r.summary);
      expect(g.payload, at).toBe(r.payload);
      expect(g.title, at).toBe(r.title);
    });
  });
}
