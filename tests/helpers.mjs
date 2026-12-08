// Shared helpers for the Luna tests.
export function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/** Collect script errors, Content-Security-Policy violations and requests that leave the test server. */
export async function watch(page) {
  const seen = { errors: [], external: [] };
  page.on('pageerror', e => seen.errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') seen.errors.push('console: ' + m.text()); });
  page.on('request', r => { const u = r.url(); if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)) seen.external.push(r.method() + ' ' + u); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
    window.__shared = [];
    if (navigator.maxTouchPoints > 0) {   // stand-in for the phone share sheet, so the save path can be observed
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { window.__shared.push(d.files[0].name + ':' + d.files[0].size); } });
    }
  });
  return seen;
}

/** Play one climb in the page without clicking (fast): picks[k] is the option index for trial k. */
export async function climbs(page, list) {
  return page.evaluate(list => list.map(picks => {
    resetParticipant(); consent.agreed = true; start();
    for (let k = 0; k < ALL.length; k++) { approach(); choose(Math.min(picks[k], ALL[step].o.length - 1)); afterBeat(); }
    const R = window._record, d = cardData(); window._committed = R.id;
    return { primary: R.primary, secondary: R.secondary, coreTotals: R.coreTotals, totals: R.totals, dimensions: R.dimensions,
      summary: R.summary, payload: resultPayload(), title: d.title, archetype: d.archetype, reading: d.reading, mates: d.mates, nets: d.dims.map(x => x.net) };
  }), list);
}

export const pagesOverflow = page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
