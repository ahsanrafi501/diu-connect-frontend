'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiMutation } from '@/lib/client-api';

export function CloseListing({ id, kind }: { id: string; kind: 'project' | 'opportunity' }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const close = useMutation({
    mutationFn: () =>
      apiMutation(
        (kind === 'project' ? '/projects/' : '/opportunities/') + id + '/close',
        'POST',
        {},
      ),
    onSuccess: () => router.refresh(),
  });
  const busy = close.isPending || close.isSuccess;

  if (!confirm) {
    return (
      <Button type="button" variant="outline" onClick={() => setConfirm(true)}>
        Close {kind}
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm">
        {kind === 'project'
          ? 'Closing this project ends recruitment for all its roles.'
          : 'Closing this opportunity takes it out of discovery.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} type="button" onClick={() => close.mutate()}>
          {busy ? 'Closing…' : 'Confirm close'}
        </Button>
        <Button
          disabled={busy}
          type="button"
          variant="outline"
          onClick={() => {
            close.reset();
            setConfirm(false);
          }}
        >
          Cancel
        </Button>
      </div>
      {close.error && (
        <p className="form-error" role="alert">
          {close.error.message}
        </p>
      )}
    </div>
  );
}
