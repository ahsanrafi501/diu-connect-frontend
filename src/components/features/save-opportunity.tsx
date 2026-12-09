'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiMutation } from '@/lib/client-api';

export function SaveOpportunity({ id, initialSaved }: { id: string; initialSaved: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const update = useMutation({
    mutationFn: (shouldSave: boolean) =>
      apiMutation('/opportunities/' + id + '/save', shouldSave ? 'PUT' : 'DELETE'),
    onSuccess: (_result, shouldSave) => {
      setSaved(shouldSave);
      router.refresh();
    },
  });
  return (
    <div className="space-y-2">
      <Button
        disabled={update.isPending}
        onClick={() => update.mutate(!saved)}
        type="button"
        variant="outline"
      >
        {saved ? 'Remove from saved' : 'Save opportunity'}
      </Button>
      {update.error && (
        <p className="form-error" role="alert">
          {update.error.message}
        </p>
      )}
    </div>
  );
}
