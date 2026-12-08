import Link from 'next/link';

export function DirectoryAccess({
  message = 'Complete your profile and get an academic affiliation approved to browse the member directory.',
}: {
  message?: string;
}) {
  return (
    <div className="space-y-3">
      <p className="text-muted-foreground">{message}</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <Link className="site-link" href="/profile">
          My profile
        </Link>
        <Link className="site-link" href="/profile/affiliations">
          Academic affiliations
        </Link>
      </div>
    </div>
  );
}
