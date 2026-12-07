// The Drupal module's end-to-end tests (tests/drupal/), against the Drupal
// kit of docker-compose.yml (profile "drupal", docs/drupal.md):
//
//   docker compose --profile drupal up -d --build drupal
//   pnpm exec playwright test -c playwright.drupal.config.js
//
// DRUPAL_URL (default http://localhost:8088), DRUPAL_ADMIN_USER and
// DRUPAL_ADMIN_PASSWORD (default admin / admin) point it at another site.
import base from './playwright.config.js';

export default {
  ...base,
  testDir: './tests/drupal',
  testIgnore: [],
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  webServer: undefined,
  use: {
    ...base.use,
    baseURL: process.env.DRUPAL_URL || 'http://localhost:8088',
  },
};
