'use client';
import { useMutation } from '@tanstack/react-query';
import { useHydrated } from '@/lib/use-hydrated';
import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiMutation } from '@/lib/client-api';
export function StartMessage({ recipientId }: { recipientId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const open = useMutation({
    mutationFn: () => apiMutation<{ id: string }>('/conversations', 'POST', { recipientId }),
    onSuccess: (thread) => router.push('/conversations/' + thread.id),
  });
  return (
    <div>
      <Button type="button" disabled={open.isPending || !hydrated} onClick={() => open.mutate()}>
        <MessageCircle aria-hidden="true" className="size-4" />
        {open.isPending ? 'Opening…' : 'Send a message'}
      </Button>
      {open.error && (
        <p className="form-error" role="alert">
          {open.error.message}
        </p>
      )}
    </div>
  );
}
