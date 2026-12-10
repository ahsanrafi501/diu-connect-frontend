import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';

// This launcher never connects to the application's configured database or mail provider.
if (process.env.NODE_ENV === 'production') {
  throw new Error(
    'The disposable demo cannot run with NODE_ENV=production. Use a local development terminal.',
  );
}
const frontend = fileURLToPath(new URL('..', import.meta.url));
const backend = process.env.DIU_DEMO_BACKEND_DIR
  ? resolve(process.env.DIU_DEMO_BACKEND_DIR)
  : resolve(frontend, '../diu-connect-backend');
const require = createRequire(join(backend, 'package.json'));
const postgresModule = require.resolve('embedded-postgres');
const { default: EmbeddedPostgres } = await import(postgresModule);
const { asyncExitHook, gracefulExit } = await import(
  createRequire(postgresModule).resolve('exit-hook')
);
const { RedisMemoryServer } = require('redis-memory-server');
const { SMTPServer } = require('smtp-server');
const bcrypt = require('bcryptjs');
const password = `Demo-${randomBytes(18).toString('base64url')}!`;
const databasePassword = randomBytes(24).toString('hex');
const accounts = [
  {
    role: 'admin',
    name: 'Demo Admin',
    email: 'demo.admin@diu.edu.bd',
    kind: 'FACULTY',
    department: 'SWE',
    headline: 'Local demo · Community administrator',
    skillNames: ['Research'],
    interestNames: ['Community Learning'],
  },
  {
    role: 'student',
    name: 'Demo Student',
    email: 'demo.student@diu.edu.bd',
    kind: 'STUDENT',
    department: 'SWE',
    headline: 'Local demo · Software engineering student',
    skillNames: ['TypeScript', 'Next.js'],
    interestNames: ['Web Development'],
  },
  {
    role: 'faculty',
    name: 'Demo Faculty',
    email: 'demo.faculty@diu.edu.bd',
    kind: 'FACULTY',
    department: 'CSE',
    headline: 'Local demo · Faculty member',
    skillNames: ['Python', 'Research'],
    interestNames: ['Research'],
  },
  {
    role: 'alumni',
    name: 'Demo Alumni',
    email: 'demo.alumni@diu.edu.bd',
    kind: 'ALUMNUS',
    department: 'BBA',
    headline: 'Local demo · DIU alumnus',
    skillNames: ['Business Planning', 'Marketing'],
    interestNames: ['Entrepreneurship', 'Career Development'],
  },
];

function configuredPort(name, fallback) {
  const value = process.env[name] ?? String(fallback);
  if (!/^\d+$/.test(value) || Number(value) < 1024 || Number(value) > 65535) {
    throw new Error(`${name} must be a port between 1024 and 65535.`);
  }
  return Number(value);
}
async function availablePort(port = 0) {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', () =>
      reject(
        new Error(
          `Local port ${port} is unavailable. Stop the existing service or choose another DIU_DEMO_*_PORT.`,
        ),
      ),
    );
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      const selected = address.port;
      server.close(() => resolvePort(selected));
    });
  });
}
const webPort = configuredPort('DIU_DEMO_WEB_PORT', 3000);
const apiPort = configuredPort('DIU_DEMO_API_PORT', process.env.DIU_DEMO_BACKEND_PORT ?? 4000);
if (webPort === apiPort) throw new Error('Demo frontend and backend ports must be different.');
await availablePort(webPort);
await availablePort(apiPort);

const dir = await mkdtemp(join(tmpdir(), 'diu-connect-demo-'));
const credentialFile = join(dir, 'demo-credentials.json');
const postgres = new EmbeddedPostgres({
  databaseDir: join(dir, 'postgres'),
  user: 'diudemo',
  password: databasePassword,
  port: await availablePort(),
  persistent: false,
  postgresFlags: ['-h', '127.0.0.1'],
  onLog: () => {},
  onError: () => {},
});
// The database package and the launcher both await the same shutdown.
const stopPostgres = postgres.stop.bind(postgres);
let postgresShutdown;
postgres.stop = () => (postgresShutdown ??= stopPostgres());
const redis = new RedisMemoryServer({
  instance: { ip: '127.0.0.1' },
  binary: { downloadDir: join(backend, 'node_modules/.cache/redis-memory-server/redis-binaries') },
});
const smtp = new SMTPServer({
  disabledCommands: ['AUTH', 'STARTTLS'],
  size: 131072,
  onData(stream, _session, done) {
    stream.resume();
    stream.once('error', done);
    stream.on('end', () => {
      if (stream.sizeExceeded) return done(new Error('Local demo mail exceeds the size limit.'));
      done();
    });
  },
});
const processes = [];
let prisma,
  stopping = false,
  startupError;
