import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="auth-main page-width" id="main-content" tabIndex={-1}>
      <div className="auth-card">
        <h1>Page not found</h1>
        <Link className="site-link" href="/">
          Return to DIU Connect
        </Link>
      </div>
    </main>
  );
}
