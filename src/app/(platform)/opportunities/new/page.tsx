import type { Metadata } from 'next';
import Link from 'next/link';
import { OpportunityEditor } from '@/components/features/opportunity-editor';
import { DirectoryAccess } from '@/components/server/directory-access';
import { canPublishOpportunity } from '@/lib/opportunity-publisher';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Catalog, Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'New opportunity' };

export default async function NewOpportunity() {
  await requireSession();
  const [profile, catalog] = await Promise.all([
    apiGet<Profile | null>('/profiles/me'),
    apiGet<Catalog>('/catalog'),
  ]);

  return (
    <section className="member-panel space-y-5">
      <Link className="site-link" href="/opportunities">
        Back to opportunities
      </Link>
      <h1>New opportunity</h1>
      {canPublishOpportunity(profile) ? (
        <OpportunityEditor skills={catalog.skills} />
      ) : (
        <DirectoryAccess message="Publishing requires a complete profile and an approved alumni or faculty affiliation." />
      )}
    </section>
  );
}
