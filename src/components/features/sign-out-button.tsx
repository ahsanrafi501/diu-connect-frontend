'use client';

import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { apiMutation } from '@/lib/client-api';

export function SignOutButton({ allDevices = false }: { allDevices?: boolean }) {
  const signOut = useMutation({
    mutationFn: () =>
      apiMutation<{ loggedOut: boolean }>(
        allDevices ? '/auth/logout-all' : '/auth/logout',
        'POST',
        {},
      ),
    onSuccess: () => window.location.replace('/login'),
  });
  const submitting = signOut.isPending || signOut.isSuccess;

  return (
    <div className="space-y-3">
      <Button
        className="h-11"
        disabled={submitting}
        onClick={() => signOut.mutate()}
        type="button"
        variant="outline"
      >
        {submitting ? 'Signing out…' : allDevices ? 'Sign out on all devices' : 'Sign out'}
      </Button>
      {signOut.error && (
        <p className="form-error" role="alert">
          {signOut.error.message}
        </p>
      )}
    </div>
  );
}
