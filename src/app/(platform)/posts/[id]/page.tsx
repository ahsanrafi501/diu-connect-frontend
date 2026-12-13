import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { PostCard } from '@/components/server/post-card';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { CommentActions, CommentComposer } from '@/components/features/post-comments';
import { DeletePost } from '@/components/features/post-actions';
import { ReportForm } from '@/components/features/report-form';
import { apiGet, requireSession, ApiError } from '@/lib/server-api';
import { readListQuery } from '@/components/server/list-controls';
import type { SocialPost, PostComment } from '@/lib/types';

export const metadata: Metadata = { title: 'Community post' };
export default async function PostDetail({ params, searchParams }: PageProps<'/posts/[id]'>) {
  const [{ account }, { id }, query] = await Promise.all([requireSession(), params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const { page } = readListQuery(query);
  let post: SocialPost;
  try {
    post = await apiGet<SocialPost>('/posts/' + id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const comments = await apiGet<PostComment[]>('/posts/' + id + '/comments?limit=20&page=' + page);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link className="site-link" href="/dashboard">
        Back to feed
      </Link>
      <PostCard post={post} viewerId={account.id} full />
      <section className="member-panel space-y-5" id="comments">
        <h2 className="text-lg font-semibold">Comments</h2>
        <CommentComposer postId={id} />
        <ul className="divide-y divide-border">
          {comments.map((comment) => (
            <li className="space-y-3 py-4" key={comment.id}>
              <div className="flex items-center gap-3">
                <MemberAvatar
                  name={comment.author.profile?.displayName ?? 'DIU member'}
                  src={comment.author.profile?.avatarUrl}
                  size={36}
                />
                <Link
                  className="font-semibold hover:underline"
                  href={'/members/' + comment.authorId}
                >
                  {comment.author.profile?.displayName ?? 'DIU member'}
                </Link>
              </div>
              <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-6">{comment.body}</p>
              {comment.editedAt && <p className="text-xs text-muted-foreground">Edited</p>}
              {comment.authorId === account.id || post.authorId === account.id ? (
                <CommentActions comment={comment} canEdit={comment.authorId === account.id} />
              ) : (
                <ReportForm kind="comment" id={comment.id} />
              )}
            </li>
          ))}
        </ul>
        {comments.length === 0 && (
          <p className="text-sm text-muted-foreground">No comments on this page.</p>
        )}
        <nav aria-label="Comment pages" className="flex gap-4">
          {page > 1 && (
            <Link className="site-link" href={'/posts/' + id + '?page=' + (page - 1) + '#comments'}>
              Previous comments
            </Link>
          )}
          {comments.length === 20 && (
            <Link className="site-link" href={'/posts/' + id + '?page=' + (page + 1) + '#comments'}>
              More comments
            </Link>
          )}
        </nav>
      </section>
      <section className="member-panel">
        {post.authorId === account.id ? (
          <DeletePost post={post} />
        ) : (
          <ReportForm kind="post" id={post.id} />
        )}
      </section>
    </div>
  );
}
