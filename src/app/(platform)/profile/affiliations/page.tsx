import type { Metadata } from 'next';
import Link from 'next/link';
import { AffiliationForm } from '@/components/features/affiliation-form';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Affiliation, Catalog, VerificationRequest } from '@/lib/types';

export const metadata: Metadata = { title: 'Academic affiliations' };

const kindLabels: Record<Affiliation['kind'], string> = {
  STUDENT: 'Student',
  ALUMNUS: 'Alumni',
  FACULTY: 'Faculty',
};

const statusLabels: Record<VerificationRequest['status'], string> = {
  PENDING: 'Pending review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  REVOKED: 'Revoked',
};

export default async function AcademicAffiliations() {
  await requireSession();
  const [affiliations, catalog] = await Promise.all([
    apiGet<Affiliation[]>('/affiliations'),
    apiGet<Catalog>('/catalog'),
  ]);

  return (
    <section aria-labelledby="affiliations-title" className="member-panel">
      <Link className="site-link" href="/profile">
        Back to my profile
      </Link>
      <h1 className="mt-3" id="affiliations-title">
        Academic affiliations
      </h1>
      <section aria-labelledby="submissions-title" className="settings-section mt-5">
        <h2 id="submissions-title">Your submissions</h2>
        {affiliations.length === 0 ? (
          <p>You haven’t submitted an affiliation yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {affiliations.map((affiliation) => {
              const review = affiliation.verificationRequests[0];
              return (
                <li className="space-y-1 py-3" key={affiliation.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h3 className="font-semibold">
                      {kindLabels[affiliation.kind]} · {affiliation.department.name}
                    </h3>
                    {review && (
                      <span className="text-sm font-semibold">{statusLabels[review.status]}</span>
                    )}
                  </div>
                  <p>
                    {affiliation.startYear}–{affiliation.endYear ?? 'present'}
                  </p>
                  {review?.reviewReason && (
                    <p className="wrap-anywhere">Review note: {review.reviewReason}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section aria-labelledby="new-affiliation-title" className="settings-section mt-6">
        <h2 id="new-affiliation-title">Submit an affiliation</h2>
        <p>An approved affiliation confirms your academic role at DIU.</p>
        {catalog.departments.length ? (
          <AffiliationForm
            departments={catalog.departments}
            currentYear={new Date().getFullYear()}
          />
        ) : (
          <p>The department list is unavailable. Try again when a department is available.</p>
        )}
      </section>
    </section>
  );
}
