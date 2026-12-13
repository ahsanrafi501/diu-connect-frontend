import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { DirectoryAccess } from '@/components/server/directory-access';
import {
  ListPagination,
  ListSearch,
  listQuery,
  readListQuery,
} from '@/components/server/list-controls';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Opportunity, SavedOpportunity } from '@/lib/types';

export const metadata: Metadata = { title: 'Opportunities' };

export default async function Opportunities({ searchParams }: PageProps<'/opportunities'>) {
  const [, query] = await Promise.all([requireSession(), searchParams]);
  const { q, page } = readListQuery(query);
  const saved = query.view === 'saved';
  let listings: Opportunity[] | null;
  try {
    listings = saved
      ? (await apiGet<SavedOpportunity[]>('/opportunities/saved')).map(
          ({ opportunity }) => opportunity,
        )
      : await apiGet<Opportunity[]>('/opportunities?' + listQuery(q, page) + '&limit=20');
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    listings = null;
  }

  return (
    <section aria-labelledby="opportunities-title" className="member-panel directory-panel">
      <h1 className="mb-5" id="opportunities-title">
        Opportunities
      </h1>
      {listings === null ? (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to browse opportunities." />
      ) : (
        <>
          <nav aria-label="Opportunity views" className="mb-5 flex flex-wrap gap-4">
            <Link
              aria-current={saved ? undefined : 'page'}
              className="site-link"
              href="/opportunities"
            >
              Browse opportunities
            </Link>
            <Link
              aria-current={saved ? 'page' : undefined}
              className="site-link"
              href="/opportunities?view=saved"
            >
              Saved opportunities
            </Link>
            <Link className="site-link" href="/opportunities/new">
              New opportunity
            </Link>
          </nav>
          {!saved && <ListSearch path="/opportunities" q={q} label="Opportunity or skill" />}
          {listings.length === 0 ? (
            <p className="mt-5 text-muted-foreground">
              {saved
                ? 'You have no saved opportunities.'
                : q
                  ? 'No open opportunities match your search.'
                  : 'No open opportunities on this page.'}
            </p>
          ) : (
            <ul className="directory-results">
              {listings.map((listing) => (
                <li className="min-w-0 space-y-2" key={listing.id}>
                  <Link
                    href={'/members/' + listing.author.id}
                    prefetch={false}
                    className="flex items-center gap-3 text-sm"
                  >
                    <MemberAvatar
                      name={listing.author.profile?.displayName ?? 'DIU member'}
                      src={listing.author.profile?.avatarUrl}
                      size={40}
                    />
                    <span className="font-medium">
                      {listing.author.profile?.displayName ?? 'DIU member'}
                    </span>
                  </Link>
                  <h2 className="wrap-anywhere font-semibold">
                    <Link
                      className="site-link"
                      href={'/opportunities/' + listing.id}
                      prefetch={false}
                    >
                      {listing.title}
                    </Link>
                  </h2>
                  <p className="text-sm capitalize text-muted-foreground">
                    {listing.type.toLowerCase()} ·{' '}
                    {listing.locationMode === 'ONSITE'
                      ? 'On-site'
                      : listing.locationMode.toLowerCase()}
                  </p>
                  <p className="line-clamp-2 wrap-anywhere text-sm">{listing.description}</p>
                  {listing.skills.length > 0 && (
                    <ul aria-label="Opportunity skills" className="flex flex-wrap gap-2">
                      {listing.skills.slice(0, 4).map(({ skill }) => (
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
          {!saved && (
            <ListPagination
              path="/opportunities"
              q={q}
              page={page}
              count={listings.length}
              label="Opportunity pages"
            />
          )}
        </>
      )}
    </section>
  );
}
