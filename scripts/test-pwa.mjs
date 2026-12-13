import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = process.env.PWA_SCREENSHOT_DIRECTORY;
let server;
let base = process.env.PWA_TEST_URL;
if (!base) {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((done) => socket.close(done));
  base = 'http://localhost:' + port;
  server = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '--port', String(port)],
    {
      cwd: root,
      env: { ...process.env, NODE_ENV: 'production' },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  server.stderr.on('data', (data) => process.stderr.write(data));
  let ready = false;
  for (let count = 0; count < 120; count++) {
    if (server.exitCode !== null) throw new Error('Production server exited.');
    try {
      if ((await fetch(base + '/install')).ok) {
        ready = true;
        break;
      }
    } catch {}
    await delay(250);
  }
  assert.ok(ready, 'Production server became ready');
}
let browser;
try {
  const manifestResponse = await fetch(base + '/manifest.webmanifest');
  assert.equal(manifestResponse.status, 200);
  assert.match(manifestResponse.headers.get('content-type'), /manifest\+json/);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.name, 'DIU Connect');
  assert.equal(manifest.id, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/dashboard');
  for (const icon of manifest.icons) {
    const response = await fetch(new URL(icon.src, base));
    assert.equal(response.status, 200);
    const png = Buffer.from(await response.arrayBuffer());
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    const [width, height] = icon.sizes.split('x').map(Number);
    assert.equal(png.readUInt32BE(16), width);
    assert.equal(png.readUInt32BE(20), height);
  }
  const workerResponse = await fetch(base + '/sw.js');
  assert.equal(workerResponse.status, 200);
  assert.match(workerResponse.headers.get('content-type'), /javascript/);
  assert.match(workerResponse.headers.get('cache-control'), /no-store/);
  assert.equal(workerResponse.headers.get('service-worker-allowed'), '/');

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'allow',
  });
  const page = await context.newPage();
  await page.goto(base + '/install');
  await expect(
    page.getByRole('heading', { name: 'DIU Connect, on your home screen' }),
  ).toBeVisible();
  assert.ok(
    (await page.locator('link[rel="manifest"]').getAttribute('href')).includes(
      '/manifest.webmanifest',
    ),
  );
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  );
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((done) =>
        navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }),
      );
  });
  const cdp = await context.newCDPSession(page);
  const installedManifest = await cdp.send('Page.getAppManifest');
  assert.equal(installedManifest.errors.length, 0);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors, []);
  const { violations } = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    violations.map(({ id }) => id),
    [],
  );
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  if (output) {
    await mkdir(output, { recursive: true });
    await page.screenshot({ path: output + '/mobile-install.png', fullPage: true });
  }

  // Exercise progressive install UI without installing anything into the host OS.
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => {};
    event.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
    window.dispatchEvent(event);
  });
  await page.getByRole('button', { name: 'Install DIU Connect', exact: true }).click();
  await expect(page.getByText('Install from your browser menu', { exact: false })).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByRole('status')).toContainText('DIU Connect is ready as an app');

  // Online navigations and API JSON must never be added to Cache Storage.
  await page.goto(base + '/login');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  const apiStatus = await page.evaluate(
    async () => (await fetch('/api/backend/pwa-privacy-probe')).status,
  );
  assert.equal(apiStatus, 404);
  const cachedPaths = await page.evaluate(async () => {
    const paths = [];
    for (const name of await caches.keys()) {
      if (!name.startsWith('diu-connect-public-')) continue;
      const cache = await caches.open(name);
      paths.push(...(await cache.keys()).map((request) => new URL(request.url).pathname));
    }
    return paths.sort();
  });
  assert.deepEqual(
    cachedPaths,
    [
      '/icons/apple-touch-icon.png',
      '/icons/icon-192.png',
      '/icons/icon-512.png',
      '/icons/icon-maskable-512.png',
      '/offline.html',
    ].sort(),
  );
  await context.setOffline(true);
  const apiFailed = await page.evaluate(async () => {
    try {
      await fetch('/api/backend/auth/me');
      return false;
    } catch {
      return true;
    }
  });
  assert.equal(apiFailed, true, 'Offline APIs are not replaced with an HTML fallback');
  await page.goto(base + '/dashboard');
  await expect(page.getByRole('heading', { name: "You're offline", exact: true })).toBeVisible();
  assert.ok(!(await page.getByText('Nadia Rahman', { exact: true }).count()));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  if (output) await page.screenshot({ path: output + '/mobile-offline.png', fullPage: true });
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await context.close();
  console.log(
    JSON.stringify({
      base,
      validManifest: true,
      chromiumInstallabilityErrors: 0,
      iconsVerified: true,
      workerActive: true,
      installUi: true,
      accessibility: true,
      mobileNoOverflow: true,
      privateContentNotCached: true,
      offlineNavigation: true,
      offlineApiNotIntercepted: true,
      reconnection: true,
      actualOsInstallation: false,
    }),
  );
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    const done = once(server, 'exit');
    server.kill('SIGTERM');
    await done;
  }
}
