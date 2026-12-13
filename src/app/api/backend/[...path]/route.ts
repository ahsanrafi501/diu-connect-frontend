import { NextRequest, NextResponse } from 'next/server';
const rules: [RegExp, string[]][] = [
  [
    /^auth\/(register|login|verify-email|resend-verification|forgot-password|reset-password)$/,
    ['POST'],
  ],
  [/^auth\/me$/, ['GET']],
  [/^auth\/(logout|logout-all)$/, ['POST']],
  [/^catalog$/, ['GET']],
  [/^posts$/, ['GET', 'POST']],
  [/^posts\/[a-f0-9-]{36}$/, ['GET', 'PATCH', 'DELETE']],
  [/^posts\/[a-f0-9-]{36}\/like$/, ['PUT', 'DELETE']],
  [/^posts\/[a-f0-9-]{36}\/comments$/, ['GET', 'POST']],
  [/^post-comments\/[a-f0-9-]{36}$/, ['PATCH', 'DELETE']],
  [/^profiles$/, ['GET']],
  [/^profiles\/me$/, ['GET', 'PUT', 'PATCH']],
  [/^profiles\/me\/photo$/, ['PUT']],
  [/^profiles\/[a-f0-9-]{36}$/, ['GET']],
  [/^affiliations$/, ['GET', 'POST']],
  [/^projects$/, ['GET', 'POST']],
  [/^projects\/mine$/, ['GET']],
  [/^projects\/[a-f0-9-]{36}$/, ['GET', 'PATCH']],
  [/^projects\/[a-f0-9-]{36}\/close$/, ['POST']],
  [/^project-roles\/[a-f0-9-]{36}\/applications$/, ['POST']],
  [/^applications$/, ['GET']],
  [/^applications\/[a-f0-9-]{36}\/(withdraw|decision)$/, ['POST']],
  [/^opportunities$/, ['GET', 'POST']],
  [/^opportunities\/saved$/, ['GET']],
  [/^opportunities\/[a-f0-9-]{36}$/, ['GET', 'PATCH']],
  [/^opportunities\/[a-f0-9-]{36}\/close$/, ['POST']],
  [/^opportunities\/[a-f0-9-]{36}\/save$/, ['PUT', 'DELETE']],
  [/^connections$/, ['GET', 'POST']],
  [/^connections\/[a-f0-9-]{36}$/, ['DELETE']],
  [/^connections\/[a-f0-9-]{36}\/response$/, ['POST']],
  [/^conversations$/, ['GET', 'POST']],
  [/^conversations\/recipients$/, ['GET']],
  [/^conversations\/[a-f0-9-]{36}$/, ['GET']],
  [/^conversations\/[a-f0-9-]{36}\/messages$/, ['GET', 'POST']],
  [/^reports$/, ['POST']],
  [/^moderation\/(verifications|reports)$/, ['GET']],
  [/^moderation\/(verifications|reports)\/[a-f0-9-]{36}\/decision$/, ['POST']],
  [/^mcp-links$/, ['GET']],
  [/^mcp-links\/[a-f0-9-]{36}$/, ['DELETE']],
];
const tooLarge = () =>
  NextResponse.json(
    { error: { code: 'TOO_LARGE', message: 'Request is too large' } },
    { status: 413, headers: { 'Cache-Control': 'private, no-store' } },
  );
async function proxy(req: NextRequest, context: RouteContext<'/api/backend/[...path]'>) {
  const { path: parts } = await context.params;
  const path = parts.join('/');
  if (
    parts.some((part) => !/^[a-z0-9-]+$/.test(part)) ||
    !rules.some(([pattern, methods]) => pattern.test(path) && methods.includes(req.method))
  )
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Route not found' } },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } },
    );
  const origin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000';
  const unsafe = req.method !== 'GET';
  if (unsafe && req.headers.get('origin') !== origin)
    return NextResponse.json(
      { error: { code: 'ORIGIN_DENIED', message: 'Request origin is not allowed' } },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } },
    );
  const headers: Record<string, string> = { Origin: origin, 'Content-Type': 'application/json' };
  const token = req.cookies.get('diu_session')?.value;
  if (token) headers.Cookie = `diu_session=${encodeURIComponent(token)}`;
  const csrf = req.headers.get('x-csrf-token');
  if (csrf) headers['X-CSRF-Token'] = csrf;
  let body: string | undefined;
  if (unsafe) {
    const imageUpload = path === 'profiles/me/photo' || /^posts(?:\/[a-f0-9-]{36})?$/.test(path);
    const maxBytes = imageUpload ? 1_048_576 : 65536;
    if (Number(req.headers.get('content-length') ?? 0) > maxBytes) return tooLarge();
    const reader = req.body?.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    if (reader) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > maxBytes) {
            await reader.cancel();
            return tooLarge();
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
    }
    body = Buffer.concat(chunks).toString('utf8');
  }

  try {
    const url = new URL(
      `/api/v1/${parts.map(encodeURIComponent).join('/')}`,
      process.env.BACKEND_URL ?? 'http://localhost:4000',
    );
    url.search = req.nextUrl.search;
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(
        path === 'profiles/me/photo' || /^posts(?:\/[a-f0-9-]{36})?$/.test(path) ? 45000 : 15000,
      ),
    });
    if (upstream.status >= 300 && upstream.status < 400) throw new Error('Unexpected API redirect');
    const response = new NextResponse(upstream.status === 204 ? null : await upstream.text(), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
    });
    for (const cookie of upstream.headers.getSetCookie()) {
      if (cookie.startsWith('diu_session=')) response.headers.append('Set-Cookie', cookie);
    }
    return response;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'DIU Connect is temporarily unavailable. Please try again.',
        },
      },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
