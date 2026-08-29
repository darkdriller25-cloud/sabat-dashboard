'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import TaskPanel from '@/components/dashboard/tasks/TaskPanel';
import { apiClient } from '@/lib/api-client';

interface Employee {
  id: number;
  name: string;
  status?: string;
  status_color?: string;
  tourAssignments?: { id: number; tour?: { id: number; name?: string; slug?: string } }[];
}

const predefinedStatuses = [
  { value: 'active', label: 'Active', color: '#34d399' },
  { value: 'inactive', label: 'Inactive', color: '#f87171' },
  { value: 'pending', label: 'Pending', color: '#fbbf24' },
];

export default function EmployeeTasksPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = Number(params.id);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [statusEditing, setStatusEditing] = useState(false);
  const [newEmployeeStatus, setNewEmployeeStatus] = useState('active');
  const [newEmployeeCustomStatus, setNewEmployeeCustomStatus] = useState('');
  const [newEmployeeStatusColor, setNewEmployeeStatusColor] = useState('#34d399');
  const [statusSaving, setStatusSaving] = useState(false);

  const normalizeTourAssignments = (data: any) => {
    const raw = data.tourAssignments ?? data.tour_assignments ?? [];
    return Array.isArray(raw)
      ? raw.map((assignment: any) => {
          const tour = assignment.tour ?? (assignment.tour_id ? { id: assignment.tour_id, name: assignment.tour_name ?? undefined, slug: assignment.tour_slug ?? undefined } : undefined);
          return {
            ...assignment,
            tour,
            tour_id: assignment.tour_id ?? tour?.id ?? assignment.id,
          };
        })
      : [];
  };

  useEffect(() => {
    void fetchEmployee();
  }, [employeeId]);

  useEffect(() => {
    if (selectedTourId) {
      void fetchTasks(selectedTourId);
    } else {
      setTasks([]);
    }
  }, [selectedTourId]);

  const fetchEmployee = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/employees/${employeeId}`);
      const data = res.data?.data ?? res.data;
      const tourAssignments = normalizeTourAssignments(data);
      setEmployee({ ...data, tourAssignments });
      const isPredefined = predefinedStatuses.some((status) => status.value === data.status);
      setNewEmployeeStatus(isPredefined ? data.status ?? 'active' : 'custom');
      setNewEmployeeCustomStatus(isPredefined ? '' : data.status ?? '');
      setNewEmployeeStatusColor(data.status_color || '#34d399');
      const tour = tourAssignments[0]?.tour || tourAssignments[0] || null;
      setSelectedTourId(tour?.id ?? null);
    } catch (err) {
      console.error('Failed to load employee', err);
      router.push('/dashboard/admin/employees');
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async (tourId: number) => {
    try {
      const res = await apiClient.get(`/tours/${tourId}/tasks`);
      const data = res.data?.data ?? res.data;
      // filter tasks assigned to this employee
      setTasks(Array.isArray(data)
        ? data.filter((task: any) => task.assigned_to_id === employeeId
            || (Array.isArray(task.assignedUsers) && task.assignedUsers.some((user: any) => user.id === employeeId))
            || (Array.isArray(task.assigned_users) && task.assigned_users.some((user: any) => user.id === employeeId)))
        : []);
    } catch (err) {
      console.error('Failed to load tasks', err);
      setTasks([]);
    }
  };

  if (loading) return null;
  if (!employee) return null;

  const selectedTour = employee.tourAssignments?.find((a: any) => [a.tour?.id, a.tour_id, a.id].includes(selectedTourId))?.tour ?? null;
  const activeTasks = tasks.filter((task) => task.status !== 'completed');
  const completedTasks = tasks.filter((task) => task.status === 'completed');
  const overdueTasks = tasks.filter((task) => task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed' && task.status !== 'cancelled');

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <button
            type="button"
            onClick={() => router.push(`/dashboard/admin/employees/${employeeId}`)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to employee
          </button>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-600">Employee workspace</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">{employee.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">A focused task space for this employee. Use the tour selector to scope tasks, review progress, and assign new work directly from here.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold" style={{ backgroundColor: employee.status_color || '#f8fafc' }}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: employee.status_color || '#38bdf8' }} />
              {employee.status ? employee.status.charAt(0).toUpperCase() + employee.status.slice(1) : 'Unknown status'}
            </div>
            <button onClick={() => setStatusEditing((current) => !current)} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {statusEditing ? 'Cancel status edit' : 'Change status'}
            </button>
            <label className="text-sm font-medium text-slate-700">Tour scope</label>
            <select value={selectedTourId ?? ''} onChange={(e) => setSelectedTourId(e.target.value ? Number(e.target.value) : null)} className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900">
              <option value="">Select tour</option>
              {employee.tourAssignments?.map((a: any) => (
                <option key={a.id} value={a.tour?.id ?? a.id}>{a.tour?.name ?? a.tour?.slug ?? `Tour ${a.id}`}</option>
              ))}
            </select>
          </div>
        </div>
        {statusEditing ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <select
              value={newEmployeeStatus}
              onChange={(e) => {
                const value = e.target.value;
                setNewEmployeeStatus(value);
                if (value !== 'custom') {
                  const selected = predefinedStatuses.find((status) => status.value === value);
                  if (selected) {
                    setNewEmployeeStatusColor(selected.color);
                    setNewEmployeeCustomStatus('');
                  }
                }
              }}
              className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {predefinedStatuses.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
              <option value="custom">Custom status</option>
            </select>
            {newEmployeeStatus === 'custom' ? (
              <input
                type="text"
                value={newEmployeeCustomStatus}
                onChange={(e) => setNewEmployeeCustomStatus(e.target.value)}
                className="w-full rounded-full border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Enter custom status"
              />
            ) : null}
            <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-3">
              <input
                type="color"
                value={newEmployeeStatusColor}
                onChange={(e) => setNewEmployeeStatusColor(e.target.value)}
                className="h-10 w-10 rounded-lg border border-slate-200"
              />
              <input
                type="text"
                value={newEmployeeStatusColor}
                onChange={(e) => setNewEmployeeStatusColor(e.target.value)}
                className="w-full rounded-full border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="#34d399"
              />
            </div>
            <button
              onClick={async () => {
                if (!employee) return;
                setStatusSaving(true);
                try {
                  const updatedStatus = newEmployeeStatus === 'custom' ? newEmployeeCustomStatus.trim() || employee.status : newEmployeeStatus;
                await apiClient.put(`/employees/${employee.id}`, {
                    status: updatedStatus,
                    status_color: newEmployeeStatusColor,
                  });
                  setEmployee({ ...employee, status: updatedStatus, status_color: newEmployeeStatusColor });
                  setStatusEditing(false);
                } catch (error) {
                  console.error('Failed to update employee status', error);
                } finally {
                  setStatusSaving(false);
                }
              }}
              disabled={statusSaving}
              className="rounded-full bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
            >
              {statusSaving ? 'Saving…' : 'Save status'}
            </button>
          </div>
        ) : null}
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Selected tour</p>
              <p className="mt-3 text-lg font-semibold text-slate-900">{selectedTour?.name ?? 'No tour selected'}</p>
              <p className="mt-2 text-sm text-slate-500">{selectedTour ? `Tasks are scoped to ${selectedTour.name}.` : 'Choose a tour to load scoped tasks.'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Active tasks</p>
              <p className="mt-3 text-3xl font-semibold text-slate-900">{activeTasks.length}</p>
              <p className="mt-2 text-sm text-slate-500">Open work assigned to this employee.</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Overdue</p>
              <p className="mt-3 text-3xl font-semibold text-slate-900">{overdueTasks.length}</p>
              <p className="mt-2 text-sm text-slate-500">Tasks requiring immediate attention.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.5fr_0.9fr]">
          <div className="space-y-6">
            <TaskPanel tasks={tasks} employeeId={employee.id} tourId={selectedTourId ?? undefined} onTasksUpdated={(t) => setTasks(t)} showOpenTaskSpaceLink={false} />
          </div>
          <aside className="space-y-6">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Employee summary</p>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Assigned tours</span>
                  <span>{employee.tourAssignments?.length ?? 0}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Current scope</span>
                  <span>{selectedTour?.name ?? 'None'}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Last updated</span>
                  <span>Just now</span>
                </div>
              </div>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Quick actions</p>
              <div className="mt-4 space-y-3">
                <button onClick={() => setSelectedTourId(selectedTourId ?? selectedTour?.id ?? undefined as any)} className="w-full rounded-2xl bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-700">Refresh task scope</button>
                <button onClick={() => {}} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900">Review employee profile</button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
