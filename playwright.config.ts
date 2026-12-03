import { defineConfig } from '@playwright/test'

const stackUrl = process.env.TABONLINE_E2E_URL
const baseURL = stackUrl ?? 'http://127.0.0.1:5174'

export default defineConfig({
  testDir: './tests',
  use: {
    browserName: 'chromium',
    baseURL,
    trace: 'retain-on-failure',
  },
  webServer: stackUrl ? undefined : {
    command: 'npm run preview -- --port 5174',
    url: baseURL,
    env: { TABONLINE_API_TARGET: process.env.TABONLINE_API_TARGET ?? 'http://127.0.0.1:8082' },
    reuseExistingServer: false,
  },
})
