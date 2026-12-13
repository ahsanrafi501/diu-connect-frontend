import Link from 'next/link';
import Image from 'next/image';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { PostActions } from '@/components/features/post-actions';
import type { SocialPost } from '@/lib/types';

const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Dhaka',
});
export function PostCard({
  post,
  viewerId,
  full = false,
}: {
  post: SocialPost;
  viewerId: string;
  full?: boolean;
}) {
  const name = post.author.profile?.displayName ?? 'DIU member';
  return (
    <article
      className="member-panel community-panel min-w-0 space-y-4"
      aria-label={'Post by ' + name}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={'/members/' + post.authorId} prefetch={false}>
            <MemberAvatar name={name} src={post.author.profile?.avatarUrl} size={48} />
          </Link>
          <div className="min-w-0">
            <Link
              className="wrap-anywhere font-semibold hover:underline"
              href={'/members/' + post.authorId}
            >
              {name}
            </Link>
            <p className="text-xs text-muted-foreground">
              <Link href={'/posts/' + post.id}>
                <time dateTime={post.createdAt}>{date.format(new Date(post.createdAt))}</time>
              </Link>{' '}
              ·{' '}
              {post.visibility === 'MEMBERS'
                ? 'DIU members'
                : post.visibility === 'CONNECTIONS'
                  ? 'Connections'
                  : 'Only me'}
              {post.editedAt ? ' · Edited' : ''}
            </p>
          </div>
        </div>
        {post.authorId === viewerId && (
          <Link className="site-link shrink-0 text-sm" href={'/posts/' + post.id + '/edit'}>
            Edit
          </Link>
        )}
      </header>
      <p
        className={
          'wrap-anywhere whitespace-pre-wrap text-sm leading-7' + (full ? '' : ' line-clamp-6')
        }
      >
        {post.body}
      </p>
      {!full && (
        <Link className="site-link inline-block text-sm" href={'/posts/' + post.id}>
          Read post
        </Link>
      )}
      {post.imageUrl?.startsWith('https://res.cloudinary.com/') && (
        <Link
          className="block overflow-hidden rounded-lg border border-border"
          href={'/posts/' + post.id}
        >
          <Image
            unoptimized
            src={post.imageUrl}
            alt={'Image shared by ' + name}
            width={1200}
            height={800}
            className="max-h-[640px] w-full object-contain"
            style={{ height: 'auto' }}
          />
        </Link>
      )}
      <PostActions post={post} />
    </article>
  );
}
