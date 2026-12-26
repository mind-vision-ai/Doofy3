import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  use: { baseURL: 'http://localhost:4173/mind-vision-ai/', locale: 'fr-FR', timezoneId: 'Africa/Dakar', viewport: { width: 390, height: 844 } },
  webServer: { command: 'node tools/serve.mjs', url: 'http://localhost:4173/mind-vision-ai/', reuseExistingServer: !process.env.CI },
});
