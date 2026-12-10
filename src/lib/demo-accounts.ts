import 'server-only';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';

const demoRoles = ['admin', 'student', 'faculty', 'alumni'] as const;
const demoFile = z.object({
  password: z.string().regex(/^Demo-[A-Za-z0-9_-]{24}!$/),
  accounts: z.array(z.object({ role: z.enum(demoRoles), email: z.email() })).length(4),
});

export interface DemoAccountOption {
  role: (typeof demoRoles)[number];
  email: string;
  password: string;
}

export async function getDemoAccounts(): Promise<DemoAccountOption[]> {
  const file = process.env.DIU_DEMO_CREDENTIALS_FILE;
  if (process.env.NODE_ENV !== 'development' || process.env.DIU_DEMO_MODE !== '1' || !file)
    return [];
  const backend = URL.parse(process.env.BACKEND_URL ?? '');
  if (backend?.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(backend.hostname))
    return [];

  try {
    const result = demoFile.safeParse(JSON.parse(await readFile(file, 'utf8')));
    if (!result.success) return [];
    const { accounts, password } = result.data;
    if (new Set(accounts.map(({ role }) => role)).size !== demoRoles.length) return [];
    if (accounts.some(({ role, email }) => email !== 'demo.' + role + '@diu.edu.bd')) return [];
    return accounts.map(({ role, email }) => ({ role, email, password }));
  } catch {
    return [];
  }
}
