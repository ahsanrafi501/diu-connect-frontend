'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiMutation } from '@/lib/client-api';
import type { NamedItem, Project } from '@/lib/types';

type EditValues = Pick<Project, 'id' | 'title' | 'description' | 'stage' | 'compensationKind'> & {
  closingDate: string;
};

export function ProjectEditor({
  project,
  skills = [],
}: {
  project?: EditValues;
  skills?: NamedItem[];
}) {
  const router = useRouter();
  const [roles, setRoles] = useState([0]);
  const nextRole = useRef(1);
  const save = useMutation({
    mutationFn: (form: FormData) => {
      const text = (name: string) => String(form.get(name) ?? '').trim();
      const date = text('closingDate');
      const timing =
        date === (project?.closingDate ?? '')
          ? {}
          : { expiresAt: date ? new Date(date + 'T23:59:59+06:00').toISOString() : null };
      return apiMutation<{ id: string }>(
        project ? '/projects/' + project.id : '/projects',
        project ? 'PATCH' : 'POST',
        {
          title: text('title'),
          description: text('description'),
          stage: text('stage'),
          compensationKind: text('compensationKind'),
          ...timing,
          ...(!project && {
            roles: roles.map((id) => ({
              title: text('role-title-' + id),
              capacity: Number(text('role-capacity-' + id)),
              expectedHours: Number(text('role-hours-' + id)),
              skillIds: form.getAll('role-skill-' + id).map(String),
            })),
          }),
        },
      );
    },
    onSuccess: ({ id }) => router.replace('/projects/' + id),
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
          <Label htmlFor="title">Project title</Label>
          <Input
            id="title"
            name="title"
            className="h-11"
            defaultValue={project?.title}
            minLength={3}
            maxLength={160}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Project description</Label>
          <Textarea
            id="description"
            name="description"
            className="min-h-24"
            defaultValue={project?.description}
            minLength={20}
            maxLength={10000}
            required
          />
        </div>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="stage">Project stage</Label>
            <select
              className="profile-select"
              id="stage"
              name="stage"
              defaultValue={project?.stage ?? 'IDEA'}
            >
              <option value="IDEA">Idea</option>
              <option value="PROTOTYPE">Prototype</option>
              <option value="DEVELOPMENT">Development</option>
              <option value="LAUNCHED">Launched</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="compensationKind">Compensation</Label>
            <select
              className="profile-select"
              id="compensationKind"
              name="compensationKind"
              defaultValue={project?.compensationKind ?? 'UNPAID'}
            >
              <option value="UNPAID">Unpaid</option>
              <option value="PAID">Paid</option>
              <option value="EQUITY">Equity</option>
              <option value="NEGOTIABLE">Negotiable</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="closingDate">Closing date (optional)</Label>
          <Input
            aria-describedby="closing-date-note"
            id="closingDate"
            name="closingDate"
            className="h-11"
            type="date"
            defaultValue={project?.closingDate}
          />
          <p className="text-sm text-muted-foreground" id="closing-date-note">
            Recruitment closes at the end of the selected day in Bangladesh.
          </p>
        </div>
        {!project && (
          <fieldset className="space-y-4">
            <legend className="mb-3 font-semibold">Project roles</legend>
            {roles.map((id, index) => (
              <fieldset className="space-y-4 rounded-lg border border-border p-3" key={id}>
                <legend className="px-1 text-sm font-semibold">Role {index + 1}</legend>
                <div className="space-y-2">
                  <Label htmlFor={'role-title-' + id}>Role title</Label>
                  <Input
                    id={'role-title-' + id}
                    name={'role-title-' + id}
                    minLength={2}
                    maxLength={120}
                    required
                  />
                </div>
                <div className="profile-fields">
                  <div className="space-y-2">
                    <Label htmlFor={'role-capacity-' + id}>Open places</Label>
                    <Input
                      id={'role-capacity-' + id}
                      name={'role-capacity-' + id}
                      type="number"
                      defaultValue={1}
                      min={1}
                      max={100}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={'role-hours-' + id}>Hours per week</Label>
                    <Input
                      id={'role-hours-' + id}
                      name={'role-hours-' + id}
                      type="number"
                      defaultValue={5}
                      step="0.01"
                      min={0.5}
                      max={168}
                      required
                    />
                  </div>
                </div>
                {skills.length > 0 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium">Role skills</legend>
                    <div className="profile-options">
                      {skills.map((skill) => (
                        <label key={skill.id}>
                          <input type="checkbox" name={'role-skill-' + id} value={skill.id} />
                          {skill.name}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                {roles.length > 1 && (
                  <Button
                    aria-label={'Remove role ' + (index + 1)}
                    type="button"
                    variant="outline"
                    onClick={() => setRoles((current) => current.filter((key) => key !== id))}
                  >
                    Remove role
                  </Button>
                )}
              </fieldset>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={roles.length >= 20}
              onClick={() => {
                const id = nextRole.current++;
                setRoles((current) => [...current, id]);
              }}
            >
              Add role
            </Button>
          </fieldset>
        )}
      </fieldset>
      {save.error && (
        <p className="form-error" role="alert">
          {save.error.message}
        </p>
      )}
      <Button className="h-11" disabled={busy} type="submit">
        {busy ? 'Saving…' : project ? 'Save project changes' : 'Publish project'}
      </Button>
    </form>
  );
}
