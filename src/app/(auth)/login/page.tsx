import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/features/sign-in-form';
import { getSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Sign in' };

export default async function Login() {
  if (await getSession()) redirect('/dashboard');

  return (
    <>
      <h1>Sign in</h1>
      <p className="auth-description">Use your Daffodil International University account.</p>
      <SignInForm />
    </>
  );
}
