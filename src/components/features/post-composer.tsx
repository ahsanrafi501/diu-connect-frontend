'use client';

import { useMutation } from '@tanstack/react-query';
import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { apiMutation } from '@/lib/client-api';
import { resizeImage } from '@/lib/resize-image';
import type { Profile, SocialPost } from '@/lib/types';

export function PostComposer({ profile, post }: { profile: Profile; post?: SocialPost }) {
  const router = useRouter();
  const uid = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState(post?.body ?? '');
  const [visibility, setVisibility] = useState<SocialPost['visibility']>(
    post?.visibility ?? 'MEMBERS',
  );
  const [image, setImage] = useState<string | null | undefined>();
  const [processing, setProcessing] = useState(false);
  const [imageError, setImageError] = useState('');
  const [publishedId, setPublishedId] = useState('');
  const publish = useMutation({
    mutationFn: () =>
      apiMutation<SocialPost>(post ? '/posts/' + post.id : '/posts', post ? 'PATCH' : 'POST', {
        body: body.trim(),
        visibility,
        ...(image !== undefined ? { image } : {}),
        ...(post ? { expectedVersion: post.version } : {}),
      }),
    onSuccess: (saved) => {
      if (post) router.push('/posts/' + saved.id);
      else {
        setBody('');
        setImage(undefined);
        setPublishedId(saved.id);
        if (fileInput.current) fileInput.current.value = '';
      }
      router.refresh();
    },
  });
  const busy = processing || publish.isPending;
  const preview = image === undefined ? post?.imageUrl : image;
  async function choose(file?: File) {
    if (!file) return;
    setProcessing(true);
    setImageError('');
    try {
      setImage(await resizeImage(file));
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'Unable to prepare the image.');
    } finally {
      setProcessing(false);
    }
  }
  return (
    <section
      aria-label={post ? 'Edit post' : 'Create a post'}
      className="member-panel community-panel space-y-4"
    >
      <div className="flex items-center gap-3">
        <MemberAvatar name={profile.displayName} src={profile.avatarUrl} size={44} />
        <div>
          <p className="font-semibold">{profile.displayName}</p>
          <p className="text-xs text-muted-foreground">
            {post ? 'Edit your post' : 'Share something with your DIU community'}
          </p>
        </div>
      </div>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && body.trim()) publish.mutate();
        }}
      >
        <Label className="sr-only" htmlFor={uid + '-body'}>
          Post text
        </Label>
        <Textarea
          id={uid + '-body'}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setPublishedId('');
          }}
          maxLength={5000}
          minLength={1}
          required
          disabled={busy}
          className="min-h-28 resize-y border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
          placeholder="What are you working on? Share an idea, ask for a teammate or start a conversation."
        />
        {preview && (
          <div className="relative overflow-hidden rounded-lg border border-border">
            <Image
              unoptimized
              src={preview}
              alt="Post image preview"
              width={1200}
              height={800}
              className="max-h-96 w-full object-contain"
            />
            <Button
              aria-label="Remove attached image"
              className="absolute top-2 right-2"
              size="icon"
              variant="secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                setImage(null);
                if (fileInput.current) fileInput.current.value = '';
              }}
            >
              <X className="size-4" />
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              className="sr-only"
              type="file"
              aria-label="Attach a photo to your post"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => void choose(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              <ImagePlus aria-hidden="true" className="size-4 text-primary" />
              {processing ? 'Preparing image…' : preview ? 'Change photo' : 'Add photo'}
            </Button>
            <Label className="sr-only" htmlFor={uid + '-audience'}>
              Post audience
            </Label>
            <select
              id={uid + '-audience'}
              className="h-9 rounded-md border border-border bg-background px-2 text-sm"
              value={visibility}
              disabled={busy}
              onChange={(e) => setVisibility(e.target.value as SocialPost['visibility'])}
            >
              <option value="MEMBERS">DIU members</option>
              <option value="CONNECTIONS">Connections</option>
              <option value="PRIVATE">Only me</option>
            </select>
          </div>
          <Button type="submit" disabled={busy || !body.trim()}>
            {publish.isPending ? 'Saving…' : post ? 'Save changes' : 'Post'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Posts also respect your profile visibility. Photos are stored in Cloudinary.
        </p>
        {(publish.error || imageError) && (
          <p role="alert" className="form-error">
            {imageError || publish.error?.message}
          </p>
        )}
        {publishedId && (
          <p role="status" className="text-sm text-primary">
            Your post is live.{' '}
            <Link className="underline" href={'/posts/' + publishedId}>
              View post
            </Link>
          </p>
        )}
      </form>
    </section>
  );
}
