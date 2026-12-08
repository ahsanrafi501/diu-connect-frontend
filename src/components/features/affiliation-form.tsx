'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';
import type { Department } from '@/lib/types';

export function AffiliationForm({
  departments,
  currentYear,
}: {
  departments: Department[];
  currentYear: number;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const submit = useMutation({
    mutationFn: (data: FormData) => {
      const startYear = Number(data.get('startYear'));
      const end = data.get('endYear');
      const endYear = end ? Number(end) : undefined;
      if (endYear !== undefined && endYear < startYear) {
        throw new Error('End year must not precede start year.');
      }

      return apiMutation('/affiliations', 'POST', {
        departmentId: data.get('departmentId'),
        kind: data.get('kind'),
        startYear,
        endYear,
        institutionalIdentifier:
          String(data.get('institutionalIdentifier') ?? '').trim() || undefined,
        evidenceRef: String(data.get('evidenceRef') ?? '').trim() || undefined,
      });
    },
    onSuccess: () => {
      form.current?.reset();
      router.refresh();
    },
    gcTime: 0,
  });

  return (
    <form
      className="space-y-4"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        if (!submit.isPending) submit.mutate(new FormData(event.currentTarget));
      }}
      ref={form}
    >
      <fieldset className="space-y-4" disabled={submit.isPending}>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="kind">Affiliation type</Label>
            <select className="profile-select" id="kind" name="kind" required>
              <option value="STUDENT">Student</option>
              <option value="ALUMNUS">Alumni</option>
              <option value="FACULTY">Faculty</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="departmentId">Department</Label>
            <select
              className="profile-select"
              defaultValue=""
              id="departmentId"
              name="departmentId"
              required
            >
              <option value="" disabled>
                Choose a department
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="profile-fields">
          <div className="space-y-2">
            <Label htmlFor="startYear">Start year</Label>
            <Input
              className="h-11"
              id="startYear"
              name="startYear"
              type="number"
              min={1970}
              max={currentYear + 1}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endYear">End year (optional)</Label>
            <Input
              className="h-11"
              id="endYear"
              name="endYear"
              type="number"
              min={1970}
              max={currentYear + 10}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="institutionalIdentifier">Student or staff ID (optional)</Label>
          <Input
            className="h-11"
            id="institutionalIdentifier"
            name="institutionalIdentifier"
            minLength={2}
            maxLength={100}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="evidenceRef">Evidence reference (optional)</Label>
          <Input
            aria-describedby="reference-hint"
            className="h-11"
            id="evidenceRef"
            name="evidenceRef"
            maxLength={2048}
          />
          <p id="reference-hint">
            Your ID and evidence reference are available to authorized reviewers.
          </p>
        </div>
      </fieldset>
      {submit.error && (
        <p className="form-error" role="alert">
          {submit.error.message}
        </p>
      )}
      {submit.isSuccess && (
        <p className="text-sm text-primary" role="status">
          Affiliation submitted for review.
        </p>
      )}
      <Button className="h-11" disabled={submit.isPending} type="submit">
        {submit.isPending ? 'Submitting…' : 'Submit for review'}
      </Button>
    </form>
  );
}
