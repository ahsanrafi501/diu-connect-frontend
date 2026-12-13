import type { Metadata } from 'next';
import Link from 'next/link';
import { apiGet, requireSession, ApiError } from '@/lib/server-api';
import type { DirectConversation, MessageRecipient } from '@/lib/types';
import { StartMessage } from '@/components/features/start-message';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { DirectoryAccess } from '@/components/server/directory-access';
import { readListQuery } from '@/components/server/list-controls';
export const metadata: Metadata = { title: 'Messages' };
export default async function MessagesPage({ searchParams }: PageProps<'/messages'>) {
  await requireSession();
  const { q, page } = readListQuery(await searchParams);
  const params = new URLSearchParams({ q, page: String(page), limit: '20' });
  let conversations: DirectConversation[], people: MessageRecipient[];
  try {
    [conversations, people] = await Promise.all([
      apiGet<DirectConversation[]>('/conversations?' + params),
      apiGet<MessageRecipient[]>('/conversations/recipients?' + params),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'VERIFICATION_REQUIRED')
      return (
        <DirectoryAccess message="Complete your profile and get your academic affiliation approved to use direct messages." />
      );
    throw error;
  }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Messages</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Talk to verified DIU members. No connection request needed.
        </p>
      </header>
      <form
        method="get"
        className="flex flex-wrap gap-2"
        role="search"
        aria-label="Find someone to message"
      >
        <label className="sr-only" htmlFor="message-search">
          Search members by name
        </label>
        <input
          id="message-search"
          name="q"
          defaultValue={q}
          maxLength={100}
          className="directory-input min-w-0 flex-1"
          placeholder="Search members by name"
        />
        <button className="directory-submit" type="submit">
          Search
        </button>
      </form>
      <section className="member-panel space-y-4" aria-labelledby="threads-title">
        <h2 id="threads-title">Your conversations</h2>
        <ul className="divide-y divide-border">
          {conversations.map((thread) => (
            <li key={thread.id}>
              <Link
                className="flex min-w-0 gap-3 py-4"
                href={'/conversations/' + thread.id}
                prefetch={false}
              >
                <MemberAvatar
                  name={thread.recipient.profile?.displayName ?? 'DIU member'}
                  src={thread.recipient.profile?.avatarUrl}
                  size={44}
                />
                <div className="min-w-0">
                  <p className="font-semibold">
                    {thread.recipient.profile?.displayName ?? 'DIU member'}
                  </p>
                  <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                    {thread.messages?.[0]?.body}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {!conversations.length && (
          <p className="text-sm text-muted-foreground">
            No conversations on this page. Find a member below to start one.
          </p>
        )}
      </section>
      <section className="member-panel space-y-4" aria-labelledby="recipients-title">
        <h2 id="recipients-title">{q ? 'Matching members' : 'Start a conversation'}</h2>
        <ul className="divide-y divide-border">
          {people.map((person) => (
            <li
              key={person.accountId}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <Link
                className="flex min-w-0 items-center gap-3"
                href={'/members/' + person.accountId}
              >
                <MemberAvatar name={person.displayName} src={person.avatarUrl} size={40} />
                <div className="min-w-0">
                  <p className="font-semibold">{person.displayName}</p>
                  <p className="max-w-xs break-words text-sm text-muted-foreground">
                    {person.headline}
                  </p>
                </div>
              </Link>
              <StartMessage recipientId={person.accountId} />
            </li>
          ))}
        </ul>
        {!people.length && <p className="text-sm text-muted-foreground">No matching members.</p>}
      </section>
      <nav aria-label="Message directory pages" className="flex gap-4">
        {page > 1 && (
          <Link
            className="site-link"
            href={'/messages?' + new URLSearchParams({ q, page: String(page - 1) })}
          >
            Previous page
          </Link>
        )}
        {page < 10000 && (people.length === 20 || conversations.length === 20) && (
          <Link
            className="site-link"
            href={'/messages?' + new URLSearchParams({ q, page: String(page + 1) })}
          >
            Next page
          </Link>
        )}
      </nav>
    </div>
  );
}
