import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { OpportunityEditor } from '@/components/features/opportunity-editor';
import { DirectoryAccess } from '@/components/server/directory-access';
import { canPublishOpportunity } from '@/lib/opportunity-publisher';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Opportunity, Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit opportunity' };
const dhakaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' });

export default async function EditOpportunity({ params }: PageProps<'/opportunities/[id]/edit'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();
  let listing: Opportunity;
  try {
    listing = await apiGet<Opportunity>('/opportunities/' + id);
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) notFound();
    throw error;
  }
  if (listing.authorId !== account.id || listing.status !== 'OPEN') notFound();
  const profile = await apiGet<Profile | null>('/profiles/me');
  const { title, description, eligibility, type, locationMode, deadline, applicationUrl } = listing;

  return (
    <section className="member-panel space-y-5">
      <Link className="site-link" href={'/opportunities/' + id}>
        Back to opportunity
      </Link>
      <h1>Edit opportunity</h1>
      {canPublishOpportunity(profile) ? (
        <OpportunityEditor
          listing={{
            id,
            title,
            description,
            eligibility,
            type,
            locationMode,
            applicationUrl,
            deadlineDate: deadline ? dhakaDate.format(new Date(deadline)) : '',
          }}
        />
      ) : (
        <DirectoryAccess message="Editing requires a complete profile and an approved alumni or faculty affiliation." />
      )}
    </section>
  );
}
