import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:5174',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 5174',
    url: 'http://127.0.0.1:5174',
    env: { TABONLINE_API_TARGET: process.env.TABONLINE_API_TARGET ?? 'http://127.0.0.1:8082' },
    reuseExistingServer: false,
  },
})
