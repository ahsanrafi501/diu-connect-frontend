'use client';

import { Button } from '@/components/ui/button';

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="auth-main page-width" id="main-content" tabIndex={-1}>
      <section aria-labelledby="error-title" className="auth-card">
        <h1 id="error-title">This page couldn’t load</h1>
        <p className="auth-description">Try loading it again.</p>
        <Button onClick={retry} type="button">
          Try again
        </Button>
      </section>
    </main>
  );
}
