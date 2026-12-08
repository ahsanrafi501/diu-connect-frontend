import type { ReactNode } from 'react';
import { Brand } from '@/components/shell/brand';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand />
        </div>
      </header>
      <main className="auth-main page-width" id="main-content" tabIndex={-1}>
        <div className="auth-card">{children}</div>
      </main>
    </>
  );
}
