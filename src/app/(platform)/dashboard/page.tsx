import type { Metadata } from 'next';
import Link from 'next/link';
import { PostComposer } from '@/components/features/post-composer';
import { PostCard } from '@/components/server/post-card';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { DirectoryAccess } from '@/components/server/directory-access';
import { canPublishOpportunity } from '@/lib/opportunity-publisher';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Opportunity, Profile, Project, SocialPost } from '@/lib/types';
import './community-home.css';

export const metadata: Metadata = { title: 'Home' };
const createdDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeZone: 'Asia/Dhaka',
});
const views = [
  { value: 'all', label: 'Latest' },
  { value: 'posts', label: 'Posts' },
  { value: 'projects', label: 'Project updates' },
  { value: 'opportunities', label: 'Opportunity updates' },
] as const;

export default async function Dashboard({ searchParams }: PageProps<'/dashboard'>) {
  const [{ account }, query] = await Promise.all([requireSession(), searchParams]);
  const profile = await apiGet<Profile | null>('/profiles/me');
  const ready =
    !!profile?.displayName &&
    profile.account.affiliations.some(
      ({ verificationRequests }) => verificationRequests.length > 0,
    );
  const view = views.find(({ value }) => value === query.view)?.value ?? 'all';
  const [projects, opportunities, people, posts] = await Promise.allSettled([
    ready && view !== 'opportunities' && view !== 'posts'
      ? apiGet<Project[]>('/projects?limit=8')
      : [],
    ready && view !== 'projects' && view !== 'posts'
      ? apiGet<Opportunity[]>('/opportunities?limit=8')
      : [],
    ready ? apiGet<Profile[]>('/profiles?limit=5') : [],
    ready && (view === 'all' || view === 'posts') ? apiGet<SocialPost[]>('/posts?limit=10') : [],
  ]);
  const feed = [
    ...(posts.status === 'fulfilled' ? posts.value : []).map((post) => ({
      post,
      item: post,
      path: '/posts/' + post.id,
    })),
    ...(projects.status === 'fulfilled' ? projects.value : []).map((project) => ({
      item: project,
      type: 'Project',
      path: '/projects/' + project.id,
      name: project.owner.profile?.displayName,
      authorId: project.ownerId,
      avatarUrl: project.owner.profile?.avatarUrl,
      tags: project.roles.slice(0, 3).map(({ id, title }) => ({ id, name: title })),
    })),
    ...(opportunities.status === 'fulfilled' ? opportunities.value : []).map((opportunity) => ({
      item: opportunity,
      type: 'Opportunity',
      path: '/opportunities/' + opportunity.id,
      name: opportunity.author.profile?.displayName,
      authorId: opportunity.authorId,
      avatarUrl: opportunity.author.profile?.avatarUrl,
      tags: opportunity.skills.slice(0, 3).map(({ skill }) => skill),
    })),
  ]
    .sort((a, b) => Date.parse(b.item.createdAt) - Date.parse(a.item.createdAt))
    .slice(0, 16);
  const suggested =
    people.status === 'fulfilled'
      ? people.value.filter((person) => person.accountId !== account.id).slice(0, 3)
      : [];
  const feedError =
    projects.status === 'rejected' ||
    opportunities.status === 'rejected' ||
    posts.status === 'rejected';

  return (
    <div className="community-home">
      <div className="min-w-0 space-y-4">
        {ready && profile && <PostComposer profile={profile} />}
        <header className="member-panel community-panel space-y-3">
          <h1 className="sr-only">Home</h1>
          {ready ? (
            <nav aria-label="Publish" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link className="site-link" href="/projects/new">
                Start a project
              </Link>
              {canPublishOpportunity(profile) && (
                <Link className="site-link" href="/opportunities/new">
                  Post an opportunity
                </Link>
              )}
            </nav>
          ) : (
            <DirectoryAccess message="Complete your profile and get an academic affiliation approved to see updates from the DIU community." />
          )}
        </header>
        {ready && (
          <section aria-label="Community updates" className="space-y-3">
            <nav aria-label="Community feed" className="feed-filters">
              {views.map(({ value, label }) => (
                <Link
                  aria-current={value === view ? 'page' : undefined}
                  className="site-link"
                  href={value === 'all' ? '/dashboard' : '/dashboard?view=' + value}
                  key={value}
                  prefetch={false}
                >
                  {label}
                </Link>
              ))}
            </nav>
            {feedError && (
              <p className="member-panel community-panel form-error">
                Some updates couldn’t load. Refresh the page to try again.
              </p>
            )}
            {!feedError && feed.length === 0 && (
              <p className="member-panel community-panel text-muted-foreground">
                No updates to show.
              </p>
            )}
            {feed.map((entry) => {
              if ('post' in entry)
                return <PostCard key={entry.path} post={entry.post} viewerId={account.id} />;
              const { item, type, path, name, tags, authorId, avatarUrl } = entry;
              return (
                <article className="member-panel community-panel space-y-3" key={path}>
                  <div className="flex items-center gap-3">
                    <MemberAvatar name={name ?? 'DIU member'} src={avatarUrl} size={48} />
                    <div className="feed-author">
                      <Link
                        className="font-semibold hover:underline"
                        href={'/members/' + authorId}
                        prefetch={false}
                      >
                        {name ?? 'DIU member'}
                      </Link>
                      <span>
                        {type} ·{' '}
                        <time dateTime={item.createdAt}>
                          {createdDate.format(new Date(item.createdAt))}
                        </time>
                      </span>
                    </div>
                  </div>
                  <h2 className="wrap-anywhere text-lg font-semibold">
                    <Link className="feed-title" href={path} prefetch={false}>
                      {item.title}
                    </Link>
                  </h2>
                  <p className="line-clamp-3 wrap-anywhere whitespace-pre-wrap text-sm">
                    {item.description}
                  </p>
                  {tags.length > 0 && (
                    <ul
                      aria-label={type === 'Project' ? 'Project roles' : 'Opportunity skills'}
                      className="flex flex-wrap gap-2"
                    >
                      {tags.map((tag) => (
                        <li className="directory-tag" key={tag.id}>
                          {tag.name}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="border-t border-border pt-3 text-sm">
                    <Link className="site-link" href={path} prefetch={false}>
                      {type === 'Project' ? 'View project and join the team' : 'View opportunity'}
                    </Link>
                  </div>
                </article>
              );
            })}
            <Link className="site-link inline-block" href="/posts">
              Browse all community posts
            </Link>
          </section>
        )}
      </div>
      <aside aria-label="Member overview" className="min-w-0 space-y-4">
        <section className="member-panel community-panel space-y-2">
          <MemberAvatar
            name={profile?.displayName ?? 'Your account'}
            src={profile?.avatarUrl}
            size={72}
          />
          <h2 className="wrap-anywhere font-semibold">{profile?.displayName ?? 'Your account'}</h2>
          <p className="wrap-anywhere text-sm text-muted-foreground">{account.email}</p>
          <Link className="site-link inline-block" href="/profile">
            Edit profile
          </Link>
        </section>
        {suggested.length > 0 && (
          <section className="member-panel community-panel space-y-3">
            <h2 className="font-semibold">People at DIU</h2>
            <ul className="divide-y divide-border">
              {suggested.map((person) => (
                <li className="flex items-start gap-3 py-2" key={person.accountId}>
                  <MemberAvatar name={person.displayName} src={person.avatarUrl} size={40} />
                  <div className="min-w-0 space-y-1">
                    <Link
                      className="site-link wrap-anywhere"
                      href={'/members/' + person.accountId}
                      prefetch={false}
                    >
                      {person.displayName}
                    </Link>
                    {person.headline && (
                      <p className="line-clamp-2 wrap-anywhere text-sm text-muted-foreground">
                        {person.headline}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Link className="site-link" href="/members">
              Browse people
            </Link>
          </section>
        )}
      </aside>
    </div>
  );
}
