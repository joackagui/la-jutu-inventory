import { defineConfig } from '@playwright/test'

// TEST_USER_EMAIL / TEST_USER_PASSWORD and the Supabase keys live in .env.local (never committed).
process.loadEnvFile('.env.local')

const PORT = 5181

export default defineConfig({
  testDir: 'tests',
  // All tests share one real database and one test user: run them one at a time.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  // The dev server compiles each screen the first time it opens, which can take a few seconds.
  expect: { timeout: 10_000 },
  reporter: [['list']],
  globalTeardown: './tests/teardown.ts',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    viewport: { width: 375, height: 812 },
    locale: 'es-BO',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
})
