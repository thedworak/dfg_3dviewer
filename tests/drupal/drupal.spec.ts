// The Drupal module end to end, on the Drupal kit (docker-compose.yml,
// profile "drupal"; run with playwright.drupal.config.js): a model uploaded
// through Drupal's own form is shown by the viewer with the module's
// settings, the settings form lists the bundle's fields and writes what the
// viewer reads, and the help page has the install steps.
import { test, expect, type Page } from '@playwright/test';

const ADMIN_USER = process.env.DRUPAL_ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.DRUPAL_ADMIN_PASSWORD || 'admin';
const MODEL = 'viewer/examples/box.glb';

async function logIn(page: Page) {
  await page.goto('/user/login');
  await page.fill('#edit-name', ADMIN_USER);
  await page.fill('#edit-pass', ADMIN_PASSWORD);
  await page.click('#edit-submit');
  await expect(page.locator('body')).toHaveClass(/user-logged-in/);
}

// The settings form as the kit saved it, with `changes` made; saved.
async function saveSettings(page: Page, changes: (page: Page) => Promise<void>) {
  await page.goto('/admin/config/dfg_3dviewer');
  await changes(page);
  await page.click('#edit-submit');
  await expect(page.locator('.messages--status')).toContainText('DFG 3D Viewer settings saved');
}

async function setTools(page: Page, tools: string) {
  await saveSettings(page, async () => {
    await page.locator('details#edit-interface-wrapper').evaluate((el) => el.setAttribute('open', ''));
    await page.fill('#edit-dfg-3dviewer-tools', tools);
  });
}

// A "3D model" with box.glb, through node/add; its page.
async function addModel(page: Page, title: string) {
  await page.goto('/node/add/model_3d');
  await page.fill('#edit-title-0-value', title);
  await page.setInputFiles('input[name="files[field_model_upload_0]"]', MODEL);
  // The file field uploads by AJAX: its remove button shows when it is in.
  await expect(page.locator('[name="field_model_upload_0_remove_button"]')).toBeVisible();
  await page.click('#edit-submit');
  await expect(page.locator('.messages--status')).toContainText(title);
}

async function waitForViewer(page: Page) {
  await expect(page.locator('#DFG_3DViewer canvas').first()).toBeAttached();
  await expect(page.locator('#viewerEditorToolbar [data-tool="orbit"]').first()).toBeAttached();
}

test.describe.configure({ mode: 'serial' });

test('a model uploaded through Drupal is shown by the viewer with the tools of the settings', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() >= 400 && new URL(response.url()).host === new URL(page.url() || 'http://x').host) {
      problems.push(`${response.status()} ${response.url()}`);
    }
  });

  await logIn(page);
  await setTools(page, 'all -liveLink');
  await addModel(page, 'Box from the test');

  const viewer = page.locator('#DFG_3DViewer');
  await expect(viewer).toHaveAttribute('3d', /\.glb$/);
  await waitForViewer(page);
  const toolbar = page.locator('#viewerEditorToolbar');
  await expect(toolbar.locator('[data-tool="ruler"]').first()).toBeAttached();
  await expect(toolbar.locator('[data-tool="liveLink"]')).toHaveCount(0);
  // The entity's ID on the container (entity_id_uri /node/(\d+), attribute data-node-id).
  await expect(viewer).toHaveAttribute('data-node-id', /^\d+$/);

  // Styled: the viewer's stylesheet came through Drupal's CSS aggregation
  // (an @import it could not read left it unstyled).
  await expect(page.locator('#MainCanvas')).toHaveCSS('position', 'absolute');
  // Its size holds: the file field it sits in, sized from the canvas, used to
  // make the canvas taller on every resize.
  const canvasHeight = () => page.locator('#MainCanvas').evaluate((el) => el.clientHeight);
  const first = await canvasHeight();
  await page.waitForTimeout(3000);
  expect(await canvasHeight()).toBe(first);
  // "Viewer height", 60vh by default: 60% of the window's height.
  expect(first).toBe(Math.round(page.viewportSize()!.height * 0.6));

  expect(problems).toEqual([]);
});

