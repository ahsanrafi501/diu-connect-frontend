import Image from 'next/image';
import Link from 'next/link';
import { Brand } from '@/components/shell/brand';

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="page-width header-content">
          <Brand />
          <Link className="site-link" href="/login">
            Sign in
          </Link>
        </div>
      </header>
      <main className="public-home page-width" id="main-content" tabIndex={-1}>
        <section aria-labelledby="welcome-title" className="welcome">
          <div className="welcome-copy">
            <h1 id="welcome-title">Your DIU network</h1>
            <p>
              A place for Daffodil International University students, alumni and faculty to meet
              collaborators and share career opportunities.
            </p>
          </div>
          <Image
            alt="Daffodil International University campus"
            className="campus-photo"
            height={390}
            preload
            sizes="(max-width: 760px) calc(100vw - 2rem), 55vw"
            src="/branding/diu-campus.jpeg"
            width={690}
          />
        </section>
      </main>
    </>
  );
}
