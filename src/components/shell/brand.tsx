import Image from 'next/image';
import Link from 'next/link';
export function Brand({ light = false, href = '/' }: { light?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      className={light ? 'brand brand-light official-brand' : 'brand official-brand'}
    >
      <Image
        src="/branding/daffodil-university.svg"
        alt="Daffodil International University"
        width={151}
        height={40}
        className="university-wordmark"
        unoptimized
      />
      <span className="connect-wordmark">Connect</span>
    </Link>
  );
}
