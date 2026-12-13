'use client';
import axios from 'axios';
import { ApiError } from './api-error';
import type { SessionDTO } from './types';
const client = axios.create({
  baseURL: '/api/backend',
  allowAbsoluteUrls: false,
  withCredentials: true,
  timeout: 15000,
});
function failure(error: unknown): never {
  if (axios.isAxiosError(error)) {
    throw new ApiError(
      error.response?.status ?? 503,
      error.response?.data?.error?.code ?? 'REQUEST_FAILED',
      error.response?.data?.error?.message ?? 'Unable to reach DIU Connect. Please try again.',
    );
  }
  throw error;
}
export async function apiGet<T>(path: string): Promise<T> {
  try {
    return (await client.get<{ data: T }>(path)).data.data;
  } catch (error) {
    return failure(error);
  }
}
export async function apiMutation<T>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  try {
    const publicAuth = [
      '/auth/register',
      '/auth/resend-verification',
      '/auth/verify-email',
      '/auth/login',
      '/auth/forgot-password',
      '/auth/reset-password',
    ].includes(path);
    const headers: Record<string, string> = {};
    if (!publicAuth) {
      const session = await apiGet<SessionDTO>('/auth/me');
      headers['X-CSRF-Token'] = session.csrfToken;
    }
    const result = await client.request<{ data: T }>({
      url: path,
      method,
      data: body,
      headers,
      ...(path === '/profiles/me/photo' || /^\/posts(?:\/[a-f0-9-]{36})?$/.test(path)
        ? { timeout: 45000 }
        : {}),
    });
    return result.status === 204 ? (undefined as T) : result.data.data;
  } catch (error) {
    return failure(error);
  }
}
export { ApiError };
