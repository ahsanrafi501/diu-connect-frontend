'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';
import { clearPendingRegistration, requirePendingRegistration } from '@/lib/registration-state';

export function VerifyEmailForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const verify = useMutation({
    mutationFn: async () => {
      await apiMutation('/auth/verify-email', 'POST', { ...requirePendingRegistration(), code });
      clearPendingRegistration();
    },
    onSuccess: () => router.replace('/login?verified=1'),
  });
  const resend = useMutation({
    mutationFn: () =>
      apiMutation('/auth/resend-verification', 'POST', requirePendingRegistration()),
  });
  const busy = verify.isPending || verify.isSuccess || resend.isPending;
  const error = verify.error ?? resend.error;

  return (
    <form
      className="space-y-5"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (busy) return;
        resend.reset();
        verify.mutate();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="code">Verification code</Label>
        <Input
          autoComplete="one-time-code"
          className="h-11"
          disabled={busy}
          id="code"
          inputMode="numeric"
          name="code"
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          pattern="[0-9]{6}"
          required
          type="text"
          value={code}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error.message}
        </p>
      )}
      {resend.isSuccess && (
        <p className="text-sm text-muted-foreground" role="status">
          If the account needs verification, a code has been sent. Wait at least one minute between
          requests.
        </p>
      )}
      <Button className="h-11 w-full" disabled={busy} type="submit">
        {verify.isPending || verify.isSuccess ? 'Verifying…' : 'Verify email'}
      </Button>
      <Button
        className="h-11 w-full"
        disabled={busy}
        onClick={() => {
          verify.reset();
          resend.mutate();
        }}
        type="button"
        variant="outline"
      >
        {resend.isPending ? 'Requesting code…' : 'Resend code'}
      </Button>
    </form>
  );
}
