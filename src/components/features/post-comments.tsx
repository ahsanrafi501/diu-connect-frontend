'use client';

import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';
import type { PostComment } from '@/lib/types';

export function CommentComposer({ postId }: { postId: string }) {
  const router = useRouter();
  const uid = useId();
  const [body, setBody] = useState('');
  const add = useMutation({
    mutationFn: () => apiMutation('/posts/' + postId + '/comments', 'POST', { body: body.trim() }),
    onSuccess: () => {
      setBody('');
      router.refresh();
    },
  });
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!add.isPending && body.trim()) add.mutate();
      }}
    >
      <Label htmlFor={uid}>Write a comment</Label>
      <Textarea
        id={uid}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={2000}
        minLength={1}
        required
        disabled={add.isPending}
        placeholder="Add to the conversation…"
      />
      <Button type="submit" disabled={add.isPending || !body.trim()}>
        {add.isPending ? 'Sending…' : 'Post comment'}
      </Button>
      {add.error && (
        <p role="alert" className="form-error">
          {add.error.message}
        </p>
      )}
    </form>
  );
}
export function CommentActions({ comment, canEdit }: { comment: PostComment; canEdit: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [body, setBody] = useState(comment.body);
  const change = useMutation({
    mutationFn: (remove: boolean) =>
      apiMutation('/post-comments/' + comment.id, remove ? 'DELETE' : 'PATCH', {
        expectedVersion: comment.version,
        ...(remove ? {} : { body: body.trim() }),
      }),
    onSuccess: () => {
      setEditing(false);
      setConfirm(false);
      router.refresh();
    },
  });
  return (
    <div className="space-y-2">
      {editing ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!change.isPending && body.trim()) change.mutate(false);
          }}
        >
          <Textarea
            aria-label="Edit comment text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            required
            disabled={change.isPending}
          />
          <Button type="submit" disabled={change.isPending}>
            Save comment
          </Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <button type="button" className="site-link text-xs" onClick={() => setEditing(true)}>
              Edit comment
            </button>
          )}
          <button type="button" className="site-link text-xs" onClick={() => setConfirm(true)}>
            Delete comment
          </button>
        </div>
      )}
      {confirm && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="destructive"
            disabled={change.isPending}
            onClick={() => change.mutate(true)}
          >
            Confirm delete comment
          </Button>
          <Button type="button" variant="ghost" onClick={() => setConfirm(false)}>
            Keep comment
          </Button>
        </div>
      )}
      {change.error && (
        <p role="alert" className="form-error">
          {change.error.message}
        </p>
      )}
    </div>
  );
}
