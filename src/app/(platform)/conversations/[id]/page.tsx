import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Conversation } from '@/components/features/conversation';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Message } from '@/lib/types';

export const metadata: Metadata = { title: 'Conversation' };

export default async function ConversationPage({ params }: PageProps<'/conversations/[id]'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  let messages: Message[] | null;
  try {
    messages = await apiGet<Message[]>('/conversations/' + id + '/messages?limit=50');
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) notFound();
    if (error.code !== 'VERIFICATION_REQUIRED') throw error;
    messages = null;
  }

  return (
    <section aria-labelledby="conversation-title" className="member-panel space-y-5">
      <Link className="site-link" href="/connections">
        Back to connections
      </Link>
      <h1 id="conversation-title">Conversation</h1>
      {messages === null ? (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to use messaging." />
      ) : (
        <Conversation accountId={account.id} conversationId={id} initialMessages={messages} />
      )}
    </section>
  );
}
