'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarRange,
  Compass,
  Loader,
  MapPin,
  Plus,
  Search,
  Users,
} from 'lucide-react';

const formatDateShort = (s?: string | null) => {
  if (!s) return 'TBD';
  try {
    const d = new Date(String(s));
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(s).split('T')[0] ?? String(s);
  }
};

interface Tour {
  id: number;
  slug?: string;
  name: string;
  description?: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  budget?: number;
  agency_id?: number;
  agency?: { id?: number; name?: string };
  employees?: Array<{ id: number }>;
}

interface Agency {
  id: number;
  name: string;
}

interface AdminToursIndexProps {
  agencyId?: number | null;
  isAgencyPage?: boolean;
  backHref?: string;
  createTourHref?: string;
  pageTitle?: string;
  pageSubtitle?: string;
}

const statusOptions = ['all', 'draft', 'pending_approval', 'approved', 'active', 'completed', 'cancelled'];

export function AdminToursIndex({
  agencyId = null,
  isAgencyPage = false,
  backHref,
  createTourHref,
  pageTitle = 'Tour management',
  pageSubtitle = 'Search every tour, filter by agency or progress, and open a full tour detail view in one place.',
}: AdminToursIndexProps) {
  const router = useRouter();
  const [tours, setTours] = useState<Tour[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingTourId, setDeletingTourId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [agencyFilter, setAgencyFilter] = useState('all');

  useEffect(() => {
    void fetchData();
  }, [agencyId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [toursResponse, agenciesResponse] = await Promise.all([
        apiClient.get(agencyId ? `/tours?agency_id=${agencyId}` : '/tours'),
        agencyId ? Promise.resolve({ data: [] }) : apiClient.get('/admin/agencies').catch(() => ({ data: [] })),
      ]);

      const toursPayload = toursResponse.data?.data ?? toursResponse.data ?? [];
      const agenciesPayload = agenciesResponse.data?.data ?? agenciesResponse.data ?? [];

      setTours(Array.isArray(toursPayload) ? toursPayload : toursPayload.items ?? []);
      setAgencies(Array.isArray(agenciesPayload) ? agenciesPayload : agenciesPayload.items ?? []);
    } catch (err: any) {
      console.error('Failed to load tours', err);
      setError(err.response?.data?.message || 'Failed to load tours');
      setTours([]);
      setAgencies([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTour = async (tourId: number) => {
    if (!window.confirm('Delete this tour? This cannot be undone.')) return;

    try {
      setDeletingTourId(tourId);
      await apiClient.delete(`/tours/${tourId}`);
      setTours((prevTours) => prevTours.filter((tour) => tour.id !== tourId));
    } catch (err: any) {
      console.error('Failed to delete tour', err);
      setError(err.response?.data?.message || 'Unable to delete tour. Please try again.');
    } finally {
      setDeletingTourId(null);
    }
  };

  const filteredTours = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return tours.filter((tour) => {
      const matchesSearch = !normalizedSearch || [tour.name, tour.location, tour.description, tour.agency?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));

      const matchesStatus = statusFilter === 'all' || (tour.status || 'draft') === statusFilter;
      const matchesAgency = agencyFilter === 'all' || String(tour.agency_id ?? 'unassigned') === agencyFilter;

      return matchesSearch && matchesStatus && matchesAgency;
    });
  }, [agencyFilter, search, statusFilter, tours]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  return (
    <div className="min-h-screen p-6 md:p-8" style={{ background: 'radial-gradient(circle at top left, color-mix(in srgb, var(--primary) 18%, transparent), transparent 30%), radial-gradient(circle at top right, color-mix(in srgb, var(--secondary) 18%, transparent), transparent 25%)', backgroundColor: 'var(--background)' }}>
      <div className="mx-auto max-w-7xl space-y-6">
        {backHref ? (
          <div className="flex items-center justify-between gap-4 rounded-3xl border p-4 shadow-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 90%, transparent)' }}>
            <button
              onClick={() => router.push(backHref)}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)', color: 'var(--foreground)' }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          </div>
        ) : null}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: 'var(--primary)' }}>Tours</p>
            <h1 className="mt-2 text-3xl font-semibold" style={{ color: 'var(--foreground)' }}>{pageTitle}</h1>
            <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--muted-foreground)' }}>{pageSubtitle}</p>
          </div>

          <a
            href={createTourHref ?? '/dashboard/admin/create-tour'}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition"
            style={{ borderColor: 'color-mix(in srgb, var(--primary) 40%, transparent)', backgroundColor: 'color-mix(in srgb, var(--primary) 15%, transparent)', color: 'var(--primary)' }}
          >
            <Plus className="h-4 w-4" />
            {isAgencyPage ? 'New tour request' : 'Create tour'}
          </a>
        </div>

        <div className="rounded-3xl border p-4 shadow-sm backdrop-blur-xl sm:p-5" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 80%, transparent)' }}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--muted-foreground)' }} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tours, locations, or agencies"
                className="w-full rounded-2xl border py-3 pl-10 pr-4 text-sm outline-none ring-0"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
                <span className="mb-2 block font-medium" style={{ color: 'var(--foreground)' }}>Status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-2xl border px-3 py-2.5 text-sm outline-none"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status === 'all' ? 'All statuses' : status.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </label>

              {!agencyId && (
                <label className="text-sm text-slate-600">
                  <span className="mb-2 block font-medium">Agency</span>
                  <select
                    value={agencyFilter}
                    onChange={(event) => setAgencyFilter(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  >
                    <option value="all">All agencies</option>
                    {agencies.map((agency) => (
                      <option key={agency.id} value={agency.id}>
                        {agency.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border p-4 shadow-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 80%, transparent)' }}>
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Total tours</p>
            <p className="mt-2 text-2xl font-semibold" style={{ color: 'var(--foreground)' }}>{tours.length}</p>
          </div>
          <div className="rounded-3xl border p-4 shadow-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 80%, transparent)' }}>
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Filtered results</p>
            <p className="mt-2 text-2xl font-semibold" style={{ color: 'var(--foreground)' }}>{filteredTours.length}</p>
          </div>
          <div className="rounded-3xl border p-4 shadow-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--card) 80%, transparent)' }}>
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>Live status</p>
            <p className="mt-2 text-2xl font-semibold" style={{ color: 'var(--foreground)' }}>{tours.filter((tour) => (tour.status || 'draft') === 'active').length} active</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-sm text-slate-500">
            <Loader className="mr-2 h-4 w-4 animate-spin" />
            Loading tours...
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error}</div>
        ) : filteredTours.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center text-sm text-slate-500">
            No tours match the current filters.
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            {filteredTours.map((tour) => (
              <article key={tour.id} className="rounded-3xl border border-slate-200/80 bg-white/80 p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-300/50">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-600">{tour.agency?.name || 'Unassigned agency'}</p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-900">{tour.name}</h3>
                    <p className="mt-2 text-sm text-slate-600">{tour.description || 'No summary provided yet.'}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                    (tour.status || 'draft') === 'active'
                      ? 'bg-emerald-100 text-emerald-700'
                      : (tour.status || 'draft') === 'approved' || (tour.status || 'draft') === 'pending_approval'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                  }`}>
                    {(tour.status || 'draft').replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <MapPin className="h-4 w-4 text-cyan-500" />
                      <span>Location</span>
                    </div>
                    <p className="mt-2 font-medium text-slate-900">{tour.location || 'TBD'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Users className="h-4 w-4 text-cyan-500" />
                      <span>Assigned staff</span>
                    </div>
                    <p className="mt-2 font-medium text-slate-900">{tour.employees?.length || 0}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <CalendarRange className="h-4 w-4 text-cyan-500" />
                      <span>Duration</span>
                    </div>
                    <div className="mt-2">
                      {tour.start_date && tour.end_date ? (
                        (() => {
                          const start = new Date(tour.start_date).getTime();
                          const end = new Date(tour.end_date).getTime();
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
                                  <p className="mt-1 font-medium text-slate-900">{days} day{days === 1 ? '' : 's'}</p>
                                  <p className="text-xs text-slate-500">{formatDateShort(tour.start_date)} → {formatDateShort(tour.end_date)}</p>
                                </div>
                                <div className="text-xs text-slate-500">{progress}%</div>
                              </div>
                              <div className="mt-2">
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${progress}%` }} />
                                </div>
                                <div className="mt-2 text-xs text-slate-500">Time remaining: <span className="font-medium text-slate-900">{countdown}</span></div>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <p className="mt-2 font-medium text-slate-900">TBD</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Building2 className="h-4 w-4" />
                    <span>{tour.agency?.name || 'Unassigned agency'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => router.push(`/tours/${tour.slug ?? tour.id}`)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-cyan-400 hover:text-cyan-600"
                    >
                      Open
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => void handleDeleteTour(tour.id)}
                      disabled={deletingTourId === tour.id}
                      className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {deletingTourId === tour.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminToursIndex;
