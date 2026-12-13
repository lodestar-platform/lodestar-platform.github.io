// The axe scan of the built site (tests/e2e/a11y.spec.mjs): `astro preview` serves dist/ on its own port.
import { defineConfig } from '@playwright/test';

// Never 4399 or 4321: those ports are the owner's (tests/unit/config.test.mjs).
export const defaultPort = '4411';
const port = process.env.DOCS_SITE_PORT ?? defaultPort;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://127.0.0.1:${port}`, browserName: 'chromium' },
  webServer: {
    command: `pnpm exec astro preview --ignore-lock --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
