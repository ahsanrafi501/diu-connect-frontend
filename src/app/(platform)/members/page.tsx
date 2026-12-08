import type { Metadata } from 'next';
import Link from 'next/link';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'People' };

const pageSize = 20;
const maxPage = 10_000;

function directoryQuery(q: string, page: number) {
  return new URLSearchParams({ q, page: String(page) }).toString();
}

export default async function Members({ searchParams }: PageProps<'/members'>) {
  const [, query] = await Promise.all([requireSession(), searchParams]);
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1;
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, maxPage) : 1;

  let members: Profile[] | null;
  try {
    members = await apiGet<Profile[]>(
      '/profiles?' + directoryQuery(q, page) + '&limit=' + pageSize,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    members = null;
  }

  return (
    <section aria-labelledby="directory-title" className="member-panel directory-panel">
      <h1 className="mb-5" id="directory-title">
        People
      </h1>
      {members === null ? (
        <DirectoryAccess />
      ) : (
        <>
          <form action="/members" className="directory-search" method="get" role="search">
            <div className="min-w-0 flex-1 space-y-2">
              <label className="block text-sm font-medium" htmlFor="member-search">
                Name, skill or interest
              </label>
              <input
                className="directory-input"
                defaultValue={q}
                id="member-search"
                maxLength={100}
                name="q"
                type="search"
              />
            </div>
            <button className="directory-submit" type="submit">
              Search
            </button>
          </form>
          {members.length === 0 ? (
            <p className="mt-5 text-muted-foreground">
              {q ? 'No visible profiles match your search.' : 'No visible profiles on this page.'}
            </p>
          ) : (
            <ul className="directory-results">
              {members.map((member) => (
                <li className="min-w-0 space-y-2" key={member.accountId}>
                  <h2 className="wrap-anywhere font-semibold">
                    <Link
                      className="site-link"
                      href={'/members/' + member.accountId}
                      prefetch={false}
                    >
                      {member.displayName}
                    </Link>
                  </h2>
                  {member.headline && (
                    <p className="wrap-anywhere text-sm text-muted-foreground">{member.headline}</p>
                  )}
                  {member.skills.length > 0 && (
                    <ul aria-label="Skills" className="flex flex-wrap gap-2">
                      {member.skills.slice(0, 4).map(({ skill }) => (
                        <li className="directory-tag" key={skill.id}>
                          {skill.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          {(page > 1 || (members.length === pageSize && page < maxPage)) && (
            <nav aria-label="Directory pages" className="mt-6 flex flex-wrap items-center gap-4">
              {page > 1 && (
                <Link className="site-link" href={'/members?' + directoryQuery(q, page - 1)}>
                  Previous
                </Link>
              )}
              <span className="text-sm text-muted-foreground">Page {page}</span>
              {members.length === pageSize && page < maxPage && (
                <Link className="site-link" href={'/members?' + directoryQuery(q, page + 1)}>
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
