import 'server-only';

export function getMcpEndpoint() {
  const value =
    process.env.NEXT_PUBLIC_MCP_URL ??
    (process.env.NODE_ENV === 'development' ? 'http://localhost:4000/mcp' : '');
  const url = URL.parse(value);
  if (
    !url ||
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/mcp' ||
    url.search ||
    url.hash ||
    (process.env.NODE_ENV === 'production' && url.protocol !== 'https:')
  )
    return null;
  return url.href;
}
