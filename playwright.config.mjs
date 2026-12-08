// Luna tests. `npm test` builds dist/ and runs everything; CI runs the same on every push.
import { defineConfig, devices } from '@playwright/test';

const flow = 'flow.spec.mjs';
export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173/', serviceWorkers: 'block', trace: 'retain-on-failure' },
  webServer: { command: 'node tests/serve.mjs dist 4173', url: 'http://127.0.0.1:4173/', reuseExistingServer: !process.env.CI },
  projects: [
    // results, take-home page, links, offline, accessibility, collector: one engine is enough
    { name: 'logic', testIgnore: flow, use: { ...devices['Desktop Chrome'] } },
    // a full climb on the devices that matter: Safari on iPhone and iPad, Chrome on Android, desktop browsers
    { name: 'iPhone SE (Safari)', testMatch: flow, use: { ...devices['iPhone SE'] } },
    { name: 'iPhone 15 (Safari)', testMatch: flow, use: { ...devices['iPhone 15'] } },
    { name: 'iPhone 15 sideways (Safari)', testMatch: flow, use: { ...devices['iPhone 15 landscape'] } },
    { name: 'iPad (Safari)', testMatch: flow, use: { ...devices['iPad (gen 11) landscape'] } },
    { name: 'iPad Mini (Safari)', testMatch: flow, use: { ...devices['iPad Mini'] } },
    { name: 'Pixel 7 (Chrome)', testMatch: flow, use: { ...devices['Pixel 7'] } },
    { name: 'Galaxy Tab (Chrome)', testMatch: flow, use: { ...devices['Galaxy Tab S9 landscape'] } },
    { name: 'Desktop Chrome', testMatch: flow, use: { ...devices['Desktop Chrome'] } },
    { name: 'Desktop Safari', testMatch: flow, use: { ...devices['Desktop Safari'] } },
    { name: 'Desktop Firefox', testMatch: flow, use: { ...devices['Desktop Firefox'] } },
    { name: 'Firefox phone size', testMatch: flow, use: { browserName: 'firefox', viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
});
