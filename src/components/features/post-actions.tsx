'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ThumbsUp, MessageCircle, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiMutation } from '@/lib/client-api';
import type { SocialPost } from '@/lib/types';

export function PostActions({ post }: { post: SocialPost }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const liked = post.likes.length > 0;
  const reaction = useMutation({
    mutationFn: () => apiMutation('/posts/' + post.id + '/like', liked ? 'DELETE' : 'PUT'),
    onSuccess: () => router.refresh(),
  });
  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span>
          {post._count.likes} {post._count.likes === 1 ? 'reaction' : 'reactions'}
        </span>
        <Link className="hover:underline" href={'/posts/' + post.id + '#comments'}>
          {post._count.comments} {post._count.comments === 1 ? 'comment' : 'comments'}
        </Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border pt-2">
        <Button
          type="button"
          variant="ghost"
          aria-pressed={liked}
          disabled={reaction.isPending}
          className={liked ? 'text-primary' : ''}
          onClick={() => reaction.mutate()}
        >
          <ThumbsUp aria-hidden="true" className="size-4" />
          {liked ? 'Liked' : 'Like'}
        </Button>
        <Link
          className="inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-muted"
          href={'/posts/' + post.id + '#comments'}
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          Comment
        </Link>
        <Button
          type="button"
          variant="ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.origin + '/posts/' + post.id);
              setCopied(true);
              setCopyError('');
            } catch {
              setCopyError('Open the post and copy its address from your browser.');
            }
          }}
        >
          <Link2 aria-hidden="true" className="size-4" />
          {copied ? 'Link copied' : 'Copy link'}
        </Button>
      </div>
      {(reaction.error || copyError) && (
        <p className="form-error" role="alert">
          {reaction.error?.message || copyError}
        </p>
      )}
    </div>
  );
}

export function DeletePost({ post }: { post: SocialPost }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const remove = useMutation({
    mutationFn: () => apiMutation('/posts/' + post.id, 'DELETE', { expectedVersion: post.version }),
    onSuccess: () => {
      router.push('/dashboard');
      router.refresh();
    },
  });
  return (
    <div className="space-y-2">
      {confirm ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">Remove this post from the community?</p>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            Confirm delete
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={remove.isPending}
            onClick={() => setConfirm(false)}
          >
            Keep post
          </Button>
        </div>
      ) : (
        <Button type="button" variant="ghost" onClick={() => setConfirm(true)}>
          Delete post
        </Button>
      )}
      {remove.error && (
        <p className="form-error" role="alert">
          {remove.error.message}
        </p>
      )}
    </div>
  );
}
