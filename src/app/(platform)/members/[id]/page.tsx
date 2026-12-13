import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { PostCard } from '@/components/server/post-card';
import { StartMessage } from '@/components/features/start-message';
import { RequestConnection } from '@/components/features/connection-actions';
import { ReportForm } from '@/components/features/report-form';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { AffiliationSummary, Profile, SocialPost } from '@/lib/types';

export const metadata: Metadata = { title: 'Member profile' };

const kindLabels: Record<AffiliationSummary['kind'], string> = {
  STUDENT: 'Student',
  ALUMNUS: 'Alumni',
  FACULTY: 'Faculty',
};

export default async function Member({ params }: PageProps<'/members/[id]'>) {
  const [session, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  let profile: Profile | null;
  try {
    profile = await apiGet<Profile | null>('/profiles/' + id);
    if (!profile) notFound();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) notFound();
    if (error.code !== 'VERIFICATION_REQUIRED') throw error;
    profile = null;
  }
  const affiliations =
    profile?.account.affiliations.filter((item) => item.verificationRequests.length > 0) ?? [];

  const posts = profile ? await apiGet<SocialPost[]>('/posts?authorId=' + id + '&limit=10') : [];
  return (
    <article className="member-panel space-y-5">
      <Link className="site-link" href="/members">
        Back to people
      </Link>
      {profile ? (
        <>
          <header className="space-y-2">
            <MemberAvatar name={profile.displayName} src={profile.avatarUrl} size={112} />
            <h1 className="wrap-anywhere">{profile.displayName}</h1>
            {profile.headline && (
              <p className="wrap-anywhere text-muted-foreground">{profile.headline}</p>
            )}
            {profile.availabilityHours !== null && (
              <p className="text-sm">Available {profile.availabilityHours} hours per week</p>
            )}
            {profile.portfolioUrl && (
              <a className="site-link inline-block" href={profile.portfolioUrl}>
                Portfolio
              </a>
            )}
            {profile.accountId === session.account.id ? (
              <Link className="site-link block" href="/profile">
                Edit my profile
              </Link>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <StartMessage recipientId={profile.accountId} />
                <RequestConnection recipientId={profile.accountId} />
              </div>
            )}
          </header>
          {profile.bio && (
            <section className="directory-detail-section">
              <h2>About</h2>
              <p className="wrap-anywhere whitespace-pre-wrap">{profile.bio}</p>
            </section>
          )}
          {profile.skills.length > 0 && (
            <section className="directory-detail-section">
              <h2>Skills</h2>
              <ul className="flex flex-wrap gap-2">
                {profile.skills.map(({ skill }) => (
                  <li className="directory-tag" key={skill.id}>
                    {skill.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {profile.interests.length > 0 && (
            <section className="directory-detail-section">
              <h2>Interests</h2>
              <ul className="flex flex-wrap gap-2">
                {profile.interests.map(({ interest }) => (
                  <li className="directory-tag" key={interest.id}>
                    {interest.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {affiliations.length > 0 && (
            <section className="directory-detail-section">
              <h2>Verified academic affiliations</h2>
              <ul className="space-y-2 text-sm">
                {affiliations.map((item) => (
                  <li key={item.id}>
                    {kindLabels[item.kind]} · {item.department.name} · {item.startYear}–
                    {item.endYear ?? 'present'}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <>
          <h1>Member profile</h1>
          <DirectoryAccess />
        </>
      )}
      {posts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Posts</h2>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewerId={session.account.id} />
          ))}
        </section>
      )}
      {profile && profile.accountId !== session.account.id && <ReportForm id={id} kind="profile" />}
    </article>
  );
}
