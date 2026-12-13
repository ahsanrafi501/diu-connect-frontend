'use client';

import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiMutation } from '@/lib/client-api';

const targets = {
  profile: 'targetAccountId',
  project: 'targetProjectId',
  opportunity: 'targetOpportunityId',
  message: 'targetMessageId',
  post: 'targetPostId',
  comment: 'targetCommentId',
} as const;

export function ReportForm({ kind, id }: { kind: keyof typeof targets; id: string }) {
  const fieldId = 'report-reason-' + id;
  const report = useMutation({
    mutationFn: (reason: string) =>
      apiMutation('/reports', 'POST', { [targets[kind]]: id, reason }),
  });

  if (report.isSuccess) {
    return (
      <p className="text-sm text-primary" role="status">
        Report submitted for moderation.
      </p>
    );
  }

  return (
    <details className="space-y-2">
      <summary className="site-link cursor-pointer">Report {kind}</summary>
      <form
        className="space-y-2"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (report.isPending) return;
          const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
          report.mutate(reason);
        }}
      >
        <Label htmlFor={fieldId}>Reason for report</Label>
        <Textarea
          disabled={report.isPending}
          id={fieldId}
          name="reason"
          minLength={10}
          maxLength={3000}
          required
          rows={3}
        />
        {report.error && (
          <p className="form-error" role="alert">
            {report.error.message}
          </p>
        )}
        <Button disabled={report.isPending} type="submit" variant="outline">
          {report.isPending ? 'Submitting…' : 'Submit report'}
        </Button>
      </form>
    </details>
  );
}
