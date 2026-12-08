import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/features/register-form';
import { getSession } from '@/lib/server-api';

export const metadata: Metadata = { title: 'Create an account' };

export default async function Register() {
  if (await getSession()) redirect('/dashboard');

  return (
    <>
      <h1>Create an account</h1>
      <p className="auth-description">We’ll send a verification code to your DIU email.</p>
      <RegisterForm />
      <p className="auth-alternative">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </>
  );
}
