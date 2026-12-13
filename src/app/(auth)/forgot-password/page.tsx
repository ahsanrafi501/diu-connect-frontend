import type { Metadata } from 'next';
import { PasswordResetForm } from '@/components/features/password-reset-form';

export const metadata: Metadata = { title: 'Reset password' };
export default function ForgotPassword() {
  return (
    <>
      <h1>Reset your password</h1>
      <p className="auth-description">
        Use your verified @diu.edu.bd email to recover your DIU Connect account.
      </p>
      <PasswordResetForm />
    </>
  );
}
