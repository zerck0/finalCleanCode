import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

// Les scénarios Gherkin (features/) sont traduits en tests Playwright par « bddgen »
const testDir = defineBddConfig({
  features: 'features/*.feature',
  steps: 'steps/*.ts',
});

const FRONT_URL = 'http://localhost:5173';
const BACK_URL = 'http://localhost:8080';

export default defineConfig({
  testDir,
  use: {
    baseURL: FRONT_URL,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Démarre un back et un front neufs : les données en mémoire repartent de zéro à chaque exécution
  webServer: [
    { command: 'npm start', cwd: '../back', url: `${BACK_URL}/metrics`, reuseExistingServer: false },
    { command: 'npm run dev', cwd: '../front', url: FRONT_URL, reuseExistingServer: false },
  ],
});
