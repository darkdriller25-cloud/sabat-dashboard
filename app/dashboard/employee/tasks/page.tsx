'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Bell } from 'lucide-react';
import { usePermissions } from '@/hooks/use-permissions';
import { apiClient } from '@/lib/api-client';
import TaskCard from '@/components/dashboard/tasks/TaskCard';

const extractArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export default function EmployeeTaskWorkspacePage() {
  const { isEmployee, userContext, isLoading } = usePermissions();
  const router = useRouter();
  const [tours, setTours] = useState<any[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoading) return;
    if (!isEmployee()) {
      router.push('/dashboard');
    }
  }, [isLoading, isEmployee, router]);

  useEffect(() => {
    if (!userContext?.id) return;

    const fetchAssignedTours = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get('/tours?per_page=100');
        const allTours = extractArray(response.data);
        const assignedTours = allTours.filter((tour: any) =>
          Array.isArray(tour.employees)
            ? tour.employees.some((employee: any) => employee.user_id === userContext.id || employee.user?.id === userContext.id)
            : false
        );
        setTours(assignedTours);
        if (assignedTours.length > 0) {
          setSelectedTourId((current) => current ?? assignedTours[0].id);
        }
      } catch (err) {
        console.error('Failed to load assigned tours for employee task workspace', err);
        setTours([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchAssignedTours();
  }, [userContext?.id]);

  useEffect(() => {
    if (!selectedTourId) {
      setTasks([]);
      setMessages([]);
      return;
    }

    const fetchTourDetails = async () => {
      try {
        const [tasksResponse, messagesResponse] = await Promise.all([
          apiClient.get(`/tours/${selectedTourId}/tasks`),
          apiClient.get(`/tours/${selectedTourId}/messages`).catch(() => ({ data: [] })),
        ]);
        const allTasks = extractArray(tasksResponse.data);
        const assignedTasks = allTasks.filter((task: any) =>
          task.assigned_to_id === userContext?.id
          || (Array.isArray(task.assignedUsers) && task.assignedUsers.some((user: any) => user.id === userContext?.id))
          || (Array.isArray(task.assigned_users) && task.assigned_users.some((user: any) => user.id === userContext?.id))
        );
        setTasks(assignedTasks);
        setMessages(extractArray(messagesResponse.data));
      } catch (err) {
        console.error('Failed to load tour tasks for employee task workspace', err);
        setTasks([]);
        setMessages([]);
      }
    };

    void fetchTourDetails();
  }, [selectedTourId, userContext?.id]);

  const selectedTour = useMemo(
    () => tours.find((tour) => tour.id === selectedTourId) || null,
    [tours, selectedTourId]
  );

  const myTasks = useMemo(
    () => tasks,
    [tasks]
  );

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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(167,139,250,0.16),_transparent_30%)] bg-background p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-600">Task workspace</p>
              <h1 className="mt-2 text-4xl font-semibold text-slate-900">Your assigned tasks</h1>
              <p className="mt-2 text-sm text-slate-600">Work through tasks assigned to you across your current tours.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => router.push('/dashboard/employee')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 transition"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to dashboard
              </button>
              <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
                <Bell className="h-4 w-4 text-cyan-500" />
                Notifications
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">Select tour</p>
              <p className="text-xs text-slate-400">Tasks are grouped by your current tour assignment.</p>
            </div>
            <select
              value={selectedTourId ?? ''}
              onChange={(event) => setSelectedTourId(event.target.value ? Number(event.target.value) : null)}
              className="w-full max-w-sm rounded-full border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="">Select a tour</option>
              {tours.map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.name || `Tour ${tour.id}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-sm">Loading tasks…</div>
        ) : selectedTourId === null ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-sm text-slate-500">Select a tour to view your assigned tasks.</div>
        ) : myTasks.length === 0 ? (
          <div className="rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-sm text-slate-500">No tasks are currently assigned to you for this tour.</div>
        ) : (
          <div className="grid gap-6">
            {myTasks.map((task) => (
              <TaskCard
                key={task.id}
                id={task.id}
                title={task.title}
                description={task.description}
                status={task.status}
                priority={task.priority}
                category={task.category}
                due_date={task.due_date}
                progress={task.progress_percentage ?? task.progress}
                assigned_to_id={task.assigned_to_id}
                assignedTo={task.assignedTo}
                assignedUsers={task.assignedUsers ?? task.assigned_users}
                assigned_users={task.assigned_users ?? task.assignedUsers}
                tourId={selectedTourId}
                created_at={task.created_at}
                onUpdated={(updated) => {
                  setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
                }}
                onDeleted={(id) => {
                  setTasks((current) => current.filter((item) => item.id !== id));
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
