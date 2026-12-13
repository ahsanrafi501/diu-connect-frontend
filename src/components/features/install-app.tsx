'use client';

import { Download, Check } from 'lucide-react';
import { usePwa } from '@/components/pwa-provider';
import { Button } from '@/components/ui/button';

export function InstallApp() {
  const { installed, canInstall, installing, error, install } = usePwa();
  if (installed)
    return (
      <p role="status" className="flex items-center gap-2 font-medium text-primary">
        <Check aria-hidden="true" className="size-5" />
        DIU Connect is ready as an app on this device.
      </p>
    );

  return (
    <div className="space-y-3">
      {canInstall || installing ? (
        <Button type="button" disabled={installing} onClick={() => void install()}>
          <Download aria-hidden="true" className="size-4" />
          {installing ? 'Opening install prompt…' : 'Install DIU Connect'}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Install from your browser menu using the steps below. If an install button becomes
          available, it will appear here.
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}
