'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Search, Users } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { usePermissions } from '@/hooks/use-permissions';

const extractArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export default function EmployeeTeamPage() {
  const { isEmployee, userContext, isLoading } = usePermissions();
  const router = useRouter();
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isLoading) return;
    if (!isEmployee()) {
      router.push('/dashboard');
    }
  }, [isLoading, isEmployee, router]);

  useEffect(() => {
    if (!userContext?.agency_id) return;

    const fetchTeam = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get(`/employees?agency_id=${userContext.agency_id}&per_page=100`);
        const payload = extractArray(response.data);
        setEmployees(payload);
      } catch (err: any) {
        console.error('Failed to load agency team:', err);
        setError('Unable to load your team at this time.');
        setEmployees([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchTeam();
  }, [userContext?.agency_id]);

  const filteredEmployees = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return employees.filter((employee) => {
      const name = (employee.name || employee.user?.name || '').toLowerCase();
      const email = (employee.email || employee.user?.email || '').toLowerCase();
      const position = (employee.position || employee.user?.position || '').toLowerCase();
      return (
        !query ||
        name.includes(query) ||
        email.includes(query) ||
        position.includes(query)
      );
    });
  }, [employees, searchTerm]);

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
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-600">Agency team</p>
            <h1 className="mt-2 text-4xl font-semibold text-slate-900">Your crew</h1>
            <p className="mt-2 text-sm text-slate-600">Browse the employees attached to your agency in a clean grid view.</p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/dashboard/employee')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </button>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Users className="h-5 w-5 text-cyan-500" />
              <p className="text-sm font-semibold">Members of {userContext.agency_id ? `agency ${userContext.agency_id}` : 'your agency'}</p>
            </div>
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by name, email, or role"
                className="w-full rounded-full border border-slate-200 bg-slate-100 px-10 py-3 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-sm">
            Loading your team...
          </div>
        ) : error ? (
          <div className="rounded-[2rem] border border-red-200 bg-red-50 p-10 text-center shadow-sm text-red-700">
            {error}
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-sm text-slate-500">
            No employees found for your agency.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredEmployees.map((employee) => (
              <div key={employee.id} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-slate-400">{employee.position || 'Team member'}</p>
                    <h2 className="mt-3 text-xl font-semibold text-slate-900">{employee.name || employee.user?.name || 'Employee'}</h2>
                    <p className="mt-2 text-sm text-slate-500">{employee.email || employee.user?.email || 'No email available'}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
                    {employee.status || employee.user?.status || 'Unknown'}
                  </span>
                </div>
                <div className="mt-6 space-y-3 text-sm text-slate-600">
                  <div className="rounded-3xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tours assigned</p>
                    <p className="mt-2 font-semibold text-slate-900">{employee.tour_assignments_count ?? 0}</p>
                  </div>
                  <div className="rounded-3xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Open tasks</p>
                    <p className="mt-2 font-semibold text-slate-900">{employee.active_tasks_assigned_count ?? 0}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
