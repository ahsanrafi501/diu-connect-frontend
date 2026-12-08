'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { ApiError, apiMutation } from '@/lib/client-api';

type Action = 'ACCEPTED' | 'REJECTED' | 'remove';

export function RequestConnection({ recipientId }: { recipientId: string }) {
  const request = useMutation({
    mutationFn: () => apiMutation('/connections', 'POST', { recipientId }),
  });
  const exists = request.error instanceof ApiError && request.error.code === 'CONNECTION_EXISTS';

  return (
    <div className="space-y-2">
      {request.isSuccess || exists ? (
        <>
          <p className="text-sm" role="status">
            {request.isSuccess
              ? 'Connection request sent.'
              : 'You already have a connection or pending request.'}
          </p>
          <Link className="site-link" href="/connections">
            View connections
          </Link>
        </>
      ) : (
        <>
          <Button disabled={request.isPending} onClick={() => request.mutate()} type="button">
            {request.isPending ? 'Sending…' : 'Request connection'}
          </Button>
          {request.error && (
            <p className="form-error" role="alert">
              {request.error.message}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export function ManageConnection({
  id,
  incoming,
  pending,
}: {
  id: string;
  incoming: boolean;
  pending: boolean;
}) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const manage = useMutation({
    mutationFn: (action: Action) =>
      action === 'remove'
        ? apiMutation('/connections/' + id, 'DELETE')
        : apiMutation('/connections/' + id + '/response', 'POST', { decision: action }),
    onSuccess: () => startTransition(() => router.refresh()),
  });
  const busy = manage.isPending || refreshing;

  return (
    <div className="space-y-2">
      <div aria-busy={busy} className="flex flex-wrap gap-2">
        {pending && incoming ? (
          <>
            <Button disabled={busy} onClick={() => manage.mutate('ACCEPTED')} type="button">
              Accept
            </Button>
            <Button
              disabled={busy}
              onClick={() => manage.mutate('REJECTED')}
              type="button"
              variant="outline"
            >
              Decline
            </Button>
          </>
        ) : (
          <Button
            disabled={busy}
            onClick={() => manage.mutate('remove')}
            type="button"
            variant="outline"
          >
            {pending ? 'Cancel request' : 'Remove connection'}
          </Button>
        )}
      </div>
      {manage.error && (
        <p className="form-error" role="alert">
          {manage.error.message}
        </p>
      )}
    </div>
  );
}
