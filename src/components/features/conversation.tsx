'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, apiGet, apiMutation } from '@/lib/client-api';
import type { Message } from '@/lib/types';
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
    ([401, 403, 404].includes(error.status) || error.code === 'CONNECTION_REMOVED')
  );
}

export function Conversation({
  accountId,
  conversationId,
  initialMessages,
}: {
  accountId: string;
  conversationId: string;
  initialMessages: Message[];
}) {
  const [body, setBody] = useState('');
  const queryClient = useQueryClient();
  const path = '/conversations/' + conversationId + '/messages';
  const key = ['messages', accountId, conversationId];
  const messages = useQuery({
    queryKey: key,
    queryFn: () => apiGet<Message[]>(path + '?limit=50'),
    initialData: initialMessages,
    staleTime: 5_000,
    retry: (attempt, error) => attempt < 1 && !accessEnded(error),
    refetchInterval: (query) => (accessEnded(query.state.error) ? false : 10_000),
  });
  const send = useMutation({
    mutationFn: (text: string) => apiMutation<Message>(path, 'POST', { body: text }),
    onSuccess: async () => {
      setBody('');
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
      <p className="text-sm text-muted-foreground">Showing the latest 50 messages.</p>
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
              <span className="sr-only">{mine ? 'You' : 'Connected member'}</span>
              <p className="wrap-anywhere whitespace-pre-wrap">{message.body}</p>
              <time className="text-xs text-muted-foreground" dateTime={message.createdAt}>
                {messageTime.format(new Date(message.createdAt))}
              </time>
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
          if (!send.isPending && body.trim()) send.mutate(body.trim());
        }}
      >
        <Label htmlFor="message">Your message</Label>
        <Textarea
          disabled={send.isPending}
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
        <Button className="h-11" disabled={send.isPending || !body.trim()} type="submit">
          {send.isPending ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    </div>
  );
}
