import { defineConfig } from '@playwright/test'

// Set HANG_UP_URL to run the same tests against the published site.
const live = process.env.HANG_UP_URL
export default defineConfig({
  testDir: 'e2e', testMatch: '*.spec.ts', fullyParallel: true, workers: 2, timeout: 60_000,
  use: { baseURL: live ?? 'http://localhost:4274/', channel: 'chrome', launchOptions: { args: ['--enable-unsafe-webgpu'] } },
  webServer: live ? undefined : { command: 'node node_modules/vite/bin/vite.js build && node node_modules/vite/bin/vite.js preview --port 4274 --strictPort', url: 'http://localhost:4274', reuseExistingServer: false },
})
