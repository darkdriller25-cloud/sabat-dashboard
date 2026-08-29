'use client';

import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function AgencyEventsPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.14),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(167,139,250,0.16),_transparent_25%)] p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link href="/dashboard/agency" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
          <ChevronLeft className="h-4 w-4" />
          Back to agency overview
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-semibold text-slate-900">Agency Events</h1>
          <p className="mt-3 text-slate-600">View event activity and calendar items for your agency.</p>
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-slate-700">
            This is the agency events workspace. Add event history and calendar view here.
          </div>
        </div>
      </div>
    </div>
  );
}
