import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * End-to-end tests run against their own API (port 3100), web server (port 9100)
 * and database (`<your db>-e2e`), so they never touch your dev data.
 * The database is migrated and seeded on every run.
 */
const apiDir = fileURLToPath(new URL('../api', import.meta.url));
const apiEnv = Object.fromEntries(
  readFileSync(`${apiDir}/.env`, 'utf8')
    .split(/\r?\n/)
    .filter((line) => /^\s*[A-Z_]+=/.test(line))
    .map((line) => {
      const [key, ...rest] = line.split('=');
      return [key.trim(), rest.join('=').trim().replace(/^"|"$/g, '')];
    }),
);

const devUrl = new URL(apiEnv.DATABASE_URL);
const devDb = devUrl.pathname.slice(1) || 'omni-inbox';
devUrl.pathname = `/${devDb}-e2e`;
const E2E_DATABASE_URL = devUrl.toString();

const API_PORT = 3100;
const WEB_PORT = 9100;

export default defineConfig({
  testDir: './e2e',
  // One shared database, so tests run one at a time.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      dependencies: ['setup'],
      testIgnore: /screenshots\.spec\.ts/,
    },
    {
      // Your installed Google Chrome. Run with: pnpm test:e2e:chrome
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
      dependencies: ['setup'],
      testIgnore: /screenshots\.spec\.ts/,
    },
    {
      // Not a test: saves the README pictures to docs/screenshots. Run with: pnpm screenshots
      name: 'screenshots',
      testMatch: /screenshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      // ts-node instead of `nest start`, which would empty the dist folder your dev server uses.
      command:
        'npx prisma migrate deploy && npx ts-node prisma/seed.ts && npx ts-node -T src/main.ts',
      cwd: apiDir,
      url: `http://127.0.0.1:${API_PORT}/api/auth/me`,
      // /auth/me answers 401 when signed out, which still means "up".
      ignoreHTTPSErrors: true,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { DATABASE_URL: E2E_DATABASE_URL, PORT: String(API_PORT) },
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { API_URL: `http://127.0.0.1:${API_PORT}` },
    },
  ],
});

export { API_PORT };
