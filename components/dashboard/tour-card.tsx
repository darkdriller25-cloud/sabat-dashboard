'use client';

import { ArrowRight, Building2, CalendarRange, MapPin, Users } from 'lucide-react';
import { ReactNode } from 'react';

const formatDateShort = (s?: string | null) => {
  if (!s) return 'TBD';
  try {
    const d = new Date(String(s));
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(s).split('T')[0] ?? String(s);
  }
};

const getStatusStyles = (status?: string) => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'active') return { backgroundColor: 'color-mix(in srgb, var(--primary) 18%, transparent)', color: 'var(--primary)' };
  if (normalized === 'approved') return { backgroundColor: 'color-mix(in srgb, var(--secondary) 18%, transparent)', color: 'var(--secondary)' };
  if (normalized === 'pending_approval') return { backgroundColor: 'color-mix(in srgb, #f59e0b 18%, transparent)', color: '#f59e0b' };
  if (normalized === 'completed') return { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' };
  if (normalized === 'cancelled') return { backgroundColor: 'color-mix(in srgb, #ef4444 18%, transparent)', color: '#ef4444' };
  if (normalized === 'draft') return { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' };
  return { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' };
};

const formatStatusLabel = (status?: string) => {
  return String(status || 'draft').replace(/_/g, ' ').toUpperCase();
};

export interface TourCardTour {
  id: number;
  slug?: string;
  name: string;
  description?: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  budget?: number;
  agency?: { id?: number; name?: string };
  employees?: Array<{ id: number }>;
}

interface TourCardProps {
  tour: TourCardTour;
  onOpen?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
  footerActions?: ReactNode;
  className?: string;
}

export default function TourCard({ tour, onOpen, onDelete, deleting, footerActions, className = '' }: TourCardProps) {
  const now = Date.now();
  const hasDates = tour.start_date && tour.end_date;
  const durationContent = (() => {
    if (!hasDates) return <p className="mt-2 font-medium text-slate-900">TBD</p>;

    const start = new Date(tour.start_date!).getTime();
    const end = new Date(tour.end_date!).getTime();
    const totalMs = Math.max(1, end - start);
    const elapsedMs = Math.max(0, Math.min(totalMs, now - start));
    const progress = Math.round((elapsedMs / totalMs) * 100);
    const days = Math.max(0, Math.ceil(totalMs / (1000 * 60 * 60 * 24)));
    const remainingMs = Math.max(0, end - now);
    const totalSeconds = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const countdown = `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;

    return (
      <div>
        <div className="flex items-center justify-between">
          <div>
            <p className="mt-1 font-medium" style={{ color: 'var(--foreground)' }}>{days} day{days === 1 ? '' : 's'}</p>
            <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{formatDateShort(tour.start_date)} → {formatDateShort(tour.end_date)}</p>
          </div>
          <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{progress}%</div>
        </div>
        <div className="mt-2">
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--muted)' }}>
            <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: 'var(--primary)' }} />
          </div>
          <div className="mt-2 text-xs" style={{ color: 'var(--muted-foreground)' }}>Time remaining: <span className="font-medium" style={{ color: 'var(--foreground)' }}>{countdown}</span></div>
        </div>
      </div>
    );
  })();

  return (
    <article className={`rounded-3xl border p-6 shadow-sm transition hover:-translate-y-0.5 ${className}`} style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 80%, transparent)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          {tour.agency?.name ? (
            <p className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--primary)' }}>{tour.agency.name}</p>
          ) : (
            <p className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--muted-foreground)' }}>Unassigned agency</p>
          )}
          <h3 className="mt-2 text-xl font-semibold" style={{ color: 'var(--foreground)' }}>{tour.name}</h3>
          {tour.description ? <p className="mt-2 text-sm" style={{ color: 'var(--muted-foreground)' }}>{tour.description}</p> : null}
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-medium" style={getStatusStyles(tour.status)}>
          {formatStatusLabel(tour.status)}
        </span>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--muted) 76%, transparent)' }}>
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted-foreground)' }}>
            <MapPin className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            <span>Location</span>
          </div>
          <p className="mt-2 font-medium" style={{ color: 'var(--foreground)' }}>{tour.location || 'TBD'}</p>
        </div>
        <div className="rounded-2xl border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--muted) 76%, transparent)' }}>
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted-foreground)' }}>
            <Users className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            <span>Assigned staff</span>
          </div>
          <p className="mt-2 font-medium" style={{ color: 'var(--foreground)' }}>{tour.employees?.length || 0}</p>
        </div>
        <div className="rounded-2xl border p-3 sm:col-span-2" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--muted) 76%, transparent)' }}>
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted-foreground)' }}>
            <CalendarRange className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            <span>Duration</span>
          </div>
          <div className="mt-2">{durationContent}</div>
        </div>
      </div>

      {footerActions ? <div className="mt-6">{footerActions}</div> : null}

      <div className="mt-6 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted-foreground)' }}>
          <Building2 className="h-4 w-4" />
          <span>{tour.agency?.name || 'Unassigned agency'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpen ? (
            <button
              onClick={onOpen}
              className="inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition"
              type="button"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)', color: 'var(--foreground)' }}
            >
              Open
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              onClick={onDelete}
              type="button"
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-70"
              style={{ borderColor: 'color-mix(in srgb, #ef4444 30%, transparent)', backgroundColor: 'color-mix(in srgb, #ef4444 12%, transparent)', color: '#ef4444' }}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
