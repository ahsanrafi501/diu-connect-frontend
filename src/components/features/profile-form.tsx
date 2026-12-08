'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, apiMutation } from '@/lib/client-api';
import type { Catalog, Profile } from '@/lib/types';

function profileFields(form: FormData, expectedVersion: number) {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const hours = text('availabilityHours');
  return {
    displayName: text('displayName'),
    headline: text('headline') || null,
    bio: text('bio') || null,
    availabilityHours: hours ? Number(hours) : null,
    portfolioUrl: text('portfolioUrl') || null,
    visibility: text('visibility'),
    skillIds: form.getAll('skillIds').map(String),
    interestIds: form.getAll('interestIds').map(String),
    expectedVersion,
  };
}

export function ProfileForm({ profile, catalog }: { profile: Profile | null; catalog: Catalog }) {
  const [version, setVersion] = useState(profile?.version ?? 0);
  const save = useMutation({
    mutationFn: (fields: ReturnType<typeof profileFields>) => {
      if (fields.skillIds.length > 30 || fields.interestIds.length > 30) {
        throw new Error('Choose up to 30 skills and 30 interests.');
      }
      if (fields.displayName.length < 2)
        throw new Error('Enter at least two characters for your display name.');
      return apiMutation<Profile>('/profiles/me', 'PATCH', fields);
    },
    onSuccess: (saved) => setVersion(saved.version),
  });
  const conflict = save.error instanceof ApiError && save.error.code === 'PROFILE_CONFLICT';

  return (
    <form
      className="mt-5 space-y-5"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!save.isPending && !conflict) {
          save.mutate(profileFields(new FormData(event.currentTarget), version));
        }
      }}
    >
      <fieldset className="space-y-5" disabled={save.isPending}>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="displayName">Display name</Label>
            <Input
              className="h-11"
              id="displayName"
              name="displayName"
              required
              minLength={2}
              maxLength={100}
              defaultValue={profile?.displayName ?? ''}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="headline">Headline</Label>
            <Input
              className="h-11"
              id="headline"
              name="headline"
              maxLength={160}
              defaultValue={profile?.headline ?? ''}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bio">About you</Label>
          <Textarea
            className="min-h-24"
            id="bio"
            name="bio"
            maxLength={3000}
            defaultValue={profile?.bio ?? ''}
          />
        </div>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="availabilityHours">Available hours per week</Label>
            <Input
              className="h-11"
              id="availabilityHours"
              name="availabilityHours"
              type="number"
              min={0}
              max={168}
              step="0.01"
              defaultValue={profile?.availabilityHours ?? ''}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="portfolioUrl">Portfolio URL</Label>
            <Input
              className="h-11"
              id="portfolioUrl"
              name="portfolioUrl"
              type="url"
              maxLength={2048}
              defaultValue={profile?.portfolioUrl ?? ''}
            />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Skills</legend>
          <div className="profile-options">
            {catalog.skills.length === 0 && (
              <p className="text-sm text-muted-foreground">No skills are available yet.</p>
            )}
            {catalog.skills.map((skill) => (
              <label key={skill.id}>
                <input
                  type="checkbox"
                  name="skillIds"
                  value={skill.id}
                  defaultChecked={profile?.skills.some((entry) => entry.skill.id === skill.id)}
                />
                {skill.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Interests</legend>
          <div className="profile-options">
            {catalog.interests.length === 0 && (
              <p className="text-sm text-muted-foreground">No interests are available yet.</p>
            )}
            {catalog.interests.map((interest) => (
              <label key={interest.id}>
                <input
                  type="checkbox"
                  name="interestIds"
                  value={interest.id}
                  defaultChecked={profile?.interests.some(
                    (entry) => entry.interest.id === interest.id,
                  )}
                />
                {interest.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <Label htmlFor="visibility">Who can discover your profile?</Label>
          <select
            className="profile-select"
            id="visibility"
            name="visibility"
            defaultValue={profile?.visibility ?? 'MEMBERS'}
          >
            <option value="MEMBERS">Verified members</option>
            <option value="CONNECTIONS">Accepted connections</option>
            <option value="PRIVATE">Only me</option>
          </select>
        </div>
      </fieldset>
      {save.error && (
        <p className="form-error" role="alert">
          {save.error.message}
        </p>
      )}
      {save.isSuccess && (
        <p className="text-sm text-primary" role="status">
          Profile saved.
        </p>
      )}
      {conflict ? (
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Reload profile
        </Button>
      ) : (
        <Button className="h-11" type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      )}
    </form>
  );
}
