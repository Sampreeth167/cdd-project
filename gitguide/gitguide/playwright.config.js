import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5173', trace: 'on-first-retry' },
  webServer: {
    command: 'npx --yes serve src -l 5173',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