let cleanupPromise;
let rejectRuntime;
const runtimeFailure = new Promise((_, reject) => {
  rejectRuntime = reject;
});
runtimeFailure.catch(() => {});
function child(args, cwd, env, persistent = false) {
  const processChild = spawn(process.execPath, args, { cwd, env, stdio: 'inherit' });
  processes.push(processChild);
  processChild.once('error', (error) => {
    startupError = error;
    rejectRuntime(error);
  });
  if (persistent)
    processChild.once('exit', (code, signal) => {
      if (!stopping) {
        const error = new Error(
          `Demo service stopped unexpectedly (${signal ?? code}). Check the service output above.`,
        );
        startupError = error;
        rejectRuntime(error);
      }
    });
  return processChild;
}
function run(args, cwd, env) {
  return new Promise((resolveRun, reject) => {
    const processChild = child(args, cwd, env);
    processChild.once('error', reject);
    processChild.once('exit', (code) =>
      code === 0
        ? resolveRun()
        : reject(new Error(`Demo preparation failed (${code}). Check the output above.`)),
    );
  });
}
async function waitFor(url) {
  for (let attempt = 0; attempt < 180; attempt++) {
    if (startupError) throw startupError;
    if (stopping) throw new Error('Demo startup was stopped.');
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(2500) })).ok) return;
    } catch {
      /* Retry while the local service compiles. */
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }
  throw new Error(`Local demo did not become ready: ${url}`);
}
async function cleanup() {
  if (cleanupPromise) return cleanupPromise;
  stopping = true;
  cleanupPromise = (async () => {
    for (const processChild of processes)
      if (processChild.exitCode === null && processChild.signalCode === null)
        processChild.kill('SIGTERM');
    await Promise.all(
      processes.map(
        (processChild) =>
          new Promise((resolveExit) => {
            if (processChild.exitCode !== null || processChild.signalCode !== null)
              return resolveExit();
            const timeout = setTimeout(() => {
              processChild.kill('SIGKILL');
              resolveExit();
            }, 5000);
            processChild.once('exit', () => {
              clearTimeout(timeout);
              resolveExit();
            });
          }),
      ),
    );
    if (prisma) await prisma.$disconnect().catch(() => {});
    if (smtp.server.listening) await new Promise((resolveClose) => smtp.close(resolveClose));
    await redis.stop().catch(() => {});
    await postgres.stop().catch(() => {});
    await rm(dir, { recursive: true, force: true });
  })();
  return cleanupPromise;
}
asyncExitHook(cleanup, { wait: 15_000 });
// Keep a listener installed during shutdown so the Redis lock helper cannot
// re-emit the signal while the asynchronous exit hooks are still running.
process.on('SIGINT', () => gracefulExit(130));
process.on('SIGTERM', () => gracefulExit(143));

