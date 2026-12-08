import type { Metadata } from 'next';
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
      <section aria-labelledby="sessions-title" className="settings-section">
        <h2 id="sessions-title">Sessions</h2>
        <p>End all active DIU Connect website sessions, including this one.</p>
        <SignOutButton allDevices />
      </section>
    </section>
  );
}
