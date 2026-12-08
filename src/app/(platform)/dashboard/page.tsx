import type { Metadata } from 'next';
import { SignOutButton } from '@/components/features/sign-out-button';
import { Brand } from '@/components/shell/brand';
import { requireSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default async function Dashboard() {
  const { account } = await requireSession();

  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand href="/dashboard" />
        </div>
      </header>
      <main className="auth-main page-width" id="main-content" tabIndex={-1}>
        <div className="auth-card">
          <h1>Your account</h1>
          <dl className="account-details">
            <dt>University email</dt>
            <dd>{account.email}</dd>
          </dl>
          <SignOutButton />
        </div>
      </main>
    </>
  );
}
