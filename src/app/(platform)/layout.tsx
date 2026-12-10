import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SignOutButton } from '@/components/features/sign-out-button';
import { Brand } from '@/components/shell/brand';
import { MemberNav } from '@/components/shell/member-nav';
import { requireSession } from '@/lib/server-api';

export const metadata: Metadata = { robots: { index: false } };

export default async function MemberLayout({ children }: { children: ReactNode }) {
  const { account } = await requireSession();
  const moderator = account.accessRoles.some(
    ({ role }) => role.code === 'ADMIN' || role.code === 'MODERATOR',
  );

  return (
    <>
      <header className="member-header site-header">
        <div className="member-header-content page-width">
          <Brand href="/dashboard" />
          <form
            action="/members"
            aria-label="People directory"
            className="member-search"
            method="get"
            role="search"
          >
            <label className="sr-only" htmlFor="member-search">
              Search people
            </label>
            <input
              className="directory-input min-w-0"
              id="member-search"
              maxLength={100}
              name="q"
              placeholder="Search people"
              type="search"
            />
            <button className="directory-submit" type="submit">
              Search
            </button>
          </form>
          <SignOutButton />
          <MemberNav moderator={moderator} />
        </div>
      </header>
      <main className="member-content page-width" id="main-content" tabIndex={-1}>
        {children}
      </main>
    </>
  );
}