test('the settings form writes what the viewer reads: a tool taken away leaves the toolbar', async ({ page }) => {
  await logIn(page);
  await setTools(page, 'all -liveLink -ruler');

  const settings = await (await page.request.get('/modules/dfg_3dviewer/dist/drupal/main/viewer-settings.json')).json();
  expect(settings.viewer.tools).toBe('all -liveLink -ruler');
  // Kept: a key the form does not manage.
  expect(settings.viewer.performanceMode).toEqual({ Performance: 'high-performance' });

  await page.goto('/node/1');
  await waitForViewer(page);
  await expect(page.locator('#viewerEditorToolbar [data-tool="ruler"]')).toHaveCount(0);

  await setTools(page, 'all -liveLink');
});

test('the worker\'s address for the browser: in viewer-settings.json, and the viewer calls the worker there', async ({ page }) => {
  await logIn(page);
  await page.goto('/admin/config/dfg_3dviewer');
  // The kit's value (docker-compose.yml, WORKER_BROWSER_URL): the worker's
  // published port, not the address Drupal itself uses (http://worker:8080).
  const workerUrl = await page.inputValue('#edit-dfg-3dviewer-worker-browser-url');
  expect(workerUrl).toMatch(/^https?:\/\//);
  await expect(page.locator('#edit-dfg-3dviewer-worker-url')).not.toHaveValue(workerUrl);

  // Not an address: refused.
  await page.fill('#edit-dfg-3dviewer-worker-browser-url', 'worker example');
  await page.click('#edit-submit');
  await expect(page.locator('.messages--error')).toContainText('An http(s) address');

  await saveSettings(page, async () => {
    await page.fill('#edit-dfg-3dviewer-worker-browser-url', `${workerUrl}/`);
  });
  const settings = await (await page.request.get('/modules/dfg_3dviewer/dist/drupal/main/viewer-settings.json')).json();
  expect(settings.workerUrl).toBe(workerUrl);

  // The viewer asks the worker (here its accounts' settings, as the sign-in
  // panel does) at that address, not at the site's own /api/.
  const siteApi: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.origin === new URL(page.url()).origin && url.pathname.startsWith('/api/auth/')) siteApi.push(url.pathname);
  });
  // The accounts' settings, not the first request: the status poller asks
  // the worker about the node's conversion job first, a 404 without one.
  const toWorker = page.waitForRequest((request) => request.url().startsWith(`${workerUrl}/api/auth/`), { timeout: 60_000 });
  await page.goto('/node/1');
  await waitForViewer(page);
  await page.evaluate(() => (window as any).Viewer.refreshAuthState());
  const request = await toWorker;
  const response = await request.response();
  expect(response?.ok()).toBe(true);
  expect(siteApi).toEqual([]);
});

test('the viewer in the core themes: styled, its height held, the toolbar on the canvas', async ({ page }) => {
  await logIn(page);
  const setDefaultTheme = async (theme: string) => {
    await page.goto('/admin/appearance');
    // No such link for the theme that is the default already.
    const link = page.locator(`a[href*="/admin/appearance/default?theme=${theme}"]`).first();
    if (await link.count()) {
      await link.click();
      await expect(page.locator('.messages--status')).toBeVisible();
    }
  };
  try {
    // Olivero: the field is the viewer's parent; Claro: a wider page;
    // Stark: fields without their classes.
    for (const theme of ['olivero', 'claro', 'stark']) {
      await setDefaultTheme(theme);
      await page.goto('/node/1');
      await waitForViewer(page);
      const canvas = page.locator('#MainCanvas');
      await expect(canvas, theme).toHaveCSS('position', 'absolute');
      await page.waitForTimeout(1000);
      const box = await canvas.boundingBox();
      await page.waitForTimeout(2000);
      expect((await canvas.boundingBox())?.height, theme).toBe(box?.height);
      expect(box?.height, theme).toBe(Math.round(page.viewportSize()!.height * 0.6));
      const toolbar = await page.locator('#viewerEditorToolbar').boundingBox();
      expect(toolbar!.y + toolbar!.height, theme).toBeLessThanOrEqual(box!.y + box!.height + 1);
      expect(toolbar!.x + toolbar!.width, theme).toBeLessThanOrEqual(box!.x + box!.width + 1);
    }
  } finally {
    await setDefaultTheme('olivero');
  }
});

