'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiMutation } from '@/lib/client-api';

export function ApplyForRole({ roleId }: { roleId: string }) {
  const apply = useMutation({
    mutationFn: (introduction: string) =>
      apiMutation('/project-roles/' + roleId + '/applications', 'POST', { introduction }),
  });
  const fieldId = 'introduction-' + roleId;

  if (apply.isSuccess) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-primary" role="status">
          Application submitted.
        </p>
        <Link className="site-link" href="/applications">
          Track applications
        </Link>
      </div>
    );
  }

  return (
    <details className="space-y-3">
      <summary className="site-link cursor-pointer">Apply for this role</summary>
      <form
        className="space-y-3"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (apply.isPending) return;
          const introduction = String(
            new FormData(event.currentTarget).get('introduction') ?? '',
          ).trim();
          apply.mutate(introduction);
        }}
      >
        <Label htmlFor={fieldId}>Introduce yourself</Label>
        <Textarea
          disabled={apply.isPending}
          id={fieldId}
          name="introduction"
          minLength={20}
          maxLength={3000}
          required
          rows={3}
        />
        {apply.error && (
          <p className="form-error" role="alert">
            {apply.error.message}
          </p>
        )}
        <Button className="h-10" disabled={apply.isPending} type="submit">
          {apply.isPending ? 'Submitting…' : 'Submit application'}
        </Button>
      </form>
    </details>
  );
}

type Decision = 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN';

export function ManageApplication({ id, isOwner }: { id: string; isOwner: boolean }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const change = useMutation({
    mutationFn: (decision: Decision) =>
      decision === 'WITHDRAWN'
        ? apiMutation('/applications/' + id + '/withdraw', 'POST', {})
        : apiMutation('/applications/' + id + '/decision', 'POST', { decision }),
    onSuccess: () => startTransition(() => router.refresh()),
  });
  const busy = change.isPending || refreshing;

  return (
    <div className="space-y-2">
      <div aria-busy={busy} className="flex flex-wrap gap-2">
        {isOwner ? (
          <>
            <Button disabled={busy} onClick={() => change.mutate('ACCEPTED')} type="button">
              Accept application
            </Button>
            <Button
              disabled={busy}
              onClick={() => change.mutate('DECLINED')}
              type="button"
              variant="outline"
            >
              Decline application
            </Button>
          </>
        ) : (
          <Button
            disabled={busy}
            onClick={() => change.mutate('WITHDRAWN')}
            type="button"
            variant="outline"
          >
            Withdraw application
          </Button>
        )}
      </div>
      {change.error && (
        <p className="form-error" role="alert">
          {change.error.message}
        </p>
      )}
    </div>
  );
}