try {
  console.log(
    'Preparing an isolated local DIU Connect demo. No configured production services are used.',
  );
  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase('diu_demo');
  await new Promise((resolveListen, reject) => {
    smtp.once('error', reject);
    smtp.listen(0, '127.0.0.1', resolveListen);
  });
  const pgClient = postgres.getPgClient('diu_demo', '127.0.0.1');
  await pgClient.connect();
  const portResult = await pgClient.query('SHOW port');
  await pgClient.end();
  const databasePort = portResult.rows[0].port;
  const api = `http://127.0.0.1:${apiPort}`;
  const web = `http://localhost:${webPort}`;
  const emptyEnv = join(dir, 'empty.env');
  await writeFile(emptyEnv, '', { mode: 0o600 });
  // Deliberately do not inherit application/service credentials or NODE_OPTIONS.
  const env = {
    PATH: process.env.PATH ?? '',
    HOME: process.env.HOME ?? '',
    TMPDIR: process.env.TMPDIR ?? tmpdir(),
    LANG: process.env.LANG ?? 'en_US.UTF-8',
    ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot ?? '' } : {}),
    NODE_ENV: 'development',
    NEXT_TELEMETRY_DISABLED: '1',
    DOTENV_CONFIG_PATH: emptyEnv,
    DOTENV_CONFIG_OVERRIDE: 'false',
    // Next's installed environment loader recognizes this flag; explicit values below remain authoritative.
    __NEXT_PROCESSED_ENV: 'true',
    DATABASE_URL: `postgresql://diudemo:${databasePassword}@127.0.0.1:${databasePort}/diu_demo`,
    REDIS_URL: `redis://${await redis.getHost()}:${await redis.getPort()}`,
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.server.address().port),
    SMTP_USER: '',
    SMTP_PASSWORD: '',
    MAIL_FROM: 'DIU Connect Local Demo <noreply@diu.edu.bd>',
    BOOTSTRAP_ADMIN_EMAIL: '',
    SESSION_TTL_SECONDS: '86400',
    TRUST_PROXY: '0',
    PORT: String(apiPort),
    APP_ORIGIN: web,
    BACKEND_URL: api,
    FRONTEND_ORIGIN: web,
    MCP_PUBLIC_URL: api,
    NEXT_PUBLIC_MCP_URL: `${api}/mcp`,
    DIU_DEMO_MODE: '1',
    DIU_DEMO_CREDENTIALS_FILE: credentialFile,
  };
  await run(['node_modules/prisma/build/index.js', 'generate'], backend, env);
  await run(['node_modules/prisma/build/index.js', 'migrate', 'deploy'], backend, env);
  await run(['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'], backend, env);
  const { PrismaClient } = require('@prisma/client');
  const { PrismaPg } = require('@prisma/adapter-pg');
  prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
  const hash = await bcrypt.hash(password, 12);
  let adminId;
  const demoAccountIds = new Map();
  for (const account of accounts) {
    const department = await prisma.department.findUniqueOrThrow({
      where: { code: account.department },
    });
    const skills = await prisma.skill.findMany({ where: { name: { in: account.skillNames } } });
    const interests = await prisma.interest.findMany({
      where: { name: { in: account.interestNames } },
    });
    const created = await prisma.account.create({
      data: {
        email: account.email,
        passwordHash: hash,
        emailVerifiedAt: new Date(),
        profile: {
          create: {
            displayName: account.name,
            headline: account.headline,
            bio: 'This is an isolated local demonstration profile. It does not represent a real person or an official university verification.',
            visibility: 'MEMBERS',
            availabilityHours: account.role === 'student' ? 8 : 3,
            skills: { create: skills.map((skill) => ({ skillId: skill.id })) },
            interests: { create: interests.map((interest) => ({ interestId: interest.id })) },
          },
        },
        affiliations: {
          create: {
            departmentId: department.id,
            kind: account.kind,
            institutionalIdentifier: `LOCAL-DEMO-${account.role.toUpperCase()}`,
            startYear: account.role === 'student' ? 2023 : 2018,
            ...(account.role === 'alumni' ? { endYear: 2022 } : {}),
            verificationRequests: {
              create: {
                status: 'APPROVED',
                reviewedAt: new Date(),
                reviewerId: adminId ?? null,
                reviewReason:
                  'Local demonstration fixture only; not an actual university affiliation review.',
              },
            },
          },
        },
      },
    });
    demoAccountIds.set(account.role, created.id);
    if (account.role === 'admin') {
      adminId = created.id;
      const role = await prisma.accessRole.findUniqueOrThrow({ where: { code: 'ADMIN' } });
      await prisma.accountRole.create({ data: { accountId: created.id, accessRoleId: role.id } });
    }
  }
  // These are actual isolated database records, explicitly identified as examples in the feed.
  const planningSkill = await prisma.skill.findUniqueOrThrow({
    where: { name: 'Business Planning' },
  });
  const frontendSkill = await prisma.skill.findUniqueOrThrow({ where: { name: 'TypeScript' } });
  const demoDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await prisma.project.create({
    data: {
      ownerId: demoAccountIds.get('student'),
      title: 'Demo: build a campus collaboration app',
      description:
        'This is a local demonstration example, not a real recruitment request. It shows how a software engineering student can invite a business or product-planning collaborator to shape a campus application. Explore the role, submit a demonstration application from another demo account, and review it as the student owner.',
      stage: 'IDEA',
      status: 'OPEN',
      compensationKind: 'UNPAID',
      expiresAt: demoDeadline,
      roles: {
        create: {
          title: 'Business and product-planning collaborator',
          capacity: 2,
          expectedHours: 4,
          skills: { create: { skillId: planningSkill.id, isRequired: true } },
        },
      },
    },
  });
  await prisma.opportunity.create({
    data: {
      authorId: demoAccountIds.get('alumni'),
      title: 'Demo: frontend internship and mentorship',
      description:
        'This is a local demonstration example only. It is not a real vacancy, employer offer or invitation to apply. It illustrates an opportunity shared by an alumni profile, including eligibility, a deadline, relevant skills and the save-for-later workflow. No external application is required or available for this example.',
      type: 'INTERNSHIP',
      status: 'OPEN',
      locationMode: 'REMOTE',
      deadline: demoDeadline,
      eligibility:
        'Example eligibility: a DIU student exploring frontend development and project-based learning. This text describes a demo scenario only.',
      skills: { create: { skillId: frontendSkill.id } },
    },
  });
  await writeFile(
    credentialFile,
    JSON.stringify(
      {
        password,
        accounts: accounts.map(({ role, name, email }) => ({ role, name, email })),
      },
      null,
      2,
    ) + '\n',
    { mode: 0o600 },
  );
  // Import the real application while binding this demo HTTP server strictly to loopback.
  const runtime = join(dir, 'backend.mts');
  const source = (relative) => JSON.stringify(pathToFileURL(join(backend, relative)).href);
  await writeFile(
    runtime,
    `
import { createClient } from ${JSON.stringify(pathToFileURL(require.resolve('redis')).href)};
import { loadConfig } from ${source('src/config/env.ts')};
import { createPrisma } from ${source('src/config/database.ts')};
import { createMailer } from ${source('src/config/mailer.ts')};
import { createApp } from ${source('src/app.ts')};
const config=loadConfig(); const prisma=createPrisma(config.DATABASE_URL);
const redis=createClient({url:config.REDIS_URL}); redis.on('error',()=>console.error('Local demo Redis connection error'));
await Promise.all([prisma.$connect(),redis.connect()]);
const server=createApp({config,prisma,redis,mailer:createMailer(config)}).listen(config.PORT,'127.0.0.1');
let closing=false;
async function close(){if(closing)return;closing=true;const force=setTimeout(()=>process.exit(1),5000);force.unref();server.close(async()=>{await Promise.allSettled([prisma.$disconnect(),redis.quit()]);clearTimeout(force);process.exit(0);});}
process.on('SIGINT',close);process.on('SIGTERM',close);
`,
    { mode: 0o600 },
  );
  child([join(backend, 'node_modules/tsx/dist/cli.mjs'), runtime], backend, env, true);
  child(
    [
      'node_modules/next/dist/bin/next',
      'dev',
      '--hostname',
      '127.0.0.1',
      '--port',
      String(webPort),
    ],
    frontend,
    env,
    true,
  );
  await waitFor(`${api}/ready`);
  await waitFor(`${web}/login`);
  console.log(`\nDIU Connect local demo is ready: ${web}/login`);
  console.log(`Four demo profiles: ${accounts.map((account) => account.role).join(', ')}.`);
  console.log(`Private login credentials: ${credentialFile} (owner-readable only).`);
  console.log(
    'All profiles and email verification are local fixtures. No external emails are sent.',
  );
  console.log(
    'Press Ctrl+C to stop the servers and delete the disposable database, sessions and credentials.\n',
  );
  await runtimeFailure;
} catch (error) {
  console.error(
    `Local demo failed: ${error instanceof Error ? error.message : 'Unknown startup error'}`,
  );
  process.exitCode = 1;
} finally {
  await cleanup();
}
