import { defineConfig, devices } from '@playwright/test';
import { APP_DIR } from './tests/helpers/app-path.mjs';

const headed = process.argv.includes('--headed');

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /.*\.spec\.mjs/,
  globalSetup: './tests/helpers/global-setup.mjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:3001',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    // En modo visible se ralentiza para que el usuario pueda seguir lo que ocurre.
    launchOptions: { slowMo: headed ? 350 : 0 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    cwd: APP_DIR,
    command: 'node src/server.js',
    url: 'http://127.0.0.1:3001/login',
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      NODE_ENV: 'test',
      PORT: '3001',
      // Tiempos cortos para poder probar bloqueo y expiración de sesión sin esperar minutos.
      LOCKOUT_SECONDS_TEST: '3',
      SESSION_IDLE_SECONDS_TEST: '4',
      MAX_UPLOAD_MB: '1',
    },
  },
});
