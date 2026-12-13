'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, apiGet, apiMutation } from '@/lib/client-api';
import type { Message } from '@/lib/types';
import { useHydrated } from '@/lib/use-hydrated';
import { ReportForm } from './report-form';

const messageTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function accessEnded(error: unknown) {
  return (
    error instanceof ApiError &&
    ([401, 403].includes(error.status) ||
      (error.status === 404 && error.code === 'CONVERSATION_NOT_FOUND') ||
      error.code === 'CONNECTION_REMOVED')
  );
}

export function Conversation({
  accountId,
  conversationId,
  initialMessages,
  page = 1,
}: {
  accountId: string;
  conversationId: string;
  initialMessages: Message[];
  page?: number;
}) {
  const hydrated = useHydrated();
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const request = useRef<{ body: string; replyToMessageId?: string; requestId: string } | null>(
    null,
  );
  const router = useRouter();
  const queryClient = useQueryClient();
  const path = '/conversations/' + conversationId + '/messages';
  const key = ['messages', accountId, conversationId, page];
  const messages = useQuery({
    queryKey: key,
    queryFn: () => apiGet<Message[]>(path + '?limit=50&page=' + page),
    initialData: initialMessages,
    staleTime: 5_000,
    retry: (attempt, error) => attempt < 1 && !accessEnded(error),
    refetchInterval: (query) => (accessEnded(query.state.error) ? false : 10_000),
  });
  const send = useMutation({
    mutationFn: (text: string) => {
      if (
        !request.current ||
        request.current.body !== text ||
        request.current.replyToMessageId !== replyTo?.id
      )
        request.current = {
          body: text,
          replyToMessageId: replyTo?.id,
          requestId: crypto.randomUUID(),
        };
      return apiMutation<Message>(path, 'POST', request.current);
    },
    onSuccess: async () => {
      setBody('');
      setReplyTo(null);
      request.current = null;
      if (page > 1) router.push('/conversations/' + conversationId);
      await queryClient.invalidateQueries({ queryKey: key });
    },
  });

  if (accessEnded(messages.error) || accessEnded(send.error)) {
    return (
      <p className="form-error" role="alert">
        This conversation is no longer available.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {page === 1
          ? 'Showing the latest 50 messages.'
          : 'Showing older messages, page ' + page + '.'}
      </p>
      {messages.error && (
        <p className="form-error" role="alert">
          {messages.error.message}
        </p>
      )}
      <div aria-label="Conversation messages" className="conversation-log" role="log">
        {messages.data.length === 0 && <p className="text-muted-foreground">No messages yet.</p>}
        {[...messages.data].reverse().map((message) => {
          const mine = message.senderId === accountId;
          return (
            <article
              className={mine ? 'message-card message-card-mine' : 'message-card'}
              key={message.id}
            >
              <span className="sr-only">{mine ? 'You' : 'Other member'}</span>
              {message.replyToMessageId && (
                <blockquote className="mb-2 border-l-2 border-border pl-3 text-sm text-muted-foreground">
                  {message.replyTo?.body ?? 'Original message unavailable'}
                </blockquote>
              )}
              <p className="wrap-anywhere whitespace-pre-wrap">{message.body}</p>
              <time className="text-xs text-muted-foreground" dateTime={message.createdAt}>
                {messageTime.format(new Date(message.createdAt))}
              </time>
              <Button
                type="button"
                variant="ghost"
                disabled={send.isPending || !hydrated}
                onClick={() => setReplyTo(message)}
              >
                Reply
              </Button>
              {!mine && <ReportForm id={message.id} kind="message" />}
            </article>
          );
        })}
      </div>
      <form
        className="space-y-3"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          if (hydrated && !send.isPending && body.trim()) send.mutate(body.trim());
        }}
      >
        {replyTo && (
          <div className="rounded-md border border-border p-3" role="status">
            <p className="text-sm font-semibold">
              Replying to {replyTo.senderId === accountId ? 'your message' : 'this member'}
            </p>
            <p className="line-clamp-3 break-words text-sm text-muted-foreground">{replyTo.body}</p>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReplyTo(null)}
              disabled={send.isPending || !hydrated}
            >
              Cancel reply
            </Button>
          </div>
        )}
        <Label htmlFor="message">Your message</Label>
        <Textarea
          disabled={send.isPending || !hydrated}
          id="message"
          maxLength={5000}
          onChange={(event) => setBody(event.target.value)}
          required
          rows={2}
          value={body}
        />
        {send.error && (
          <p className="form-error" role="alert">
            {send.error.message}
          </p>
        )}
        <Button
          className="h-11"
          disabled={send.isPending || !hydrated || !body.trim()}
          type="submit"
        >
          {send.isPending ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    </div>
  );
}
