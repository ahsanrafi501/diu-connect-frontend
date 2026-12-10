'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiMutation } from '@/lib/client-api';

export function CopyMcpEndpoint({ endpoint }: { endpoint: string }) {
  const [notice, setNotice] = useState('');

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(endpoint);
      setNotice('Endpoint copied.');
    } catch {
      setNotice('Select and copy the endpoint from the field.');
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="mcp-endpoint">MCP endpoint</Label>
      <div className="flex flex-wrap gap-2">
        <Input className="h-11 min-w-0 flex-1" id="mcp-endpoint" readOnly value={endpoint} />
        <Button className="h-11" onClick={copyEndpoint} type="button" variant="outline">
          Copy endpoint
        </Button>
      </div>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}

export function RevokeMcpLink({ id }: { id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const revoke = useMutation({
    mutationFn: () => apiMutation<void>('/mcp-links/' + id, 'DELETE'),
    onSuccess: () => router.refresh(),
  });
  const busy = revoke.isPending || revoke.isSuccess;

  if (!confirming)
    return (
      <Button onClick={() => setConfirming(true)} type="button" variant="outline">
        Revoke link
      </Button>
    );

  return (
    <div className="space-y-2">
      <p>Revoking blocks this app’s current access to your DIU Connect account.</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => revoke.mutate()} type="button">
          {busy ? 'Revoking…' : 'Confirm revoke'}
        </Button>
        <Button
          disabled={busy}
          onClick={() => {
            revoke.reset();
            setConfirming(false);
          }}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
      </div>
      {revoke.error && (
        <p className="form-error" role="alert">
          {revoke.error.message}
        </p>
      )}
    </div>
  );
}
