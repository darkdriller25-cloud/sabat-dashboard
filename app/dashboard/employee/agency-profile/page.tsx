'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { usePermissions } from '@/hooks/use-permissions';
import { apiClient } from '@/lib/api-client';
import AgencyDetailView from '@/components/dashboard/agency-detail-view';

const extractArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export default function EmployeeAgencyProfilePage() {
  const { isEmployee, userContext, isLoading } = usePermissions();
  const router = useRouter();
  const [agency, setAgency] = useState<any | null>(null);
  const [tours, setTours] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!isEmployee()) {
      router.push('/dashboard');
    }
  }, [isLoading, isEmployee, router]);

  useEffect(() => {
    if (!userContext?.agency_id) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [agencyRes, toursRes, employeesRes] = await Promise.all([
          apiClient.get(`/admin/agencies/${userContext.agency_id}`),
          apiClient.get(`/tours?agency_id=${userContext.agency_id}&per_page=100`).catch(() => ({ data: [] })),
          apiClient.get(`/employees?agency_id=${userContext.agency_id}&per_page=100`).catch(() => ({ data: [] })),
        ]);

        const agencyData = agencyRes.data?.data ?? agencyRes.data ?? null;
        const toursPayload = extractArray(toursRes.data);
        const employeesPayload = extractArray(employeesRes.data);

        setAgency(agencyData);
        setTours(toursPayload);
        setEmployees(employeesPayload);
      } catch (err: any) {
        console.error('Failed to load agency profile for employee:', err);
        setError('Unable to load agency profile.');
        setAgency(null);
        setTours([]);
        setEmployees([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, [userContext?.agency_id]);

  if (isLoading || !userContext) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">Loading…</div>
      </div>
    );
  }

  if (!isEmployee()) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-red-200 bg-red-50 p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-600" />
          <p className="text-lg font-semibold text-red-700">Unauthorized</p>
          <p className="mt-2 text-sm text-red-600">You must be an employee to view this page.</p>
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
      backHref="/dashboard/employee"
      showAgencyId={false}
    />
  );
}
