'use client';

import Link from 'next/link';
import { UserCircle2, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

export default function ProfileQuickAccess() {
  const { user } = useAuth();
  const avatarUrl = (user as any)?.photo_url || null;
  const initials = (user?.name || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  return (
    <Link
      href="/dashboard/profile"
      className="inline-flex items-center gap-3 rounded-2xl border border-foreground/10 bg-background/60 px-3 py-2 text-left shadow-sm transition hover:border-cyan-400/40 hover:bg-background/80"
    >
      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-foreground/10 bg-gradient-to-br from-cyan-500/15 to-indigo-500/15 text-sm font-semibold text-foreground">
        {avatarUrl ? (
          <img src={avatarUrl} alt="Profile avatar" className="h-full w-full object-cover" />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      <div className="hidden sm:block">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">My profile</p>
        <p className="text-sm font-semibold text-foreground">{user?.name || 'Profile'}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
