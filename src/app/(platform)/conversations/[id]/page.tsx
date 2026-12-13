import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Conversation } from '@/components/features/conversation';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import { readListQuery } from '@/components/server/list-controls';
import type { Message, DirectConversation } from '@/lib/types';
export const metadata: Metadata = { title: 'Conversation' };
export default async function ConversationPage({
  params,
  searchParams,
}: PageProps<'/conversations/[id]'>) {
  const [{ account }, { id }, query] = await Promise.all([requireSession(), params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const { page } = readListQuery(query);
  let messages: Message[];
  let thread: DirectConversation;
  try {
    [thread, messages] = await Promise.all([
      apiGet<DirectConversation>('/conversations/' + id),
      apiGet<Message[]>('/conversations/' + id + '/messages?limit=50&page=' + page),
    ]);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) notFound();
    if (error.code === 'VERIFICATION_REQUIRED')
      return (
        <DirectoryAccess message="Complete your profile and get your academic affiliation approved to use direct messages." />
      );
    throw error;
  }
  return (
    <section aria-labelledby="conversation-title" className="member-panel space-y-5">
      <Link className="site-link" href="/messages">
        Back to messages
      </Link>
      <h1 id="conversation-title">{thread.recipient.profile?.displayName ?? 'DIU member'}</h1>
      <p className="text-sm text-muted-foreground">
        Private conversation · Only you and this member can read it.
      </p>
      <Conversation
        accountId={account.id}
        conversationId={id}
        initialMessages={messages}
        page={page}
      />
      <nav className="flex flex-wrap gap-4" aria-label="Message history pages">
        {page > 1 && (
          <Link className="site-link" href={'/conversations/' + id + '?page=' + (page - 1)}>
            Newer messages
          </Link>
        )}
        {messages.length === 50 && page < 10000 && (
          <Link className="site-link" href={'/conversations/' + id + '?page=' + (page + 1)}>
            Older messages
          </Link>
        )}
      </nav>
    </section>
  );
}
