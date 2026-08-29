'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminFinancesPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen p-8">
      <div className="mb-6">
        <button
          onClick={() => router.push('/dashboard/admin')}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to admin
        </button>
      </div>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Finances</h1>
        <div className="rounded-3xl border border-foreground/10 bg-background/60 p-6">Coming soon: budgets, approvals, and expenses.</div>
      </div>
    </div>
  );
}
