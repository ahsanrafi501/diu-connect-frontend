import type { Metadata } from 'next';
import Link from 'next/link';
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
  let projects: Project[] | null;
  try {
    projects = await apiGet<Project[]>('/projects?' + listQuery(q, page) + '&limit=20');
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
          <ListSearch path="/projects" q={q} label="Project, role or skill" />
          {projects.length ? (
            <ul className="directory-results">
              {projects.map((project) => (
                <li className="min-w-0 space-y-2" key={project.id}>
                  <h2 className="wrap-anywhere font-semibold">
                    <Link className="site-link" href={'/projects/' + project.id} prefetch={false}>
                      {project.title}
                    </Link>
                  </h2>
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
              {q ? 'No open projects match your search.' : 'No open projects on this page.'}
            </p>
          )}
          <ListPagination
            path="/projects"
            q={q}
            page={page}
            count={projects.length}
            label="Project pages"
          />
        </>
      )}
    </section>
  );
}
