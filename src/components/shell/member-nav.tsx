'use client';

import {
  BriefcaseBusiness,
  FolderKanban,
  Home,
  MessageCircle,
  ShieldCheck,
  Settings,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';
import Link, { useLinkStatus } from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';

const links = [
  { segment: 'dashboard', label: 'Home', Icon: Home },
  { segment: 'members', label: 'People', Icon: UsersRound },
  { segment: 'projects', label: 'Projects', Icon: FolderKanban },
  { segment: 'opportunities', label: 'Opportunities', Icon: BriefcaseBusiness },
  { segment: 'connections', label: 'Connections', Icon: UserRoundPlus },
  { segment: 'messages', label: 'Messages', Icon: MessageCircle },
  { segment: 'profile', label: 'My profile', Icon: UserRound },
  { segment: 'settings', label: 'Settings', Icon: Settings },
] as const;

function NavigationStatus() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-hidden="true"
      className="absolute inset-x-2 bottom-0 h-0.5 rounded bg-primary motion-safe:animate-pulse"
    />
  ) : null;
}

export function MemberNav({ moderator }: { moderator: boolean }) {
  const current = useSelectedLayoutSegment();
  const visibleLinks = moderator
    ? [...links, { segment: 'moderation', label: 'Moderation', Icon: ShieldCheck }]
    : links;

  return (
    <nav aria-label="Member navigation" className="member-nav">
      {visibleLinks.map(({ segment, label, Icon }) => (
        <Link
          aria-current={
            current === segment ||
            (current === 'conversations' && segment === 'messages') ||
            (current === 'applications' && segment === 'projects')
              ? 'page'
              : undefined
          }
          className="relative"
          href={`/${segment}`}
          key={segment}
          prefetch={false}
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
          <NavigationStatus />
        </Link>
      ))}
    </nav>
  );
}
