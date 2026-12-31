import { defineConfig, devices } from '@playwright/test'

// LIVE=https://tibyan-mushaf.vercel.app npm test   tries the published site instead of the local build.
const live = process.env.LIVE

export default defineConfig({
  testDir: 'tests', fullyParallel: true, forbidOnly: Boolean(process.env.CI), retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 4,
  timeout: 45_000, expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: { baseURL: live ?? 'http://localhost:4321', trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: 'ar-EG' },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 700 } } },
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'iphone', use: devices['iPhone 15'] }, // WebKit, the engine of Safari
  ],
  webServer: live ? undefined : { command: 'node tests/serve.mjs', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI },
})
