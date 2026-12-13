import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberAvatar } from '@/components/ui/member-avatar';
import {
  listQuery,
  ListPagination,
  ListSearch,
  readListQuery,
} from '@/components/server/list-controls';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'People' };

export default async function Members({ searchParams }: PageProps<'/members'>) {
  const [, query] = await Promise.all([requireSession(), searchParams]);
  const { q, page } = readListQuery(query);

  let members: Profile[] | null;
  try {
    members = await apiGet<Profile[]>('/profiles?' + listQuery(q, page) + '&limit=20');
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
          <ListSearch path="/members" q={q} label="Name, skill or interest" />
          {members.length === 0 ? (
            <p className="mt-5 text-muted-foreground">
              {q ? 'No visible profiles match your search.' : 'No visible profiles on this page.'}
            </p>
          ) : (
            <ul className="directory-results">
              {members.map((member) => (
                <li className="min-w-0 space-y-2" key={member.accountId}>
                  <Link
                    href={'/members/' + member.accountId}
                    prefetch={false}
                    aria-label={'View ' + member.displayName + ' profile'}
                  >
                    <MemberAvatar name={member.displayName} src={member.avatarUrl} size={64} />
                  </Link>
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
          <ListPagination
            path="/members"
            q={q}
            page={page}
            count={members.length}
            label="Directory pages"
          />
        </>
      )}
    </section>
  );
}
