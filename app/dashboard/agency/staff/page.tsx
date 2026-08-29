'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/use-permissions';
import { EmployeeManagement } from '@/app/dashboard/admin/employees/page';

export default function AgencyStaffPage() {
  const router = useRouter();
  const { isAgencyAdmin, userContext, isLoading } = usePermissions();

  useEffect(() => {
    if (isLoading) return;
    if (!isAgencyAdmin()) {
      router.push('/dashboard');
    }
  }, [isAgencyAdmin, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">Loading…</div>
      </div>
    );
  }

  return (
    <EmployeeManagement
      agencyId={userContext?.agency_id ?? null}
      isAgencyPage
      backHref="/dashboard/agency"
    />
  );
}
