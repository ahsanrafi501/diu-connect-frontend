'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';
import type { DemoAccountOption } from '@/lib/demo-accounts';
import type { SessionDTO } from '@/lib/types';

export function SignInForm({ demoAccounts }: { demoAccounts: DemoAccountOption[] }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useMutation({
    mutationFn: async () => {
      const universityEmail = email.trim().toLowerCase();
      if (!universityEmail.endsWith('@diu.edu.bd')) {
        throw new Error('Enter your @diu.edu.bd email address.');
      }
      await apiMutation<SessionDTO>('/auth/login', 'POST', { email: universityEmail, password });
    },
    onSuccess: () => window.location.replace('/dashboard'),
  });
  const submitting = signIn.isPending || signIn.isSuccess;

  return (
    <form
      className="space-y-5"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitting) signIn.mutate();
      }}
    >
      {demoAccounts.length > 0 && (
        <fieldset className="space-y-2 rounded-lg border border-border p-3">
          <legend className="px-1 text-sm font-semibold">Local demo accounts</legend>
          <p className="text-sm text-muted-foreground">
            Choose a role to fill in the sign-in details.
          </p>
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((account) => (
              <Button
                className="capitalize"
                disabled={submitting}
                key={account.role}
                type="button"
                variant="outline"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  signIn.reset();
                }}
              >
                {account.role}
              </Button>
            ))}
          </div>
        </fieldset>
      )}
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
        <Input
          autoComplete="current-password"
          className="h-11"
          disabled={submitting}
          id="password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </div>
      {signIn.error && (
        <p className="form-error" role="alert">
          {signIn.error.message}
        </p>
      )}
      <Button className="h-11 w-full" disabled={submitting} type="submit">
        {submitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
