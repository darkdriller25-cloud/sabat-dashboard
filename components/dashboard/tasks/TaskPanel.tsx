'use client';

import React, { useState, useEffect, useMemo } from 'react';
import TaskCard from './TaskCard';
import TaskAddForm from './TaskAddForm';
import { apiClient } from '@/lib/api-client';
import KanbanBoard from './KanbanBoard';
import Link from 'next/link';
import { statusColor, statusLabel } from '@/lib/status-utils';

interface Task {
  id: number;
  title: string;
  status: string;
  priority?: string;
  due_date?: string;
  progress?: number;
  progress_percentage?: number;
  assigned_to_id?: number;
  category?: string;
  description?: string;
  assignedTo?: any;
  assignedUsers?: any[];
  assigned_users?: any[];
  created_at?: string;
}

interface TaskPanelProps {
  tasks: Task[];
  employeeId: number;
  tourId?: number | string | null;
  employees?: any[];
  onTasksUpdated?: (tasks: Task[]) => void;
  showOpenTaskSpaceLink?: boolean;
  isEmployeeRole?: boolean;
}

export default function TaskPanel({ tasks, employeeId, tourId, employees = [], onTasksUpdated, showOpenTaskSpaceLink = true, isEmployeeRole = false }: TaskPanelProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAssigneeOverlay, setShowAssigneeOverlay] = useState(false);
  const [pendingAssignees, setPendingAssignees] = useState<number[]>(employeeId ? [employeeId] : []);
  const [localTasks, setLocalTasks] = useState<Task[]>(tasks || []);
  const [localEmployees, setLocalEmployees] = useState<any[]>(employees || []);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'list' | 'kanban'>('list');

  useEffect(() => setLocalTasks(tasks || []), [tasks]);

  const uniqueTasks = useMemo(
    () => Array.from(new Map(localTasks.map((task) => [task.id, task])).values()),
    [localTasks]
  );

  const completed = uniqueTasks.filter((t) => t.status === 'completed');
  const overdue = uniqueTasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed' && t.status !== 'cancelled');
  const averageProgress = uniqueTasks.length > 0 ? Math.round(uniqueTasks.reduce((sum, task) => sum + (task.progress_percentage || task.progress || 0), 0) / uniqueTasks.length) : 0;

  const handleUpdated = (updatedTask: any) => {
    const updated = localTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t));
    setLocalTasks(updated);
    onTasksUpdated?.(updated);
  };

  const handleUpdateAdded = (update: any) => {
    if (!update || !update.tour_task_id) return;
    const taskIndex = localTasks.findIndex((t) => t.id === update.tour_task_id);
    if (taskIndex < 0) return;
    const task = localTasks[taskIndex];
    const updated = { ...task };
    if (update.update_type === 'status_change' && update.new_status) {
      updated.status = update.new_status;
    }
    if (update.update_type === 'progress_update' && typeof update.progress_percentage === 'number') {
      updated.progress_percentage = update.progress_percentage;
    }
    const nextTasks = [...localTasks];
    nextTasks[taskIndex] = updated;
    setLocalTasks(nextTasks);
    onTasksUpdated?.(nextTasks);
  };

  const handleDeleted = (id: number) => {
    const updated = localTasks.filter((t) => t.id !== id);
    setLocalTasks(updated);
    onTasksUpdated?.(updated);
  };

  const effectiveTourId = typeof tourId === 'string' ? Number(tourId) : tourId;

  useEffect(() => {
    if (!Array.isArray(employees) || employees.length === 0) return;
    const same = employees.length === localEmployees.length && employees.every((e, i) => e.id === localEmployees[i]?.id);
    if (!same) setLocalEmployees(employees);
  }, [employees, localEmployees]);

  useEffect(() => {
    // If we still have no local employees, try loading tour employees when we have a tourId
    if (localEmployees.length === 0 && effectiveTourId) {
      let mounted = true;
      (async () => {
        try {
          const res = await apiClient.get(`/tours/${effectiveTourId}/employees`);
          const data = res.data?.data ?? res.data ?? [];
          if (mounted) setLocalEmployees(data);
        } catch (err) {
          console.error('Failed to load tour employees for TaskPanel', err);
          if (mounted) setLocalEmployees([]);
        }
      })();
      return () => { mounted = false; };
    }
  }, [effectiveTourId, localEmployees.length]);

  const filtered = uniqueTasks.filter((t) => {
    if (filter === 'open' && t.status === 'completed') return false;
    if (filter === 'completed' && t.status !== 'completed') return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Total tasks</p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">{uniqueTasks.length}</p>
        </div>
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Active tasks</p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">{uniqueTasks.filter((t) => t.status !== 'completed').length}</p>
        </div>
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Overdue</p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">{overdue.length}</p>
        </div>
        <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Progress</p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">{averageProgress}%</p>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-600">View</label>
          <select onChange={(e) => setView(e.target.value as any)} value={view} className="rounded-full border border-slate-200 px-3 py-2 text-sm">
            <option value="list">List</option>
            <option value="kanban">Kanban</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => {
            setPendingAssignees(employeeId ? [employeeId] : []);
            setShowAssigneeOverlay(true);
          }} className="rounded-full bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Create task</button>
          {showOpenTaskSpaceLink && employeeId ? (
            <Link href={`/dashboard/admin/employees/${employeeId}/tasks`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Open full task space</Link>
          ) : null}
        </div>
      </div>

      {view === 'kanban' ? (
        <KanbanBoard
          tasks={localTasks}
          tourId={effectiveTourId ?? null}
          onTasksUpdated={(t) => { setLocalTasks(t); onTasksUpdated?.(t); }}
          onUpdateAdded={handleUpdateAdded}
        />
      ) : (
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-slate-700">
              <svg className="h-5 w-5 text-cyan-500" viewBox="0 0 24 24" fill="none"><path d="M3 7h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 17h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <h2 className="text-base font-semibold">Tasks</h2>
            </div>
            <div className="flex items-center gap-2">
              <input placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-full border border-slate-200 px-3 py-2 text-sm" />
              <select value={filter} onChange={(e) => setFilter(e.target.value as any)} className="rounded-full border border-slate-200 px-3 py-2 text-sm">
                <option value="all">All</option>
                <option value="open">Open</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid gap-3">
            {filtered.length === 0 ? (
              <p className="text-sm text-slate-500">No tasks found.</p>
            ) : (
              filtered.map((task) => (
                <TaskCard
                  key={task.id}
                  id={task.id}
                  title={task.title}
                  status={task.status}
                  priority={task.priority}
                  category={task.category}
                  description={task.description}
                  due_date={task.due_date}
                  progress={task.progress_percentage || task.progress || 0}
                  assigned_to_id={task.assigned_to_id}
                  assignedTo={task.assignedTo || task.assigned_to}
                  assignedUsers={task.assignedUsers || task.assigned_users}
                  assigned_users={task.assigned_users || task.assignedUsers}
                  created_at={task.created_at}
                  onUpdated={handleUpdated}
                  onUpdateAdded={handleUpdateAdded}
                  onDeleted={handleDeleted}
                  tourId={tourId}
                  isEmployeeRole={isEmployeeRole}
                />
              ))
            )}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm uppercase tracking-[0.25em] text-slate-400">Task history</p>
        <div className="mt-4 space-y-3">
          {completed.length === 0 ? <p className="text-sm text-slate-500">No completed tasks yet.</p> : completed.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-semibold text-slate-900">{c.title}</p>
              <p className="text-sm text-slate-500">Completed</p>
            </div>
          ))}
        </div>
      </div>

      {showAssigneeOverlay ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Choose assignees</h3>
                <p className="mt-1 text-sm text-slate-600">Select one or more team members for this task. Click cards to toggle selection.</p>
              </div>
              <div className="ml-auto">
                <button onClick={() => setShowAssigneeOverlay(false)} className="text-slate-500 hover:text-slate-700">Close</button>
              </div>
            </div>

            <div className="mt-4">
              <input
                type="text"
                value={assigneeSearch}
                onChange={(e) => setAssigneeSearch(e.target.value)}
                placeholder="Search assignees by name or email..."
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900"
              />
            </div>

            <div className="mt-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {localEmployees.filter((emp) => {
                  const query = assigneeSearch.toLowerCase();
                  const name = (emp.user?.name ?? emp.name ?? '').toLowerCase();
                  const email = (emp.user?.email ?? '').toLowerCase();
                  return query === '' || name.includes(query) || email.includes(query);
                }).map((emp) => {
                  const empId = emp.user?.id ?? emp.id;
                  const name = emp.user?.name ?? emp.name ?? `Employee ${empId}`;
                  const email = emp.user?.email ?? emp.email ?? '';
                  const position = emp.user?.position ?? emp.position ?? '';
                  const dispStatus = emp.user?.status ?? emp.status;
                  const dispColor = emp.user?.status_color ?? emp.status_color;
                  const selected = pendingAssignees.includes(empId);
                  return (
                    <button
                      key={empId}
                      type="button"
                      onClick={() => setPendingAssignees((prev) => prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId])}
                      className={`flex flex-col items-start gap-2 p-4 rounded-2xl border transition text-left ${selected ? 'bg-cyan-50 border-cyan-500 shadow-sm' : 'bg-white text-slate-900 border-slate-200 hover:shadow-md'}`}
                    >
                      <div className="flex items-center w-full gap-3">
                        <div className={`h-10 w-10 flex items-center justify-center rounded-full font-semibold ${selected ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-700'}`}>{(name || '').split(' ').map((p: string)=>p[0]).slice(0,2).join('')}</div>
                        <div className="min-w-0">
                          <p className={`font-semibold ${selected ? 'text-slate-900' : 'text-slate-900'}`}>{name}</p>
                          <p className="text-xs truncate text-slate-600" style={{ color: selected ? '#475569' : undefined }}>{email}</p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2 w-full">
                        {position ? (
                          <span
                            className={`text-xs px-2 py-1 rounded-full border ${selected ? 'bg-cyan-100 border-cyan-200 text-cyan-800' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                          >
                            {position}
                          </span>
                        ) : null}
                        <span className="ml-auto text-xs font-medium">
                          <span
                            className="inline-block rounded-full px-2 py-1 text-[11px] font-semibold"
                            style={{
                              backgroundColor: statusColor(dispStatus, dispColor),
                              color: '#111827',
                              border: selected ? '1px solid rgba(14,116,144,0.18)' : undefined,
                            }}
                          >
                            {statusLabel(dispStatus)}
                          </span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowAssigneeOverlay(false)}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowAssigneeOverlay(false);
                  setShowCreateForm(true);
                }}
                className="rounded-2xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showCreateForm ? (
        effectiveTourId != null ? (
          <TaskAddForm
            tourId={effectiveTourId}
            defaultAssignees={pendingAssignees}
            onClose={() => {
              setShowCreateForm(false);
              setPendingAssignees(employeeId ? [employeeId] : []);
            }}
            onCreated={(task) => {
              const updated = [task, ...localTasks];
              setLocalTasks(updated);
              onTasksUpdated?.(updated);
              setShowCreateForm(false);
              setPendingAssignees(employeeId ? [employeeId] : []);
            }}
          />
        ) : (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="rounded-2xl bg-white p-6 shadow-xl max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-slate-900">Select a Tour</h3>
              <p className="mt-2 text-sm text-slate-600">Please select a tour first to create tasks for this employee.</p>
              <div className="mt-4">
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="w-full rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )
      ) : null}
    </div>
  );
}
