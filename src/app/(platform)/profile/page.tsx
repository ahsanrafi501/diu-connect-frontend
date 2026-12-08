import type { Metadata } from 'next';
import { ProfileForm } from '@/components/features/profile-form';
import { apiGet, requireSession } from '@/lib/server-api';
import type { Catalog, Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'My profile' };

export default async function MyProfile() {
  await requireSession();
  const [profile, catalog] = await Promise.all([
    apiGet<Profile | null>('/profiles/me'),
    apiGet<Catalog>('/catalog'),
  ]);

  return (
    <section aria-labelledby="profile-title" className="member-panel">
      <h1 id="profile-title">My profile</h1>
      <ProfileForm key={profile?.version ?? 0} profile={profile} catalog={catalog} />
    </section>
  );
}
