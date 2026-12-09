import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { CloseListing } from '@/components/features/close-listing';
import { ReportForm } from '@/components/features/report-form';
import { ApplyForRole } from '@/components/features/project-application-actions';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Project } from '@/lib/types';

export const metadata: Metadata = { title: 'Project details' };
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Dhaka' });

export default async function ProjectDetails({ params }: PageProps<'/projects/[id]'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  let project: Project;
  try {
    project = await apiGet<Project>('/projects/' + id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) notFound();
    if (error.code !== 'VERIFICATION_REQUIRED') throw error;
    return (
      <section className="member-panel space-y-4">
        <h1>Project details</h1>
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to browse projects." />
      </section>
    );
  }

  const expires = project.expiresAt ? new Date(project.expiresAt) : null;
  // This dynamic Server Component evaluates the deadline for the current request.
  // eslint-disable-next-line react-hooks/purity
  const open = project.status === 'OPEN' && (!expires || expires.getTime() > Date.now());

  return (
    <article className="member-panel space-y-5">
      <Link className="site-link" href="/projects">
        Back to projects
      </Link>
      <header className="space-y-2">
        <h1 className="wrap-anywhere">{project.title}</h1>
        {project.owner.profile?.displayName && (
          <p className="wrap-anywhere text-sm text-muted-foreground">
            Posted by {project.owner.profile.displayName}
          </p>
        )}
        <dl className="flex flex-wrap gap-4 text-sm">
          <div>
            <dt className="font-semibold">Status</dt>
            <dd>{open ? 'Open' : project.status === 'OPEN' ? 'Expired' : 'Closed'}</dd>
          </div>
          <div>
            <dt className="font-semibold">Stage</dt>
            <dd className="capitalize">{project.stage.toLowerCase()}</dd>
          </div>
          <div>
            <dt className="font-semibold">Compensation</dt>
            <dd className="capitalize">{project.compensationKind.toLowerCase()}</dd>
          </div>
          {expires && project.expiresAt && (
            <div>
              <dt className="font-semibold">Closes</dt>
              <dd>
                <time dateTime={project.expiresAt}>{dateLabel.format(expires)}</time>
              </dd>
            </div>
          )}
        </dl>
      </header>
      {project.ownerId === account.id && project.status === 'OPEN' && (
        <div className="flex flex-wrap items-start gap-4">
          <Link className="site-link" href={'/projects/' + id + '/edit'}>
            Edit project
          </Link>
          <CloseListing id={id} kind="project" />
        </div>
      )}
      <section className="directory-detail-section">
        <h2>About the project</h2>
        <p className="wrap-anywhere whitespace-pre-wrap">{project.description}</p>
      </section>
      <section className="directory-detail-section">
        <h2>Project roles</h2>
        <ul className="divide-y divide-border">
          {project.roles.map((role) => {
            const places = Math.max(0, role.capacity - role._count.applications);
            return (
              <li className="space-y-2 py-3" key={role.id}>
                <h3 className="wrap-anywhere font-semibold">{role.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {role.expectedHours} hours per week ·{' '}
                  {open ? `${places} of ${role.capacity} places available` : 'Applications closed'}
                </p>
                {role.skills.length > 0 && (
                  <ul aria-label="Role skills" className="flex flex-wrap gap-2">
                    {role.skills.map(({ skill }) => (
                      <li className="directory-tag" key={skill.id}>
                        {skill.name}
                      </li>
                    ))}
                  </ul>
                )}
                {open && places > 0 && project.ownerId !== account.id && (
                  <ApplyForRole roleId={role.id} />
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {project.ownerId !== account.id && <ReportForm id={id} kind="project" />}
    </article>
  );
}
