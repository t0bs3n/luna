// A full climb, clicked through like a participant would, on every device project in playwright.config.mjs:
// intro, consent, ten trials, the dealt card (drawn, on screen, turns over), Save my card, the reading,
// back to the card, and the take-home page from the QR link. With and without reduced motion.
import { test, expect } from '@playwright/test';
import { watch, pagesOverflow } from './helpers.mjs';

for (const motion of ['no-preference', 'reduce']) {
  test.describe(motion === 'reduce' ? 'reduced motion' : 'with animation', () => {
    test.use({ reducedMotion: motion, acceptDownloads: true });

    test('full climb, card and take-home page', async ({ page }, info) => {
      const seen = await watch(page);
      const wide = [];
      const noScroll = async at => { if (await pagesOverflow(page)) wide.push(at); };

      await page.goto('index.html');
      await page.waitForTimeout(motion === 'reduce' ? 300 : 1200);
      if (await page.evaluate(() => document.body.classList.contains('intro'))) {   // first tap skips the painting-in
        await page.click('#attract'); await page.waitForTimeout(400);
      }
      await noScroll('title');
      // the skip tap can coincide with the intro ending by itself, and then already opens the prologue
      if (!(await page.evaluate(() => document.querySelector('#prologue.on') !== null))) await page.click('#attract');
      await expect(page.locator('#prologue')).toHaveClass(/on/);
      await noScroll('prologue');
      await page.click('#prologue .btn');
      await page.click('#consent .agree'); await page.click('#enterBtn');
      await page.click('#q-age .chip >> nth=1'); await noScroll('profile');
      await page.click('#bio .btn.big');
      for (let s = 0; s < 10; s++) {
        await page.locator('#framing .btn.go').click();
        const opts = page.locator('#card .opt'); await expect(opts.first()).toBeVisible();
        if (s === 0) await noScroll('trial');
        await opts.nth(s % await opts.count()).click();
        await expect(page.locator('#framing .btn.go')).toBeVisible();
        await page.locator('#framing .btn.go').click();
      }
      await expect(page.locator('#reveal')).toHaveClass(/on/);
      await page.waitForTimeout(2200);
      await noScroll('card');
      await page.screenshot({ path: info.outputPath('card.png') });

      // the card is drawn, fully on screen, shows its front, and turns over
      const spread = await page.evaluate(() => { const c = document.getElementById('tfront'), g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let lo = 765, hi = 0; for (let i = 0; i < g.length; i += 3988) { const v = g[i] + g[i + 1] + g[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; });
      expect(spread, 'card front is drawn').toBeGreaterThan(100);
      const vp = page.viewportSize(), go = await page.locator('#herogo').boundingBox();
      expect(go.y + go.height, '"See your full reading" is on screen').toBeLessThanOrEqual(vp.height + 1);
      const faces = () => page.evaluate(() => ['tfront', 'tback'].map(id => getComputedStyle(document.getElementById(id)).visibility));
      expect(await faces(), 'front shows, back hidden').toEqual(['visible', 'hidden']);
      expect(await page.locator('#reveal .center').getAttribute('aria-hidden'), 'reading hidden from screen readers under the card').toBe('true');
      await page.click('#tcard'); await page.waitForTimeout(900);
      expect(await faces(), 'after a tap: back shows, front hidden').toEqual(['hidden', 'visible']);

      // Save my card: a download on computers, the share sheet on phones
      const dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
      await page.click('#hero .herobtns .btn.ghost');
      const file = await dl; await page.waitForTimeout(300);
      const shared = await page.evaluate(() => window.__shared);
      expect(file || shared.length, 'saving produced a picture').toBeTruthy();
      if (file) expect(file.suggestedFilename()).toMatch(/^my-metaframe-card-[a-z-]+\.png$/);

      // the reading, the AI note, back to the card
      await page.click('#herogo'); await page.waitForTimeout(600);
      expect(await page.locator('#reveal .center').getAttribute('aria-hidden')).toBeNull();
      await noScroll('reading');
      await page.evaluate(() => { const s = document.getElementById('scroll'); s.scrollTop = s.scrollHeight; });
      await expect(page.locator('#scroll .ainote').first()).toBeVisible();
      const broken = await page.evaluate(() => [...document.querySelectorAll('#reveal img')].filter(i => !i.complete || i.naturalWidth === 0).length);
      expect(broken, 'no broken images').toBe(0);
      const rec = await page.evaluate(() => ({ title: cardData().title, mates: cardData().mates, primary: _record.primary, payload: resultPayload(), n: _record.responses.length }));
      expect(rec.n).toBe(10);
      await page.click('.backtocard'); await expect(page.locator('#reveal')).toHaveClass(/hero/);
      expect(await page.evaluate(() => window.__csp)).toEqual([]);

      // the take-home page shows the same result
      await page.goto('r/index.html#' + rec.payload);
      await page.waitForFunction(() => window._cardData); await page.waitForTimeout(800);
      await noScroll('take-home');
      const text = await page.locator('body').innerText();
      expect(text).toContain(rec.title);
      for (const m of rec.mates) expect(text).toContain(m);
      await expect(page.getByText('Illustrations made with AI image tools')).toBeVisible();
      expect(await page.evaluate(() => ['tfront', 'tback'].map(id => getComputedStyle(document.getElementById(id)).visibility))).toEqual(['visible', 'hidden']);
      expect(await page.evaluate(() => window.__csp)).toEqual([]);

      expect(wide, 'no sideways scrolling').toEqual([]);
      expect(seen.errors, 'no script errors').toEqual([]);
      expect(seen.external, 'nothing leaves the server').toEqual([]);
    });
  });
}
