import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { VerifyEmailForm } from '@/components/features/verify-email-form';
import { getSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Verify your email' };

export default async function VerifyEmail() {
  if (await getSession()) redirect('/dashboard');

  return (
    <>
      <h1>Verify your email</h1>
      <p className="auth-description">
        Enter the six-digit code from your DIU inbox. Use the same tab where you registered.
      </p>
      <VerifyEmailForm />
      <p className="auth-alternative">
        Need to start over? <Link href="/register">Return to registration</Link>
      </p>
    </>
  );
}
