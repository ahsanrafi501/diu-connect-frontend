'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';

export function PasswordResetForm() {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState<{ email: string; resetId: string } | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const request = useMutation({
    mutationFn: async () => {
      const normalized = email.trim().toLowerCase();
      const result = await apiMutation<{ resetId: string }>('/auth/forgot-password', 'POST', {
        email: normalized,
      });
      setPending({ email: normalized, resetId: result.resetId });
    },
  });
  const reset = useMutation({
    mutationFn: async () => {
      if (!pending) throw new Error('Request a reset code first.');
      if (password !== confirm) throw new Error('The passwords do not match.');
      if (new TextEncoder().encode(password).byteLength > 72)
        throw new Error('Use at most 72 UTF-8 bytes for your password.');
      await apiMutation('/auth/reset-password', 'POST', { ...pending, code, password });
    },
    onSuccess: () => {
      setPassword('');
      setConfirm('');
      setCode('');
    },
  });
  const busy = request.isPending || reset.isPending;
  const error = request.error ?? reset.error;
  if (reset.isSuccess)
    return (
      <div className="space-y-4">
        <p role="status">
          Your password has been updated. Sign in with your new password. Previous website sessions
          and connected apps have been revoked.
        </p>
        <Link className="site-link" href="/login">
          Back to sign in
        </Link>
      </div>
    );
  return (
    <div className="space-y-5">
      {!pending ? (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) request.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="reset-email">University email</Label>
            <Input
              className="h-11"
              id="reset-email"
              type="email"
              autoComplete="username"
              required
              disabled={busy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error.message}
            </p>
          )}
          <Button className="h-11 w-full" disabled={busy} type="submit">
            {busy ? 'Requesting code…' : 'Send reset code'}
          </Button>
        </form>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) reset.mutate();
          }}
        >
          <p role="status" className="text-sm text-muted-foreground">
            If {pending.email} belongs to an active, verified account, a reset code has been sent.
            Check your inbox and Spam folder. Codes expire in 10 minutes. Keep this page open.
          </p>
          <div className="space-y-2">
            <Label htmlFor="reset-code">Reset code</Label>
            <Input
              className="h-11"
              id="reset-code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              disabled={busy}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput
              className="h-11"
              id="new-password"
              visibilityLabel="new password"
              autoComplete="new-password"
              minLength={12}
              maxLength={72}
              required
              disabled={busy}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Use at least 12 characters, up to 72 UTF-8 bytes.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <PasswordInput
              className="h-11"
              id="confirm-password"
              visibilityLabel="confirmed password"
              autoComplete="new-password"
              required
              disabled={busy}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error.message}
            </p>
          )}
          <Button className="h-11 w-full" disabled={busy} type="submit">
            {busy ? 'Updating password…' : 'Update password'}
          </Button>
          <Button
            className="w-full"
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              setPending(null);
              setCode('');
              setPassword('');
              setConfirm('');
              request.reset();
              reset.reset();
            }}
          >
            Request another code or change email
          </Button>
          <p className="text-sm text-muted-foreground">
            Wait at least one minute before requesting another code. Existing sessions and connected
            apps are revoked when your password changes.
          </p>
        </form>
      )}
      <Link className="site-link block text-sm" href="/login">
        Back to sign in
      </Link>
    </div>
  );
}
