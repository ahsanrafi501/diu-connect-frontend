import type { Metadata } from 'next';
import { requireSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Your account' };

export default async function Dashboard() {
  const { account } = await requireSession();

  return (
    <section aria-labelledby="account-title" className="member-panel">
      <h1 id="account-title">Your account</h1>
      <dl className="account-details">
        <dt>University email</dt>
        <dd>{account.email}</dd>
      </dl>
    </section>
  );
}
