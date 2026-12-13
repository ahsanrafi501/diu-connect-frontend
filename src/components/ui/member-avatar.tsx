import Image from 'next/image';

export function MemberAvatar({
  name,
  src,
  size = 44,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
  const safeSrc = src?.startsWith('https://res.cloudinary.com/') ? src : null;
  return safeSrc ? (
    <Image
      unoptimized
      src={safeSrc}
      alt={name + ' profile photo'}
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-border object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full border border-border bg-muted font-semibold text-primary"
      style={{ width: size, height: size, fontSize: Math.max(12, size / 3) }}
    >
      {initials}
    </span>
  );
}
