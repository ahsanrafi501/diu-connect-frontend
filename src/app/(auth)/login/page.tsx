import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/features/sign-in-form';
import { getSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: PageProps<'/login'>) {
  const [session, query] = await Promise.all([getSession(), searchParams]);
  if (session) redirect('/dashboard');

  return (
    <>
      <h1>Sign in</h1>
      <p className="auth-description">Use your Daffodil International University account.</p>
      {query.verified === '1' && (
        <p className="mb-5 text-sm text-primary" role="status">
          Email verified. You can now sign in.
        </p>
      )}
      <SignInForm />
      <p className="auth-alternative">
        New to DIU Connect? <Link href="/register">Create an account</Link>
      </p>
    </>
  );
}
