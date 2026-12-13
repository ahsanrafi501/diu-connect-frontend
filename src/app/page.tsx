import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/features/sign-in-form';
import { Brand } from '@/components/shell/brand';
import { getDemoAccounts } from '@/lib/demo-accounts';
import { getSession } from '@/lib/server-api';

export default async function Home() {
  const [session, demoAccounts] = await Promise.all([getSession(), getDemoAccounts()]);
  if (session) redirect('/dashboard');

  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand />
          <nav aria-label="Public navigation">
            <Link className="site-link" href="/register">
              Join now
            </Link>
          </nav>
        </div>
      </header>
      <main className="public-home page-width" id="main-content" tabIndex={-1}>
        <div className="welcome">
          <div className="welcome-copy">
            <h1 id="welcome-title">Your DIU network</h1>
            <p>
              A place for Daffodil International University students, alumni and faculty to meet
              collaborators and share career opportunities.
            </p>
            <Image
              alt="Daffodil International University campus"
              className="campus-photo"
              height={390}
              preload
              sizes="(max-width: 760px) calc(100vw - 2rem), 55vw"
              src="/branding/diu-campus.jpeg"
              width={690}
            />
            <nav aria-label="Explore the network" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link className="site-link" href="/install">
                Install the app
              </Link>
              <Link className="site-link" href="/connect-chatgpt">
                Connect with ChatGPT
              </Link>
              <Link className="site-link" href="/members" prefetch={false}>
                Find people
              </Link>
              <Link className="site-link" href="/projects" prefetch={false}>
                Find projects
              </Link>
              <Link className="site-link" href="/opportunities" prefetch={false}>
                Find opportunities
              </Link>
            </nav>
          </div>
          <section aria-labelledby="sign-in-title" className="auth-card welcome-sign-in">
            <h2 className="auth-title" id="sign-in-title">
              Sign in
            </h2>
            <p className="auth-description">Use your Daffodil International University account.</p>
            <SignInForm demoAccounts={demoAccounts} />
          </section>
        </div>
      </main>
    </>
  );
}
