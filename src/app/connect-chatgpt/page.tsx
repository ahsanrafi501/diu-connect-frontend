import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/shell/brand';
import { CopyMcpEndpoint } from '@/components/features/connected-app-actions';
import { getMcpEndpoint } from '@/lib/mcp-endpoint';

export const metadata: Metadata = { title: 'Connect with ChatGPT' };

export default function ConnectChatGPT() {
  const endpoint = getMcpEndpoint();
  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand />
          <Link className="site-link" href="/login">
            Sign in
          </Link>
        </div>
      </header>
      <main className="page-width py-10" id="main-content" tabIndex={-1}>
        <article className="member-panel mx-auto max-w-3xl space-y-8">
          <div className="space-y-3">
            <h1>Connect DIU Connect with ChatGPT</h1>
            <p>
              Use your own DIU Connect account to read your profile, discover collaborators and
              review profile changes from ChatGPT.
            </p>
            <p className="text-sm text-muted-foreground">
              Custom MCP connections must be available in your ChatGPT account or workspace. If the
              option is missing, ask your workspace administrator. You can continue using all
              website features without connecting ChatGPT.
            </p>
          </div>
          <section className="space-y-3" aria-labelledby="connection-start">
            <h2 id="connection-start">1. Prepare your DIU account</h2>
            <p>
              <Link className="site-link" href="/register">
                Create an account
              </Link>{' '}
              using your @diu.edu.bd email and verify the code sent to your inbox. Complete your
              profile and submit your academic affiliation for review to use network search.
            </p>
            <p>
              Each person signs in separately. Your connection can access your own profile and the
              network records your account is permitted to see.
            </p>
          </section>
          <section className="space-y-3" aria-labelledby="connection-add">
            <h2 id="connection-add">2. Add the server in ChatGPT</h2>
            <p>
              On ChatGPT web, open Plugins, select the plus button and choose Add custom MCP server.
              Some accounts show this under Settings → Apps → Create.
            </p>
            <p>
              Use the name <strong>DIU Connect</strong>, choose <strong>OAuth</strong>{' '}
              authentication and paste this endpoint:
            </p>
            {endpoint ? (
              <CopyMcpEndpoint endpoint={endpoint} />
            ) : (
              <p>The public connection endpoint is not configured yet.</p>
            )}
            <p>
              Use dynamic client registration if asked. No client secret or API key is needed. Sign
              in on the DIU Connect consent page, review the requested permissions and approve the
              connection if you agree.
            </p>
            <details className="space-y-2">
              <summary className="site-link cursor-pointer">
                If ChatGPT asks for OAuth scopes
              </summary>
              <p className="wrap-anywhere font-mono text-sm">
                profiles:read network:search profiles:write posts:write messages:read messages:write
                offline_access
              </p>
              <p>
                Profile reading and network search are separate permissions. Profile updates need
                profiles:write; offline access allows the connection to renew its login. Read-only
                connections can omit profiles:write.
              </p>
            </details>
          </section>
          <section className="space-y-3" aria-labelledby="connection-use">
            <h2 id="connection-use">3. Try your connection</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>“Show my DIU Connect profile.”</li>
              <li>“Find DIU members interested in TypeScript.”</li>
              <li>“Prepare a change to my profile headline.”</li>
              <li>“Read my conversation with Nadia, including my sent messages.”</li>
              <li>“Reply to her last message that I can join the team.”</li>
            </ul>
            <p>
              For a profile change, open the approval link, review the exact change and approve it.
              Return to ChatGPT to save it. Preparing or approving a proposal alone does not save
              the change.
            </p>
            <p>
              Direct messages need messages:read to read your private history and messages:write to
              send the text or reply you request. Refresh tools and reconnect to approve these
              permissions. Message sending does not need a separate browser approval each time;
              profile and post changes still do. You can message any verified DIU member without
              sending a connection request.
            </p>
            <p>
              If your profile is empty, create it on the website or ask ChatGPT to prepare your
              first profile with your display name. Network search stays unavailable until your
              academic affiliation is approved.
            </p>
          </section>
          <section className="space-y-3" aria-labelledby="connection-help">
            <h2 id="connection-help">Manage access and troubleshoot</h2>
            <p>
              To disconnect, open{' '}
              <Link className="site-link" href="/settings/connected-apps">
                Settings → Connected apps
              </Link>{' '}
              and revoke the link. Reconnect if your permission grant expires or you need additional
              permissions.
            </p>
            <p>
              If tools are missing, confirm that you completed OAuth approval, select DIU Connect in
              your chat and try a new conversation. If the account still cannot discover tools,
              review its MCP connection status rather than sharing passwords or database
              credentials.
            </p>
            <a
              className="site-link"
              href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt"
              target="_blank"
              rel="noreferrer"
            >
              Official ChatGPT connection instructions
            </a>
          </section>
        </article>
      </main>
    </>
  );
}
