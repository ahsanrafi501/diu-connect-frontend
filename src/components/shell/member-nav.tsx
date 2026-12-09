'use client';

import {
  BriefcaseBusiness,
  FolderKanban,
  Home,
  ShieldCheck,
  Settings,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';

const links = [
  { segment: 'dashboard', label: 'Home', Icon: Home },
  { segment: 'members', label: 'People', Icon: UsersRound },
  { segment: 'projects', label: 'Projects', Icon: FolderKanban },
  { segment: 'opportunities', label: 'Opportunities', Icon: BriefcaseBusiness },
  { segment: 'connections', label: 'Connections', Icon: UserRoundPlus },
  { segment: 'profile', label: 'My profile', Icon: UserRound },
  { segment: 'settings', label: 'Settings', Icon: Settings },
] as const;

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
            (current === 'conversations' && segment === 'connections') ||
            (current === 'applications' && segment === 'projects')
              ? 'page'
              : undefined
          }
          href={`/${segment}`}
          key={segment}
          prefetch={false}
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