test('the viewer height of the settings sizes the viewer, and empty leaves it to the theme', async ({ page }) => {
  await logIn(page);
  const setHeight = (height: string) => saveSettings(page, async () => {
    await page.fill('#edit-dfg-3dviewer-height', height);
  });
  const canvasHeight = async () => {
    await page.goto('/node/1');
    await waitForViewer(page);
    await page.waitForTimeout(1000);
    return page.locator('#MainCanvas').evaluate((el) => el.clientHeight);
  };

  await setHeight('620px');
  expect(await canvasHeight()).toBe(620);

  await setHeight('');
  // The theme's: the container's min-height.
  expect(await canvasHeight()).toBe(300);

  // Not a CSS length: the form says so and keeps the saved value.
  await page.goto('/admin/config/dfg_3dviewer');
  await page.fill('#edit-dfg-3dviewer-height', '60 percent');
  await page.click('#edit-submit');
  await expect(page.locator('.messages--error')).toContainText('A CSS length');

  await setHeight('60vh');
  expect(await canvasHeight()).toBe(Math.round(page.viewportSize()!.height * 0.6));
});

test('the settings form lists the bundles and their fields, and reloads the fields for another bundle', async ({ page }) => {
  await logIn(page);
  await page.goto('/admin/config/dfg_3dviewer');

  const bundle = page.locator('#edit-dfg-3dviewer-entitybundle');
  await expect(bundle).toHaveValue('model_3d');
  await expect(bundle.locator('option[value="photo"]')).toHaveCount(1);

  const viewerFile = page.locator('#edit-dfg-3dviewer-viewer-file-name');
  await expect(viewerFile).toHaveValue('field_model_viewer');
  await expect(viewerFile.locator('optgroup[label="file"] option[value="field_model_upload"]')).toHaveCount(1);
  await expect(page.locator('#edit-dfg-3dviewer-image-generation optgroup[label="image"] option[value="field_model_views"]')).toHaveCount(1);

  // Another bundle: its fields, by AJAX, without saving.
  await bundle.selectOption('photo');
  // (The lists are replaced: their IDs change, their names do not.)
  const thumbnails = page.locator('select[name="dfg_3dviewer_image_generation"]');
  await expect(thumbnails.locator('option[value="field_image"]')).toHaveCount(1);
  // The saved value stays chosen, marked as not in this bundle.
  await expect(thumbnails.locator('option:checked')).toHaveText('field_model_views (not found here)');

  // "Other" opens a text field for an ID the list does not have.
  const other = page.locator('input[name="dfg_3dviewer_api_3d_file_field_other"]');
  await expect(other).toBeHidden();
  await page.locator('select[name="dfg_3dviewer_api_3d_file_field"]').selectOption('__other');
  await expect(other).toBeVisible();
});

test('the help page has the install steps, linked from the settings form', async ({ page }) => {
  await logIn(page);
  await page.goto('/admin/config/dfg_3dviewer');
  await page.getByRole('link', { name: 'help page' }).click();
  await expect(page).toHaveURL(/\/admin\/help\/dfg_3dviewer$/);
  await expect(page.getByRole('heading', { name: 'Install (Docker worker, recommended)' })).toBeVisible();
  await expect(page.locator('pre').filter({ hasText: 'docker compose up -d --build worker' }).first()).toBeVisible();
  await expect(page.locator('pre').filter({ hasText: /chown www-data \/.+\/dist\/drupal\/main\/viewer-settings\.json/ }).first()).toBeVisible();
});
