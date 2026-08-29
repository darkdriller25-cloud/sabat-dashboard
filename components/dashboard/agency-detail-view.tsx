import React from 'react';
import { Mail, Phone, Users, Building2 } from 'lucide-react';

interface Agency {
  id: number;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  contact_person?: string;
  created_at?: string;
  subscription_status?: string;
  logo_url?: string;
  description?: string;
  users?: any[];
}

interface Props {
  agency: Agency | null;
  tours?: any[];
  employees?: any[];
  loading?: boolean;
  logoLoadError?: boolean;
  backHref?: string;
  showAgencyId?: boolean;
}

export default function AgencyDetailView({ agency, tours = [], employees = [], loading = false, logoLoadError = false, backHref, showAgencyId = true }: Props) {
  if (loading || !agency) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="text-center mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">Loading…</div>
      </div>
    );
  }

  const employeeCount = employees.length;
  const tourCount = tours.length;
  const activeTourCount = tours.filter((t) => t.status !== 'cancelled').length;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.12),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.12),_transparent_30%)] bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-600">Agency profile</p>
              <h1 className="mt-2 text-4xl font-semibold text-slate-900">{agency.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">Full agency overview with contact, employees, tours, and performance details.</p>
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              {showAgencyId ? (
                <div className="rounded-3xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700">Agency ID: {agency.id}</div>
              ) : null}
              {backHref ? (
                <a href={backHref} className="inline-flex items-center gap-2 rounded-3xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">Back</a>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="grid gap-4 lg:grid-cols-[minmax(290px,1.2fr)_minmax(220px,0.8fr)]">
              <div className="flex flex-col gap-5 rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center gap-4">
                  <div className="relative aspect-square w-44 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-100 shadow-sm">
                    {agency.logo_url && !logoLoadError ? (
                      <img src={agency.logo_url} alt={`${agency.name} logo`} className="h-full w-full object-contain bg-white" />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-cyan-500/10 text-cyan-700 text-3xl font-semibold">
                        {agency.name ? agency.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase() : ''}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Agency</p>
                    <h2 className="mt-2 text-3xl font-semibold text-slate-900 break-words">{agency.name}</h2>
                    <p className="mt-2 text-sm text-slate-600 break-words">{agency.email}</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-3xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Employees</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{employeeCount}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Tours</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{tourCount}</p>
                  </div>
                  <div className="rounded-3xl bg-white p-4 shadow-sm sm:col-span-2">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400 whitespace-nowrap">Active tours</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{activeTourCount}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4">
                <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Location</p>
                  <p className="mt-2 text-base font-medium text-slate-900">{agency.address ? `${agency.address}${agency.city ? `, ${agency.city}` : ''}${agency.country ? `, ${agency.country}` : ''}` : 'No location provided'}</p>
                </div>
                <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Subscription</p>
                  <p className="mt-2 text-base font-medium text-slate-900">{agency.subscription_status || 'Active'}</p>
                  <p className="mt-1 text-sm text-slate-500">Created {agency.created_at ? new Date(agency.created_at).toLocaleDateString() : 'Unknown'}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Location</p>
                <p className="mt-2 text-base font-medium text-slate-900">{agency.address ? `${agency.address}${agency.city ? `, ${agency.city}` : ''}${agency.country ? `, ${agency.country}` : ''}` : 'No location provided'}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-5">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Subscription</p>
                <p className="mt-2 text-base font-medium text-slate-900">{agency.subscription_status || 'Active'}</p>
                <p className="mt-1 text-sm text-slate-500">Created {agency.created_at ? new Date(agency.created_at).toLocaleDateString() : 'Unknown'}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Contact</p>
              <div className="mt-5 space-y-4">
                {agency.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Email</p>
                      <p className="font-medium text-slate-900">{agency.email}</p>
                    </div>
                  </div>
                )}
                {agency.contact_person && (
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Contact Person</p>
                      <p className="font-medium text-slate-900">{agency.contact_person}</p>
                    </div>
                  </div>
                )}
                {agency.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-cyan-500" />
                    <div>
                      <p className="text-sm text-slate-500">Phone</p>
                      <p className="font-medium text-slate-900">{agency.phone}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Agency status</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800">Active tours {activeTourCount}</span>
                <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800">Employees {employeeCount}</span>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Budget overview</p>
              <div className="mt-5 space-y-4">
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Total planned budget</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">$—</p>
                </div>
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Tour count</p>
                  <p className="mt-2 text-xl font-semibold text-slate-900">{tourCount}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
