'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { apiMutation } from '@/lib/client-api';
import type { Profile } from '@/lib/types';

async function resizePhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPEG, PNG or WebP photo.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose a photo smaller than 10 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16_000_000)
      throw new Error('Choose a photo under 16 megapixels.');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not process this photo.');
    const side = Math.min(bitmap.width, bitmap.height);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      512,
      512,
    );
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    bitmap.close();
  }
}

export function ProfilePhoto({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function save(file: File | null) {
    if (!profile || pending) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      const image = file ? await resizePhoto(file) : null;
      await apiMutation<Profile>('/profiles/me/photo', 'PUT', {
        image,
        expectedVersion: profile.version,
      });
      setNotice(file ? 'Profile photo updated.' : 'Profile photo removed.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your photo.');
    } finally {
      setPending(false);
      if (input.current) input.current.value = '';
    }
  }
  return (
    <section
      aria-label="Profile photo"
      className="my-6 space-y-3 rounded-xl border border-border p-4"
    >
      <div className="flex flex-wrap items-center gap-5">
        <MemberAvatar
          name={profile?.displayName ?? 'Your profile'}
          src={profile?.avatarUrl}
          size={96}
        />
        <div className="space-y-2">
          <h2 className="font-semibold">Profile photo</h2>
          <p className="text-sm text-muted-foreground">JPEG, PNG or WebP · up to 10 MB</p>
          <input
            ref={input}
            id="profile-photo"
            aria-label="Choose profile photo"
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={pending || !profile}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) void save(file);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending || !profile}
              onClick={() => input.current?.click()}
            >
              <Camera aria-hidden="true" className="size-4" />
              {pending ? 'Updating…' : profile?.avatarUrl ? 'Change photo' : 'Upload photo'}
            </Button>
            {profile?.avatarUrl && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => void save(null)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Remove photo
              </Button>
            )}
          </div>
          {!profile && (
            <p className="text-sm text-muted-foreground">
              Save your name below to create your profile first.
            </p>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      )}
    </section>
  );
}
