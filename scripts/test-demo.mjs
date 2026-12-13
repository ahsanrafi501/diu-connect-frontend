import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium, expect as playwrightExpect } from '@playwright/test';
import { verifyDefenseFlows } from './test-defense-flows.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const expect = playwrightExpect.configure({ timeout: 20_000 });

async function availablePort() {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((done) => server.close(done));
  return port;
}

async function waitFor(callback, child) {
  // A fresh machine may need to compile the local Redis binary first.
  const deadline = Date.now() + 300_000;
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
    const inboxUrl = /Local verification inbox: (.+)/.exec(output)?.[1];
    assert.ok(inboxUrl, 'Local verification inbox is available');
    const registrationContext = await browser.newContext();
    try {
      const page = await registrationContext.newPage();
      await page.goto(url + '/register');
      await page.getByLabel('University email').fill('defense.registration@diu.edu.bd');
      await page.getByLabel('Password', { exact: true }).fill(credentials.password);
      await page.getByRole('button', { name: 'Send verification code' }).click();
      await expect(page).toHaveURL(url + '/verify-email');
      const inboxResponse = await fetch(inboxUrl);
      assert.equal(inboxResponse.headers.get('cache-control'), 'no-store');
      const mail = await inboxResponse.text();
      assert.ok(mail.includes('defense.registration@diu.edu.bd'));
      const code = /verification code is (\d{6})/.exec(mail)?.[1];
      assert.ok(code, 'Nodemailer delivered a verification code to the local inbox');
      const wrongCode = code === '000000' ? '111111' : '000000';
      await page.getByLabel('Verification code').fill(wrongCode);
      await page.getByRole('button', { name: 'Verify email', exact: true }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await page.getByLabel('Verification code').fill(code);
      await page.getByRole('button', { name: 'Verify email', exact: true }).click();
      await expect(page).toHaveURL(url + '/login?verified=1');
      await page.getByLabel('University email').fill('defense.registration@diu.edu.bd');
      await page.getByLabel('Password', { exact: true }).fill(credentials.password);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page).toHaveURL(url + '/dashboard');
      await page.goto(url + '/profile');
      await page.getByLabel('Display name', { exact: true }).fill('Defense Registration');
      await page
        .getByLabel('Headline', { exact: true })
        .fill('New DIU member awaiting affiliation approval');
      await page.getByRole('button', { name: 'Save profile', exact: true }).click();
      await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
      await page.goto(url + '/profile/affiliations');
      await page
        .getByLabel('Department', { exact: true })
        .selectOption({ label: 'Software Engineering' });
      await page.getByLabel('Start year', { exact: true }).fill('2023');
      await page.getByLabel('Student or staff ID (optional)').fill('DEFENSE-DEMO-ONLY');
      await page.getByRole('button', { name: 'Submit for review', exact: true }).click();
      await expect(
        page.getByText('Affiliation submitted for review.', { exact: true }),
      ).toBeVisible();
      await page.goto(url + '/forgot-password');
      await page
        .getByLabel('University email', { exact: true })
        .fill('defense.registration@diu.edu.bd');
      await page.getByRole('button', { name: 'Send reset code', exact: true }).click();
      await expect(page.getByLabel('Reset code', { exact: true })).toBeVisible();
      const resetMail = await (await fetch(inboxUrl)).text();
      const resetCode = /password reset code is (\d{6})/.exec(resetMail)?.[1];
      assert.ok(resetCode, 'Nodemailer delivered a password reset email');
      await page.getByLabel('Reset code', { exact: true }).fill(resetCode);
      const recoveredPassword = 'Recovered-' + credentials.password;
      await page.getByLabel('New password', { exact: true }).fill(recoveredPassword);
      await page
        .getByLabel('Confirm new password', { exact: true })
        .fill('Mismatch example password');
      await page.getByRole('button', { name: 'Update password', exact: true }).click();
      await expect(page.getByText('The passwords do not match.', { exact: true })).toBeVisible();
      await page.getByLabel('Confirm new password', { exact: true }).fill(recoveredPassword);
      await page.getByRole('button', { name: 'Update password', exact: true }).click();
      await expect(page.getByRole('status')).toContainText('Your password has been updated.');
      await page.getByRole('link', { name: 'Back to sign in', exact: true }).click();
      await page
        .getByLabel('University email', { exact: true })
        .fill('defense.registration@diu.edu.bd');
      await page.getByLabel('Password', { exact: true }).fill(recoveredPassword);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page).toHaveURL(url + '/dashboard');
      const hiddenInbox = await fetch(new URL('/', inboxUrl));
      assert.equal(hiddenInbox.status, 404, 'Inbox requires the random local URL');
    } finally {
      await registrationContext.close();
    }
    for (const role of ['admin', 'student', 'faculty', 'alumni']) {
      const context = await browser.newContext({ viewport: { width: 360, height: 820 } });
      try {
        const page = await context.newPage();
        if (role === 'student') {
          await page.setViewportSize({ width: 320, height: 820 });
          const missingPage = await page.goto(url + '/unknown-diu-page');
          assert.equal(missingPage.status(), 404);
          await page.getByRole('link', { name: 'Return to DIU Connect' }).click();
          await expect(page).toHaveURL(url + '/');
          await expect(page.getByRole('heading', { name: 'Your DIU network' })).toBeVisible();
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
          await page.getByRole('link', { name: 'Join now' }).click();
          await expect(page).toHaveURL(url + '/register');
          await page.goto(url + '/');
          await page.setViewportSize({ width: 360, height: 820 });
        } else {
          await page.goto(url + '/login');
        }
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
        await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
          'type',
          'password',
        );
        await page.getByRole('button', { name: 'Show password', exact: true }).click();
        await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
        await page.getByRole('button', { name: 'Hide password', exact: true }).click();
        await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
          'type',
          'password',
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
          const faculty = page.getByRole('listitem').filter({ hasText: 'Demo Faculty' });
          await expect(faculty.getByText('DF', { exact: true })).toBeVisible();
          const alumni = page.getByRole('listitem').filter({ hasText: 'Demo Alumni' });
          await expect(alumni.getByText('DA', { exact: true })).toBeVisible();
          const { violations } = await new AxeBuilder({ page }).analyze();
          if (violations.length)
            console.error(
              JSON.stringify(
                violations.map(({ id, nodes }) => ({
                  id,
                  nodes: nodes.map(({ html, failureSummary }) => ({ html, failureSummary })),
                })),
              ),
            );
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
          const search = page.getByRole('search', { name: 'People directory' });
          await search.getByRole('searchbox', { name: 'Search people' }).fill('Demo Faculty');
          await search.getByRole('button', { name: 'Search' }).click();
          await expect(page).toHaveURL(url + '/members?q=Demo+Faculty');
          await expect(page.getByRole('link', { name: 'Demo Faculty', exact: true })).toBeVisible();
          await expect(page.getByRole('link', { name: 'Demo Alumni', exact: true })).toHaveCount(0);
        }
      } finally {
        await context.close();
      }
    }
    await verifyDefenseFlows(browser, url);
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
    const home = await fetch(new URL('/', productionUrl));
    assert.equal(home.status, 200);
    const landing = await home.text();
    assert.ok(
      !landing.includes(credentials.password),
      'Production landing excludes demo credential',
    );
    assert.ok(!landing.includes('Local demo accounts'), 'Production landing has no demo picker');
    console.log(
      'Chromium verified registration, SMTP capture, incorrect-code rejection, verified login, the landing page, all four demo roles, permissions, accessibility, feed filtering, people search, and production demo guards.',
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
