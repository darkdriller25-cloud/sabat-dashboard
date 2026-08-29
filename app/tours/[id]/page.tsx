'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { applyTheme, getThemeFromStorage, themes } from '@/lib/themes';
import TourHub from '@/components/dashboard/tour-hub';

export default function TourDetailRoute() {
  const params = useParams();
  const tourIdOrSlug = params.id;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.querySelector('[data-dashboard-theme-root="true"]') as HTMLElement | null;
    const selectedTheme = getThemeFromStorage() ?? themes[0];

    if (root) {
      applyTheme(selectedTheme, root);
    }
  }, []);

  if (!tourIdOrSlug) return <div className="p-8">Invalid tour</div>;

  return (
    <div
      className="dashboard-shell min-h-screen px-8 pb-8 pt-16"
      data-dashboard-theme-root="true"
      data-dashboard-direction="ltr"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="rounded-[2rem] border border-border bg-card/90 p-6 shadow-sm">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Tour workspace</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Tour control center</h1>
          <p className="mt-3 text-sm text-muted-foreground">Manage this tour’s status, schedule, progress, team, chat, and notifications from one page.</p>
        </div>
        <TourHub tourId={tourIdOrSlug} />
      </div>
    </div>
  );
}
