import type { Metadata } from 'next';
import Link from 'next/link';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { DirectoryAccess } from '@/components/server/directory-access';
import {
  listQuery,
  ListPagination,
  ListSearch,
  readListQuery,
} from '@/components/server/list-controls';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Project } from '@/lib/types';

export const metadata: Metadata = { title: 'Projects' };

export default async function Projects({ searchParams }: PageProps<'/projects'>) {
  const [, query] = await Promise.all([requireSession(), searchParams]);
  const { q, page } = readListQuery(query);
  const mine = query.view === 'mine';
  let projects: Project[] | null;
  try {
    projects = await apiGet<Project[]>(
      mine ? '/projects/mine' : '/projects?' + listQuery(q, page) + '&limit=20',
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    projects = null;
  }

  return (
    <section aria-labelledby="projects-title" className="member-panel directory-panel">
      <h1 className="mb-5" id="projects-title">
        Projects
      </h1>
      {projects === null ? (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to browse projects." />
      ) : (
        <>
          <nav aria-label="Project views" className="mb-5 flex flex-wrap gap-4">
            <Link aria-current={!mine ? 'page' : undefined} className="site-link" href="/projects">
              Browse projects
            </Link>
            <Link
              aria-current={mine ? 'page' : undefined}
              className="site-link"
              href="/projects?view=mine"
            >
              My projects
            </Link>
            <Link className="site-link" href="/projects/new">
              New project
            </Link>
            <Link className="site-link" href="/applications">
              Applications
            </Link>
          </nav>
          {!mine && <ListSearch path="/projects" q={q} label="Project, role or skill" />}
          {projects.length ? (
            <ul className="directory-results">
              {projects.map((project) => (
                <li className="min-w-0 space-y-2" key={project.id}>
                  <Link
                    href={'/members/' + project.owner.id}
                    prefetch={false}
                    className="flex items-center gap-3 text-sm"
                  >
                    <MemberAvatar
                      name={project.owner.profile?.displayName ?? 'DIU member'}
                      src={project.owner.profile?.avatarUrl}
                      size={40}
                    />
                    <span className="font-medium">
                      {project.owner.profile?.displayName ?? 'DIU member'}
                    </span>
                  </Link>
                  <h2 className="wrap-anywhere font-semibold">
                    <Link className="site-link" href={'/projects/' + project.id} prefetch={false}>
                      {project.title}
                    </Link>
                  </h2>
                  {mine && <p className="text-sm capitalize">{project.status.toLowerCase()}</p>}
                  <p className="line-clamp-2 wrap-anywhere text-sm text-muted-foreground">
                    {project.description}
                  </p>
                  {project.roles.length > 0 && (
                    <ul aria-label="Project roles" className="flex flex-wrap gap-2">
                      {project.roles.slice(0, 4).map((role) => (
                        <li className="directory-tag" key={role.id}>
                          {role.title}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-muted-foreground">
              {mine
                ? 'You haven’t published a project yet.'
                : q
                  ? 'No open projects match your search.'
                  : 'No open projects on this page.'}
            </p>
          )}
          {!mine && (
            <ListPagination
              path="/projects"
              q={q}
              page={page}
              count={projects.length}
              label="Project pages"
            />
          )}
        </>
      )}
    </section>
  );
}
