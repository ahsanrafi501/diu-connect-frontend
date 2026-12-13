import type { Metadata } from 'next';
import { DirectoryAccess } from '@/components/server/directory-access';
import { PostCard } from '@/components/server/post-card';
import { PostComposer } from '@/components/features/post-composer';
import {
  ListPagination,
  ListSearch,
  listQuery,
  readListQuery,
} from '@/components/server/list-controls';
import { apiGet, requireSession, ApiError } from '@/lib/server-api';
import type { Profile, SocialPost } from '@/lib/types';

export const metadata: Metadata = { title: 'Community posts' };
export default async function Posts({ searchParams }: PageProps<'/posts'>) {
  const [{ account }, query] = await Promise.all([requireSession(), searchParams]);
  const { q, page } = readListQuery(query);
  const profile = await apiGet<Profile | null>('/profiles/me');
  let posts: SocialPost[] | null;
  try {
    posts = await apiGet<SocialPost[]>('/posts?' + listQuery(q, page) + '&limit=20');
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'VERIFICATION_REQUIRED') throw error;
    posts = null;
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1>Community posts</h1>
      {posts === null ? (
        <section className="member-panel">
          <DirectoryAccess />
        </section>
      ) : (
        <>
          {profile && page === 1 && !q && <PostComposer profile={profile} />}
          <div className="member-panel">
            <ListSearch path="/posts" q={q} label="Search post text" />
          </div>
          {posts.length === 0 && (
            <p className="member-panel text-muted-foreground">
              {q
                ? 'No posts match your search.'
                : 'Start the first conversation with your DIU community.'}
            </p>
          )}
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewerId={account.id} />
          ))}
          <ListPagination path="/posts" q={q} page={page} count={posts.length} label="Post pages" />
        </>
      )}
    </div>
  );
}
