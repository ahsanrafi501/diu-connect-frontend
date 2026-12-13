import type { Metadata } from 'next';
import Link from 'next/link';
import { CopyMcpEndpoint, RevokeMcpLink } from '@/components/features/connected-app-actions';
import { apiGet, requireSession } from '@/lib/server-api';
import type { McpLink } from '@/lib/types';
import { getMcpEndpoint } from '@/lib/mcp-endpoint';

export const metadata: Metadata = { title: 'Connected apps' };
const linkedDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Dhaka',
});

export default async function ConnectedApps() {
  await requireSession();
  const links = await apiGet<McpLink[]>('/mcp-links');
  const endpoint = getMcpEndpoint();

  return (
    <section aria-labelledby="connected-apps-title" className="member-panel space-y-5">
      <Link className="site-link" href="/settings">
        Back to settings
      </Link>
      <h1 id="connected-apps-title">Connected apps</h1>
      <section aria-labelledby="mcp-title" className="settings-section">
        <h2 id="mcp-title">Connect an MCP client</h2>
        {endpoint ? (
          <>
            <p>
              Add this endpoint in a remote MCP client that supports OAuth, then review the
              requested permissions on the DIU Connect consent page.
            </p>
            <CopyMcpEndpoint endpoint={endpoint} />
            <Link className="site-link" href="/connect-chatgpt">
              ChatGPT connection guide
            </Link>
          </>
        ) : (
          <p>The public MCP endpoint hasn’t been configured for this site.</p>
        )}
      </section>
      <section aria-labelledby="links-title" className="settings-section">
        <h2 id="links-title">Account links</h2>
        {links.length === 0 ? (
          <p>You have no connected apps.</p>
        ) : (
          <ul className="divide-y divide-border">
            {links.map((link) => (
              <li className="space-y-2 py-3" key={link.id}>
                <h3 className="text-sm font-semibold">
                  MCP link <span className="font-mono">{link.id.slice(0, 8)}</span>
                </h3>
                <p>
                  Linked{' '}
                  <time dateTime={link.linkedAt}>{linkedDate.format(new Date(link.linkedAt))}</time>
                </p>
                {link.revokedAt ? (
                  <p>
                    Revoked{' '}
                    <time dateTime={link.revokedAt}>
                      {linkedDate.format(new Date(link.revokedAt))}
                    </time>
                  </p>
                ) : (
                  <RevokeMcpLink id={link.id} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
