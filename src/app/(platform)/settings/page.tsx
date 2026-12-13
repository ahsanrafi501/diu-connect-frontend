import type { Metadata } from 'next';
import Link from 'next/link';
import { SignOutButton } from '@/components/features/sign-out-button';
import { requireSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Settings' };

export default async function Settings() {
  const { account } = await requireSession();

  return (
    <section aria-labelledby="settings-title" className="member-panel">
      <h1 id="settings-title">Settings</h1>
      <dl className="account-details">
        <dt>University email</dt>
        <dd>{account.email}</dd>
      </dl>
      <section aria-labelledby="install-title" className="settings-section">
        <h2 id="install-title">Mobile app</h2>
        <p>Add DIU Connect to your home screen and open it in its own app window.</p>
        <Link className="site-link" href="/install">
          Install DIU Connect
        </Link>
      </section>
      <section aria-labelledby="sessions-title" className="settings-section">
        <h2 id="sessions-title">Sessions</h2>
        <p>End all active DIU Connect website sessions, including this one.</p>
        <SignOutButton allDevices />
      </section>
      <section aria-labelledby="apps-title" className="settings-section mt-5">
        <h2 id="apps-title">Connected apps</h2>
        <p>View the MCP endpoint and manage app access to your account.</p>
        <Link className="site-link" href="/settings/connected-apps">
          Manage connected apps
        </Link>
      </section>
    </section>
  );
}
