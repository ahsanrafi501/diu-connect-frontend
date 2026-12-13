'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';
import { savePendingRegistration } from '@/lib/registration-state';

export function RegisterForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const register = useMutation({
    mutationFn: async () => {
      const universityEmail = email.trim().toLowerCase();
      if (!universityEmail.endsWith('@diu.edu.bd')) {
        throw new Error('Enter your @diu.edu.bd email address.');
      }
      if (new TextEncoder().encode(password).byteLength > 72) {
        throw new Error('Use a password of at most 72 UTF-8 bytes.');
      }

      const { registrationId } = await apiMutation<{ registrationId: string }>(
        '/auth/register',
        'POST',
        { email: universityEmail, password },
      );
      savePendingRegistration({ email: universityEmail, registrationId });
    },
    onSuccess: () => {
      setPassword('');
      router.push('/verify-email');
    },
  });
  const submitting = register.isPending || register.isSuccess;

  return (
    <form
      className="space-y-5"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitting) register.mutate();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="email">University email</Label>
        <Input
          aria-describedby="email-hint"
          autoComplete="username"
          className="h-11"
          disabled={submitting}
          id="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        <p className="text-sm text-muted-foreground" id="email-hint">
          Your email must end in @diu.edu.bd.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          aria-describedby="password-hint"
          autoComplete="new-password"
          className="h-11"
          disabled={submitting}
          id="password"
          maxLength={72}
          minLength={12}
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          value={password}
        />
        <p className="text-sm text-muted-foreground" id="password-hint">
          Use at least 12 characters and at most 72 UTF-8 bytes.
        </p>
      </div>
      {register.error && (
        <p className="form-error" role="alert">
          {register.error.message}
        </p>
      )}
      <Button className="h-11 w-full" disabled={submitting} type="submit">
        {submitting ? 'Sending code…' : 'Send verification code'}
      </Button>
    </form>
  );
}
