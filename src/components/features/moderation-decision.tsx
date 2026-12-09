'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiMutation } from '@/lib/client-api';

export function ModerationDecision({
  id,
  kind,
  accountTarget = false,
}: {
  id: string;
  kind: 'verifications' | 'reports';
  accountTarget?: boolean;
}) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const verification = kind === 'verifications';
  const save = useMutation({
    mutationFn: ({ action, note }: { action: string; note: string }) =>
      apiMutation(
        '/moderation/' + kind + '/' + id + '/decision',
        'POST',
        verification ? { decision: action, reason: note } : { type: action, notes: note },
      ),
    onSuccess: () => startTransition(() => router.refresh()),
  });
  const busy = save.isPending || refreshing || save.isSuccess;

  return (
    <details className="space-y-3">
      <summary className="site-link cursor-pointer">
        Review {verification ? 'affiliation' : 'report'}
      </summary>
      <form
        className="space-y-3"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const values = new FormData(event.currentTarget);
          save.mutate({
            action: String(values.get('action')),
            note: String(values.get('note')).trim(),
          });
        }}
      >
        <div className="space-y-2">
          <Label htmlFor={'action-' + id}>Decision</Label>
          <select
            className="profile-select"
            defaultValue=""
            disabled={busy}
            id={'action-' + id}
            name="action"
            required
          >
            <option disabled value="">
              Select a decision
            </option>
            {verification ? (
              <>
                <option value="APPROVED">Approve affiliation</option>
                <option value="REJECTED">Reject affiliation</option>
              </>
            ) : (
              <>
                <option value="NO_ACTION">Dismiss report</option>
                {accountTarget ? (
                  <option value="SUSPEND_ACCOUNT">Suspend account</option>
                ) : (
                  <option value="REMOVE_CONTENT">Remove content</option>
                )}
              </>
            )}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={'note-' + id}>
            {verification ? 'Review reason' : 'Moderation notes'}
          </Label>
          <Textarea
            disabled={busy}
            id={'note-' + id}
            name="note"
            minLength={10}
            maxLength={verification ? 2000 : 3000}
            required
            rows={3}
          />
        </div>
        {save.error && (
          <p className="form-error" role="alert">
            {save.error.message}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? 'Recording…' : 'Record decision'}
        </Button>
      </form>
    </details>
  );
}
