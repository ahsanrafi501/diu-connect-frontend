import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium, expect } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));

async function availablePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  return port;
}

async function waitFor(callback, child) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null)
      throw new Error('Local process exited unexpectedly.');
    const result = await callback();
    if (result) return result;
    await delay(250);
  }
  throw new Error('Local process did not become ready.');
}

async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const done = once(child, 'exit');
  child.kill('SIGTERM');
  await done;
}

(async () => {
  const [webPort, apiPort, prodPort] = await Promise.all([
    availablePort(),
    availablePort(),
    availablePort(),
  ]);
  const url = 'http://localhost:' + webPort;
  const launch = spawn(process.execPath, ['scripts/demo.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      DIU_DEMO_WEB_PORT: String(webPort),
      DIU_DEMO_API_PORT: String(apiPort),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let output = '';
  launch.stdout.on('data', (chunk) => {
    output += chunk;
    process.stdout.write(chunk);
  });
  let browser, production, credentialsPath;
  try {
    credentialsPath = await waitFor(
      () => /Private login credentials: (.+) \(owner-readable only\)/.exec(output)?.[1],
      launch,
    );
    if (process.platform !== 'win32')
      assert.equal((await stat(credentialsPath)).mode & 0o777, 0o600);
    const credentials = JSON.parse(await readFile(credentialsPath, 'utf8'));
    browser = await chromium.launch();
    for (const role of ['admin', 'student', 'faculty', 'alumni']) {
      const context = await browser.newContext({ viewport: { width: 360, height: 820 } });
      try {
        const page = await context.newPage();
        await page.goto(url + '/login');
        const picker = page.getByRole('group', { name: 'Local demo accounts' });
        await expect(picker.getByRole('button')).toHaveCount(4);
        await picker.getByRole('button', { name: role, exact: true }).click();
        await expect(page.getByLabel('University email')).toHaveValue(
          'demo.' + role + '@diu.edu.bd',
        );
        assert.ok(
          (await page.getByLabel('Password', { exact: true }).inputValue()) ===
            credentials.password,
          'Demo password was filled',
        );
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await expect(page).toHaveURL(url + '/dashboard');
        const navigation = page.getByRole('navigation', { name: 'Member navigation' });
        await expect(navigation.getByRole('link', { name: 'Moderation' })).toHaveCount(
          role === 'admin' ? 1 : 0,
        );
        await expect(page.getByRole('link', { name: 'Post an opportunity' })).toHaveCount(
          role === 'student' ? 0 : 1,
        );
        await expect(
          page.getByRole('link', { name: 'Demo: frontend internship and mentorship' }),
        ).toBeVisible();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
        if (role === 'student') {
          const { violations } = await new AxeBuilder({ page }).analyze();
          assert.deepEqual(
            violations.map(({ id }) => id),
            [],
          );
          const filters = page.getByRole('navigation', { name: 'Community feed' });
          await filters.getByRole('link', { name: 'Project updates' }).click();
          await expect(page).toHaveURL(url + '/dashboard?view=projects');
          await expect(
            page.getByRole('link', { name: 'Demo: build a campus collaboration app' }),
          ).toBeVisible();
          await expect(
            page.getByRole('link', { name: 'Demo: frontend internship and mentorship' }),
          ).toHaveCount(0);
        }
      } finally {
        await context.close();
      }
    }
    production = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(prodPort)],
      {
        cwd: root,
        stdio: 'inherit',
        env: {
          ...process.env,
          NODE_ENV: 'production',
          DIU_DEMO_MODE: '1',
          DIU_DEMO_CREDENTIALS_FILE: credentialsPath,
          BACKEND_URL: 'http://127.0.0.1:' + apiPort,
          NEXT_TELEMETRY_DISABLED: '1',
        },
      },
    );
    const productionUrl = 'http://127.0.0.1:' + prodPort + '/login';
    const response = await waitFor(
      () =>
        fetch(productionUrl)
          .then((r) => (r.ok ? r : null))
          .catch(() => null),
      production,
    );
    const body = await response.text();
    assert.ok(!body.includes(credentials.password), 'Production HTML excludes demo credential');
    assert.ok(!body.includes('Local demo accounts'), 'Production has no demo picker');
    console.log(
      'Chromium verified all four demo roles, permissions, accessibility, feed filtering, and the production guard.',
    );
  } finally {
    await browser?.close();
    await stop(production);
    await stop(launch);
    if (credentialsPath) await assert.rejects(access(credentialsPath), { code: 'ENOENT' });
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
