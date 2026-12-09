import type { Metadata } from 'next';
import Link from 'next/link';
import { ProjectEditor } from '@/components/features/project-editor';
import { DirectoryAccess } from '@/components/server/directory-access';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Affiliation, Catalog, Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'New project' };

export default async function NewProject() {
  await requireSession();
  const [profile, affiliations, catalog] = await Promise.all([
    apiGet<Profile | null>('/profiles/me'),
    apiGet<Affiliation[]>('/affiliations'),
    apiGet<Catalog>('/catalog'),
  ]);
  const eligible =
    profile?.displayName &&
    affiliations.some(({ verificationRequests }) =>
      verificationRequests.some(({ status, revokedAt }) => status === 'APPROVED' && !revokedAt),
    );

  return (
    <section className="member-panel space-y-5">
      <Link className="site-link" href="/projects">
        Back to projects
      </Link>
      <h1>New project</h1>
      {eligible ? (
        <ProjectEditor skills={catalog.skills} />
      ) : (
        <DirectoryAccess message="Complete your profile and get an academic affiliation approved to publish projects." />
      )}
    </section>
  );
}
