import Link from 'next/link';

const maxPage = 10_000;
const pageSize = 20;

export function readListQuery(query: { q?: string | string[]; page?: string | string[] }) {
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
  const requestedPage = typeof query.page === 'string' ? Number(query.page) : 1;
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, maxPage) : 1;
  return { q, page };
}

export function listQuery(q: string, page: number) {
  return new URLSearchParams({ q, page: String(page) }).toString();
}

export function ListSearch({ path, q, label }: { path: string; q: string; label: string }) {
  return (
    <form action={path} className="directory-search" method="get" role="search">
      <div className="min-w-0 flex-1 space-y-2">
        <label className="block text-sm font-medium" htmlFor="list-search">
          {label}
        </label>
        <input
          className="directory-input"
          defaultValue={q}
          id="list-search"
          maxLength={100}
          name="q"
          type="search"
        />
      </div>
      <button className="directory-submit" type="submit">
        Search
      </button>
    </form>
  );
}

export function ListPagination({
  path,
  q,
  page,
  count,
  label,
}: {
  path: string;
  q: string;
  page: number;
  count: number;
  label: string;
}) {
  const next = count === pageSize && page < maxPage;
  if (page === 1 && !next) return null;

  return (
    <nav aria-label={label} className="mt-6 flex flex-wrap items-center gap-4">
      {page > 1 && (
        <Link className="site-link" href={path + '?' + listQuery(q, page - 1)}>
          Previous
        </Link>
      )}
      <span className="text-sm text-muted-foreground">Page {page}</span>
      {next && (
        <Link className="site-link" href={path + '?' + listQuery(q, page + 1)}>
          Next
        </Link>
      )}
    </nav>
  );
}
