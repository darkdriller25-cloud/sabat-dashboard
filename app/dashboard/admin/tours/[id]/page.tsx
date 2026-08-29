'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import { ArrowLeft, Users, MapPin, Calendar, DollarSign, Briefcase, Loader } from 'lucide-react';

interface Tour {
  id: number;
  name: string;
  description?: string;
  location?: string;
  destination_country?: string;
  start_date?: string;
  end_date?: string;
  budget?: number;
  total_spent?: number;
  status?: string;
  agency?: { id: number; name: string };
  creator?: { id: number; name: string };
  employees?: Array<{ id: number; user?: { id: number; name: string; email: string } }>;
}

export default function AdminTourDetailPage() {
  const router = useRouter();
  const params = useParams();
  const tourId = params.id as string;
  const { canAccess, isLoading: permissionsLoading } = usePermissions();

  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (permissionsLoading) return;
    if (!canAccess(['sabat_admin', 'agency_admin'])) {
      router.push('/dashboard');
      return;
    }
    void fetchTour();
  }, [permissionsLoading, tourId]);

  const fetchTour = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/tours/${tourId}`);
      const tourData = response.data?.data ?? response.data;
      setTour(tourData);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load tour details.');
      setTour(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTour = async () => {
    if (!tour) return;
    if (!window.confirm('Delete this tour? This cannot be undone.')) return;

    try {
      setDeleting(true);
      await apiClient.delete(`/tours/${tour.id}`);
      router.push('/dashboard/admin/tours');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Unable to delete tour. Please try again later.');
    } finally {
      setDeleting(false);
    }
  };

  if (permissionsLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-10 w-10 animate-spin text-cyan-500 mx-auto" />
          <p className="mt-4 text-slate-600">Loading tour details…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-3xl mx-auto rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
          <p>{error}</p>
          <button onClick={() => router.push('/dashboard/admin/tours')} className="mt-6 px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700">
            Back to tours
          </button>
        </div>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-3xl mx-auto rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-700">
          <p>Tour not found.</p>
          <button onClick={() => router.push('/dashboard/admin/tours')} className="mt-6 px-4 py-2 rounded-lg bg-cyan-500 text-white">
            Back to tours
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600">Tour details</p>
            <h1 className="mt-2 text-4xl font-semibold text-slate-900">{tour.name}</h1>
            <p className="mt-2 text-sm text-slate-600">Status: {tour.status || 'Unknown'}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => router.push('/dashboard/admin/tours')} className="inline-flex items-center gap-2 rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
              <ArrowLeft className="h-4 w-4" /> Back to tours
            </button>
            <button
              onClick={handleDeleteTour}
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-3xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {deleting ? 'Deleting…' : 'Delete tour'}
            </button>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="mt-8 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">Description</h2>
              <p className="mt-3 text-slate-600">{tour.description || 'No description provided.'}</p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">Location</h2>
              <div className="mt-3 space-y-2 text-slate-600">
                <p>{tour.location || 'N/A'}</p>
                <p>{tour.destination_country || 'N/A'}</p>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3 text-slate-700">
                <Users className="h-5 w-5 text-cyan-500" />
                <h3 className="text-base font-semibold">Assigned employees</h3>
              </div>
              {tour.employees && tour.employees.length > 0 ? (
                <ul className="mt-4 space-y-3 text-sm text-slate-700">
                  {tour.employees.map((assignment) => (
                    <li key={assignment.id} className="rounded-3xl bg-slate-50 p-3">
                      <p className="font-semibold">{assignment.user?.name || 'Unknown'}</p>
                      <p className="text-slate-500">{assignment.user?.email || 'No email'}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">No employees assigned yet.</p>
              )}
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3 text-slate-700">
                <MapPin className="h-5 w-5 text-cyan-500" />
                <h3 className="text-base font-semibold">Route details</h3>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p><span className="font-semibold text-slate-900">Destination:</span> {tour.destination_country || 'Unknown'}</p>
                <p><span className="font-semibold text-slate-900">Base location:</span> {tour.location || 'Unknown'}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
