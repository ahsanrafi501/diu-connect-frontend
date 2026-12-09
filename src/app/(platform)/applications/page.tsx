import type { Metadata } from 'next';
import Link from 'next/link';
import { ManageApplication } from '@/components/features/project-application-actions';
import { DirectoryAccess } from '@/components/server/directory-access';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Application } from '@/lib/types';

export const metadata: Metadata = { title: 'Applications' };
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Dhaka' });

export default async function Applications() {
  const { account } = await requireSession();
  let applications: Application[] | null;
  try {
    applications = await apiGet<Application[]>('/applications');
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    applications = null;
  }

  return (
    <section aria-labelledby="applications-title" className="member-panel space-y-5">
      <Link className="site-link" href="/projects">
        Back to projects
      </Link>
      <h1 id="applications-title">Applications</h1>
      {applications === null ? (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to use project applications." />
      ) : applications.length === 0 ? (
        <p className="text-muted-foreground">You haven’t sent or received any applications yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {applications.map((application) => {
            const project = application.role.project;
            const isOwner = project.ownerId === account.id;
            return (
              <li className="space-y-3 py-4" key={application.id}>
                <h2 className="wrap-anywhere font-semibold">
                  {isOwner ? (
                    <Link className="site-link" href={'/projects/' + project.id}>
                      {project.title}
                    </Link>
                  ) : (
                    project.title
                  )}
                  {' · '}
                  {application.role.title}
                </h2>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span>
                    {isOwner
                      ? 'From ' + (application.applicant.profile?.displayName ?? 'a DIU member')
                      : 'Your application'}
                  </span>
                  <time dateTime={application.appliedAt}>
                    {dateLabel.format(new Date(application.appliedAt))}
                  </time>
                  <span aria-live="polite" className="directory-tag capitalize">
                    {application.status.toLowerCase()}
                  </span>
                </div>
                <p className="wrap-anywhere whitespace-pre-wrap">{application.introduction}</p>
                {application.status === 'PENDING' && (
                  <ManageApplication id={application.id} isOwner={isOwner} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
