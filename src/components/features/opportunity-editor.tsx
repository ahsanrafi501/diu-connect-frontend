'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiMutation } from '@/lib/client-api';
import type { NamedItem, Opportunity } from '@/lib/types';

type EditValues = Pick<
  Opportunity,
  'id' | 'title' | 'description' | 'type' | 'eligibility' | 'locationMode' | 'applicationUrl'
> & {
  deadlineDate: string;
};

const types = [
  ['INTERNSHIP', 'Internship'],
  ['JOB', 'Job'],
  ['SCHOLARSHIP', 'Scholarship'],
  ['EVENT', 'Event'],
  ['RESEARCH', 'Research'],
  ['OTHER', 'Other'],
];

export function OpportunityEditor({
  listing,
  skills = [],
}: {
  listing?: EditValues;
  skills?: NamedItem[];
}) {
  const router = useRouter();
  const save = useMutation({
    mutationFn: (data: FormData) => {
      const text = (name: string) => String(data.get(name) ?? '').trim();
      const date = text('deadlineDate');
      const applicationUrl = text('applicationUrl');
      const timing =
        date === (listing?.deadlineDate ?? '')
          ? {}
          : {
              deadline: date ? new Date(date + 'T23:59:59+06:00').toISOString() : null,
            };
      return apiMutation<{ id: string }>(
        listing ? '/opportunities/' + listing.id : '/opportunities',
        listing ? 'PATCH' : 'POST',
        {
          title: text('title'),
          description: text('description'),
          type: text('type'),
          eligibility: text('eligibility'),
          locationMode: text('locationMode'),
          ...timing,
          ...(listing
            ? { applicationUrl: applicationUrl || null }
            : {
                applicationUrl: applicationUrl || undefined,
                skillIds: data.getAll('skillIds').map(String),
              }),
        },
      );
    },
    onSuccess: ({ id }) => router.replace('/opportunities/' + id),
  });
  const busy = save.isPending || save.isSuccess;

  return (
    <form
      className="space-y-5"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) save.mutate(new FormData(event.currentTarget));
      }}
    >
      <fieldset className="space-y-5" disabled={busy}>
        <div className="space-y-2">
          <Label htmlFor="title">Opportunity title</Label>
          <Input
            className="h-11"
            defaultValue={listing?.title}
            id="title"
            name="title"
            minLength={3}
            maxLength={160}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            className="min-h-24"
            defaultValue={listing?.description}
            id="description"
            name="description"
            minLength={20}
            maxLength={10000}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="eligibility">Eligibility</Label>
          <Textarea
            defaultValue={listing?.eligibility}
            id="eligibility"
            name="eligibility"
            minLength={3}
            maxLength={3000}
            required
          />
        </div>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="type">Opportunity type</Label>
            <select
              className="profile-select"
              defaultValue={listing?.type ?? 'INTERNSHIP'}
              id="type"
              name="type"
            >
              {types.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="locationMode">Location</Label>
            <select
              className="profile-select"
              defaultValue={listing?.locationMode ?? 'ONSITE'}
              id="locationMode"
              name="locationMode"
            >
              <option value="ONSITE">On-site</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="deadlineDate">Application deadline (optional)</Label>
          <Input
            aria-describedby="deadline-note"
            className="h-11"
            defaultValue={listing?.deadlineDate}
            id="deadlineDate"
            name="deadlineDate"
            type="date"
          />
          <p className="text-sm text-muted-foreground" id="deadline-note">
            The deadline is the end of the selected day in Bangladesh.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="applicationUrl">Application URL (optional)</Label>
          <Input
            className="h-11"
            defaultValue={listing?.applicationUrl ?? ''}
            id="applicationUrl"
            name="applicationUrl"
            type="url"
            maxLength={2048}
          />
        </div>
        {!listing && skills.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Relevant skills</legend>
            <div className="profile-options">
              {skills.map((skill) => (
                <label key={skill.id}>
                  <input name="skillIds" type="checkbox" value={skill.id} />
                  {skill.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </fieldset>
      {save.error && (
        <p className="form-error" role="alert">
          {save.error.message}
        </p>
      )}
      <Button className="h-11" disabled={busy} type="submit">
        {busy ? 'Saving…' : listing ? 'Save opportunity changes' : 'Publish opportunity'}
      </Button>
    </form>
  );
}
