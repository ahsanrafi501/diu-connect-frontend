import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { PostComposer } from '@/components/features/post-composer';
import { apiGet, requireSession, ApiError } from '@/lib/server-api';
import type { SocialPost, Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit post' };
export default async function EditPost({ params }: PageProps<'/posts/[id]/edit'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();
  let post: SocialPost;
  try {
    post = await apiGet<SocialPost>('/posts/' + id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  if (post.authorId !== account.id) notFound();
  const profile = await apiGet<Profile | null>('/profiles/me');
  if (!profile) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link className="site-link" href={'/posts/' + id}>
        Back to post
      </Link>
      <h1>Edit post</h1>
      <PostComposer profile={profile} post={post} />
    </div>
  );
}
