import type { Profile } from './types';

export function canPublishOpportunity(profile: Profile | null) {
  return (
    !!profile?.displayName &&
    profile.account.affiliations.some(
      ({ kind, verificationRequests }) =>
        (kind === 'ALUMNUS' || kind === 'FACULTY') && verificationRequests.length > 0,
    )
  );
}
