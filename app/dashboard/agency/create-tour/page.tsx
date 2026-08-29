'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';
import { ArrowLeft, Plus } from 'lucide-react';

const initialForm = {
  name: '',
  description: '',
  location: '',
  destination_country: '',
  start_date: '',
  end_date: '',
  budget: '',
  currency: 'USD',
};

export default function AgencyCreateTourPage() {
  const router = useRouter();
  const { isAgencyAdmin, userContext, isLoading } = usePermissions();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (userContext?.agency_id) {
      setError(null);
    }
  }, [userContext?.agency_id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!form.name.trim() || !form.location.trim() || !form.destination_country.trim() || !form.start_date || !form.end_date || !form.budget.trim()) {
      setError('Please fill in all required tour details.');
      return;
    }

    if (new Date(form.start_date) > new Date(form.end_date)) {
      setError('End date must be after the start date.');
      return;
    }

    if (!userContext?.agency_id) {
      setError('Your agency data is not available.');
      return;
    }

    try {
      setSaving(true);
      await apiClient.post('/tours', {
        name: form.name,
        description: form.description,
        location: form.location,
        destination_country: form.destination_country,
        start_date: form.start_date,
        end_date: form.end_date,
        budget: Number(form.budget),
        currency: form.currency,
        agency_id: userContext.agency_id,
        status: 'pending_approval',
      });
      setSuccessMessage('Tour request created successfully. It will appear as pending in the admin dashboard.');
      setForm(initialForm);
      setTimeout(() => router.push('/dashboard/agency/tours'), 1200);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Unable to create tour. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">Loading…</div>
      </div>
    );
  }

  if (!isAgencyAdmin()) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-red-200 bg-red-50 p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-red-700">Unauthorized</p>
          <p className="mt-2 text-sm text-red-600">You must be an agency administrator to create tours in this section.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.14),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(167,139,250,0.16),_transparent_25%)] p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <button
          type="button"
          onClick={() => router.push('/dashboard/agency/tours')}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to agency tours
        </button>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-600">Create tour</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">New tour request</h1>
              <p className="mt-2 text-sm text-slate-600">Submit a tour for approval and manage its details later from your agency tours workspace.</p>
            </div>
            <div className="rounded-3xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700">
              Agency ID: {userContext?.agency_id}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Tour name</span>
                <input
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="e.g. Summer Nairobi Experience"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Location</span>
                <input
                  value={form.location}
                  onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="e.g. Paris, France"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Destination country</span>
                <input
                  value={form.destination_country}
                  onChange={(event) => setForm((prev) => ({ ...prev, destination_country: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="e.g. France"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Budget</span>
                <input
                  value={form.budget}
                  onChange={(event) => setForm((prev) => ({ ...prev, budget: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="e.g. 1700"
                  type="number"
                  min="0"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Currency</span>
                <select
                  value={form.currency}
                  onChange={(event) => setForm((prev) => ({ ...prev, currency: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="AED">AED</option>
                  <option value="SAR">SAR</option>
                  <option value="IRR">IRR (Iranian Rial)</option>
                  <option value="TOM">TOM (Toman)</option>
                </select>
              </label>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Start date</span>
                <input
                  value={form.start_date}
                  onChange={(event) => setForm((prev) => ({ ...prev, start_date: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="YYYY-MM-DD"
                  type="date"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">End date</span>
                <input
                  value={form.end_date}
                  onChange={(event) => setForm((prev) => ({ ...prev, end_date: event.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                  placeholder="YYYY-MM-DD"
                  type="date"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-slate-700">Description</span>
              <textarea
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                className="mt-2 min-h-[160px] w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-400"
                placeholder="Add a short briefing of the tour details."
              />
            </label>

            {(error || successMessage) && (
              <div className={`rounded-3xl p-4 text-sm ${error ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                {error ?? successMessage}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-cyan-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {saving ? 'Submitting…' : 'Submit tour request'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/dashboard/agency/tours')}
                className="inline-flex items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
