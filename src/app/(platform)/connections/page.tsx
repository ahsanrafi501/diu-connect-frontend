import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { ManageConnection } from '@/components/features/connection-actions';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Connection } from '@/lib/types';

export const metadata: Metadata = { title: 'Connections' };
const pageSize = 20;
const statusLabels: Record<string, string> = {
  ACCEPTED: 'Connected',
  REJECTED: 'Declined',
  REMOVED: 'Removed',
};

export default async function Connections({ searchParams }: PageProps<'/connections'>) {
  const [{ account }, query] = await Promise.all([requireSession(), searchParams]);
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1;
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10_000) : 1;
  let connections: Connection[] | null;
  try {
    connections = await apiGet<Connection[]>('/connections?limit=' + pageSize + '&page=' + page);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    connections = null;
  }

  return (
    <section aria-labelledby="connections-title" className="member-panel space-y-5">
      <h1 id="connections-title">Connections</h1>
      {connections === null ? (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to connect with other members." />
      ) : (
        <>
          {connections.length === 0 ? (
            <div className="space-y-3">
              <p className="text-muted-foreground">
                {page === 1
                  ? 'You haven’t sent or received a connection request yet.'
                  : 'No connections on this page.'}
              </p>
              <Link className="site-link" href="/members">
                Find people
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {connections.map((connection) => {
                const incoming = connection.recipientId === account.id;
                const member = incoming ? connection.requester : connection.recipient;
                const pending = connection.status === 'PENDING';
                const status = pending
                  ? incoming
                    ? 'Incoming request'
                    : 'Request sent'
                  : statusLabels[connection.status];

                return (
                  <li
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                    key={connection.id}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <MemberAvatar
                        name={member.profile?.displayName ?? 'DIU member'}
                        src={member.profile?.avatarUrl}
                        size={48}
                      />
                      <div className="min-w-0">
                        <h2 className="wrap-anywhere font-semibold">
                          <Link className="hover:underline" href={'/members/' + member.id}>
                            {member.profile?.displayName ?? 'DIU member'}
                          </Link>
                        </h2>
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                          {status}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {connection.status === 'ACCEPTED' && connection.conversation && (
                        <Link
                          className="site-link"
                          href={'/conversations/' + connection.conversation.id}
                          prefetch={false}
                        >
                          Message
                        </Link>
                      )}
                      {(pending || connection.status === 'ACCEPTED') && (
                        <ManageConnection
                          id={connection.id}
                          incoming={incoming}
                          pending={pending}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {(page > 1 || (connections.length === pageSize && page < 10_000)) && (
            <nav aria-label="Connection pages" className="flex flex-wrap items-center gap-4">
              {page > 1 && (
                <Link className="site-link" href={'/connections?page=' + (page - 1)}>
                  Previous
                </Link>
              )}
              <span className="text-sm text-muted-foreground">Page {page}</span>
              {connections.length === pageSize && page < 10_000 && (
                <Link className="site-link" href={'/connections?page=' + (page + 1)}>
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
