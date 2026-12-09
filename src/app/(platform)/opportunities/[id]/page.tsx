import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { CloseListing } from '@/components/features/close-listing';
import { ReportForm } from '@/components/features/report-form';
import { SaveOpportunity } from '@/components/features/save-opportunity';
import { DirectoryAccess } from '@/components/server/directory-access';
import { canPublishOpportunity } from '@/lib/opportunity-publisher';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Opportunity, Profile, SavedOpportunity } from '@/lib/types';

export const metadata: Metadata = { title: 'Opportunity details' };
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Dhaka' });

export default async function OpportunityDetails({ params }: PageProps<'/opportunities/[id]'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  let listing: Opportunity;
  try {
    listing = await apiGet<Opportunity>('/opportunities/' + id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 404) notFound();
    if (error.code !== 'VERIFICATION_REQUIRED') throw error;
    return (
      <section className="member-panel space-y-4">
        <h1>Opportunity details</h1>
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to browse opportunities." />
      </section>
    );
  }

  const deadline = listing.deadline ? new Date(listing.deadline) : null;
  // This dynamic Server Component evaluates the deadline for the current request.
  // eslint-disable-next-line react-hooks/purity
  const open = listing.status === 'OPEN' && (!deadline || deadline.getTime() > Date.now());
  const managesListing = listing.authorId === account.id && listing.status === 'OPEN';
  const [savedListings, profile] = await Promise.all([
    open ? apiGet<SavedOpportunity[]>('/opportunities/saved') : [],
    managesListing ? apiGet<Profile | null>('/profiles/me') : null,
  ]);
  const saved = savedListings.some(({ opportunity }) => opportunity.id === id);
  const applicationUrl =
    open && listing.applicationUrl && /^https?:\/\//i.test(listing.applicationUrl)
      ? listing.applicationUrl
      : null;

  return (
    <article className="member-panel space-y-5">
      <Link className="site-link" href="/opportunities">
        Back to opportunities
      </Link>
      <header className="space-y-3">
        <h1 className="wrap-anywhere">{listing.title}</h1>
        {listing.author.profile?.displayName && (
          <p className="wrap-anywhere text-sm text-muted-foreground">
            Posted by {listing.author.profile.displayName}
          </p>
        )}
        <dl className="flex flex-wrap gap-4 text-sm">
          <div>
            <dt className="font-semibold">Type</dt>
            <dd className="capitalize">{listing.type.toLowerCase()}</dd>
          </div>
          <div>
            <dt className="font-semibold">Location</dt>
            <dd className="capitalize">
              {listing.locationMode === 'ONSITE' ? 'On-site' : listing.locationMode.toLowerCase()}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Status</dt>
            <dd>{open ? 'Open' : listing.status === 'OPEN' ? 'Expired' : 'Closed'}</dd>
          </div>
          {deadline && listing.deadline && (
            <div>
              <dt className="font-semibold">Deadline</dt>
              <dd>
                <time dateTime={listing.deadline}>{dateLabel.format(deadline)}</time>
              </dd>
            </div>
          )}
        </dl>
        <div className="flex flex-wrap items-start gap-4">
          {applicationUrl && (
            <a
              className="site-link"
              href={applicationUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              Open application site
            </a>
          )}
          {open && <SaveOpportunity id={id} initialSaved={saved} />}
          {managesListing && canPublishOpportunity(profile) && (
            <Link className="site-link" href={'/opportunities/' + id + '/edit'}>
              Edit opportunity
            </Link>
          )}
          {managesListing && <CloseListing id={id} kind="opportunity" />}
        </div>
      </header>
      <section className="directory-detail-section">
        <h2>About the opportunity</h2>
        <p className="wrap-anywhere whitespace-pre-wrap">{listing.description}</p>
      </section>
      <section className="directory-detail-section">
        <h2>Who can apply</h2>
        <p className="wrap-anywhere whitespace-pre-wrap">{listing.eligibility}</p>
      </section>
      {listing.skills.length > 0 && (
        <section className="directory-detail-section">
          <h2>Skills</h2>
          <ul className="flex flex-wrap gap-2">
            {listing.skills.map(({ skill }) => (
              <li className="directory-tag" key={skill.id}>
                {skill.name}
              </li>
            ))}
          </ul>
        </section>
      )}
      {listing.authorId !== account.id && <ReportForm id={id} kind="opportunity" />}
    </article>
  );
}
