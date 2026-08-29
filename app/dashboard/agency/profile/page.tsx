'use client';

import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { apiClient } from '@/lib/api-client';
import AgencyDetailView from '@/components/dashboard/agency-detail-view';

export default function AgencyProfilePage() {
  const { isAgencyAdmin, userContext, isLoading } = usePermissions();
  const [agency, setAgency] = useState<any | null>(null);
  const [tours, setTours] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userContext?.agency_id) return;

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [agencyRes, toursRes, empRes] = await Promise.all([
          apiClient.get(`/admin/agencies/${userContext.agency_id}`),
          apiClient.get(`/tours?agency_id=${userContext.agency_id}&per_page=100`).catch(() => ({ data: [] })),
          apiClient.get(`/employees?agency_id=${userContext.agency_id}&per_page=100`).catch(() => ({ data: [] })),
        ]);

        const agencyData = agencyRes.data?.data ?? agencyRes.data ?? null;
        const toursPayload = Array.isArray(toursRes.data) ? toursRes.data : toursRes.data?.data ?? [];
        const employeesPayload = Array.isArray(empRes.data) ? empRes.data : empRes.data?.data ?? [];

        setAgency(agencyData);
        setTours(Array.isArray(toursPayload) ? toursPayload : []);
        setEmployees(Array.isArray(employeesPayload) ? employeesPayload : []);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load agency profile.');
        setAgency(null);
        setTours([]);
        setEmployees([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchAll();
  }, [userContext?.agency_id]);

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
          <p className="mt-2 text-sm text-red-600">You must be an agency administrator to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <AgencyDetailView
      agency={agency}
      tours={tours}
      employees={employees}
      loading={loading}
      backHref="/dashboard/agency"
    />
  );
}
