import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ModerationDecision } from '@/components/features/moderation-decision';
import { readListQuery } from '@/components/server/list-controls';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Report, VerificationQueueItem } from '@/lib/types';

export const metadata: Metadata = { title: 'Moderation' };
const pageSize = 20;

function reportTarget(report: Report) {
  if (report.targetPostId)
    return { title: 'Community post', type: 'Post', excerpt: report.targetPost?.body };
  if (report.targetCommentId)
    return { title: 'Post comment', type: 'Comment', excerpt: report.targetComment?.body };
  if (report.targetAccountId)
    return {
      title: report.targetAccount?.profile?.displayName ?? 'DIU member',
      type: 'Profile',
    };
  if (report.targetProjectId)
    return {
      title: report.targetProject?.title ?? 'Project',
      type: 'Project',
      excerpt: report.targetProject?.description,
    };
  if (report.targetOpportunityId)
    return {
      title: report.targetOpportunity?.title ?? 'Opportunity',
      type: 'Opportunity',
      excerpt: report.targetOpportunity?.description,
    };
  return { title: 'Direct message', type: 'Message', excerpt: report.targetMessage?.body };
}

export default async function Moderation({ searchParams }: PageProps<'/moderation'>) {
  const [{ account }, query] = await Promise.all([requireSession(), searchParams]);
  if (!account.accessRoles.some(({ role }) => role.code === 'ADMIN' || role.code === 'MODERATOR'))
    notFound();
  const { page } = readListQuery(query);
  const view = query.view === 'reports' ? 'reports' : 'verifications';
  const pagination = '?page=' + page + '&limit=' + pageSize;
  const reports =
    view === 'reports' ? await apiGet<Report[]>('/moderation/reports' + pagination) : [];
  const requests =
    view === 'verifications'
      ? await apiGet<VerificationQueueItem[]>('/moderation/verifications' + pagination)
      : [];
  const count = reports.length + requests.length;
  const pageHref = (target: number) => '/moderation?view=' + view + '&page=' + target;

  return (
    <section aria-labelledby="moderation-title" className="member-panel directory-panel space-y-5">
      <h1 id="moderation-title">Moderation</h1>
      <nav aria-label="Moderation queues" className="flex flex-wrap gap-4">
        <Link
          aria-current={view === 'verifications' ? 'page' : undefined}
          className="site-link"
          href="/moderation"
        >
          Affiliation requests
        </Link>
        <Link
          aria-current={view === 'reports' ? 'page' : undefined}
          className="site-link"
          href="/moderation?view=reports"
        >
          Content reports
        </Link>
      </nav>
      {count === 0 && (
        <p className="text-muted-foreground">
          {view === 'reports'
            ? 'No open reports on this page.'
            : 'No pending affiliation requests on this page.'}
        </p>
      )}
      {count > 0 && (
        <ul className="divide-y divide-border">
          {requests.map((item) => {
            const affiliation = item.affiliation;
            return (
              <li className="min-w-0 space-y-3 py-4" key={item.id}>
                <h2 className="wrap-anywhere font-semibold">
                  {affiliation.account.profile?.displayName ?? affiliation.account.email}
                </h2>
                <p className="capitalize">
                  {affiliation.kind === 'ALUMNUS' ? 'Alumni' : affiliation.kind.toLowerCase()} ·{' '}
                  {affiliation.department.name} · {affiliation.startYear}–
                  {affiliation.endYear ?? 'present'}
                </p>
                {affiliation.institutionalIdentifier && (
                  <p className="wrap-anywhere text-sm">
                    Student or staff ID: {affiliation.institutionalIdentifier}
                  </p>
                )}
                {item.evidenceRef && (
                  <p className="wrap-anywhere text-sm">Evidence reference: {item.evidenceRef}</p>
                )}
                {affiliation.account.id !== account.id ? (
                  <ModerationDecision id={item.id} kind="verifications" />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Another moderator must review this request.
                  </p>
                )}
              </li>
            );
          })}
          {reports.map((report) => {
            const target = reportTarget(report);
            const conflicted =
              report.reporterId === account.id ||
              report.targetAccountId === account.id ||
              report.targetPost?.authorId === account.id ||
              report.targetComment?.authorId === account.id;
            return (
              <li className="min-w-0 space-y-3 py-4" key={report.id}>
                <h2 className="wrap-anywhere font-semibold">{target.title}</h2>
                <p className="text-sm text-muted-foreground">{target.type} report</p>
                <p className="wrap-anywhere whitespace-pre-wrap">
                  <strong>Report reason:</strong> {report.reason}
                </p>
                {target.excerpt && (
                  <blockquote className="wrap-anywhere whitespace-pre-wrap border-l-2 border-border pl-3 text-sm">
                    {target.excerpt}
                  </blockquote>
                )}
                {conflicted ? (
                  <p className="text-sm text-muted-foreground">
                    Another moderator must review this report.
                  </p>
                ) : (
                  <ModerationDecision
                    accountTarget={Boolean(report.targetAccountId)}
                    id={report.id}
                    kind="reports"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {(page > 1 || count === pageSize) && (
        <nav aria-label="Moderation pages" className="flex flex-wrap items-center gap-4">
          {page > 1 && (
            <Link className="site-link" href={pageHref(page - 1)}>
              Previous
            </Link>
          )}
          <span className="text-sm text-muted-foreground">Page {page}</span>
          {count === pageSize && page < 10_000 && (
            <Link className="site-link" href={pageHref(page + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
