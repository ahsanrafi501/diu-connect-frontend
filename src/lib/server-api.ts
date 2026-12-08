import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { ApiError } from './api-error';
import type { SessionDTO } from './types';
const base = () => process.env.BACKEND_URL ?? 'http://localhost:4000';
export async function apiGet<T>(path: string): Promise<T> {
  const pathname = path.split('?', 1)[0] ?? '';
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i.test(pathname) || path.includes('#'))
    throw new Error('Invalid backend path');
  const token = (await cookies()).get('diu_session')?.value;
  let response: Response;
  try {
    response = await fetch(`${base()}/api/v1${path}`, {
      headers: token ? { Cookie: `diu_session=${encodeURIComponent(token)}` } : {},
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ApiError(
      503,
      'BACKEND_UNAVAILABLE',
      'DIU Connect is temporarily unavailable. Please try again.',
    );
  }
  const body = await response.json();
  if (!response.ok)
    throw new ApiError(
      response.status,
      body.error?.code ?? 'REQUEST_FAILED',
      body.error?.message ?? 'The request could not be completed',
    );
  return body.data as T;
}
export const getSession = cache(async (): Promise<SessionDTO | null> => {
  if (!(await cookies()).has('diu_session')) return null;
  try {
    return await apiGet<SessionDTO>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status)) return null;
    throw error;
  }
});
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}
export { ApiError };
