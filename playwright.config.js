import { defineConfig } from '@playwright/test';

const e2eCredsPresent = Boolean(
  process.env.E2E_PASSWORD && (process.env.E2E_USERNAME || process.env.E2E_USER),
);
// Live-sync specs need a real account (see tests/e2e/live-sync/helpers/auth.js). GitHub Actions
// has no .env.e2e — skip that folder in CI unless repo secrets E2E_PASSWORD + E2E_USERNAME are set.
const skipLiveSyncInCi = process.env.CI === 'true' && !e2eCredsPresent;

export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: skipLiveSyncInCi ? 'live-sync/**' : undefined,
  timeout: 90_000,
  fullyParallel: true,
  retries: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
