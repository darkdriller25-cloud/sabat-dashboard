'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api-client';
import TaskDetailsModal from './TaskDetailsModal';
import DeadlineProgressBar from './DeadlineProgressBar';
import { Trash2, Edit2 } from 'lucide-react';

interface TaskCardProps {
  id: number;
  title: string;
  status: string;
  priority?: string;
  category?: string;
  description?: string;
  due_date?: string;
  progress?: number;
  assigned_to_id?: number;
  assignedTo?: any;
  assignedUsers?: any[];
  assigned_users?: any[];
  tourId?: number | null;
  created_at?: string;
  onUpdated?: (task: any) => void;
  onUpdateAdded?: (update: any) => void;
  onDeleted?: (id: number) => void;
  onCardClick?: () => void;
  isEmployeeRole?: boolean;
}

const getCategoryLabel = (category?: string, description?: string) => {
  if (category && category !== 'other') {
    return category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const match = description?.match(/^\[Category:\s*([^\]]+)\]/i);
  if (match) {
    return match[1];
  }

  return 'Other';
};

export default function TaskCard({
  id,
  title,
  status,
  priority,
  category,
  description,
  due_date,
  progress = 0,
  assigned_to_id,
  assignedTo,
  assignedUsers,
  assigned_users,
  tourId,
  created_at,
  onUpdated,
  onUpdateAdded,
  onDeleted,
  onCardClick,
  isEmployeeRole = false,
}: TaskCardProps) {
  const [editMode, setEditMode] = useState(false);
  const [local, setLocal] = useState({
    title,
    status,
    priority: priority || '',
    due_date: due_date || '',
    progress: progress || 0,
  });
  const [saving, setSaving] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const payload: any = {
        title: local.title,
        status: local.status,
        priority: local.priority,
        due_date: local.due_date || null,
        progress_percentage: Number(local.progress) || 0,
      };
      if (!tourId) throw new Error('Missing tourId for task update');
      const res = await apiClient.put(`/tours/${tourId}/tasks/${id}`, payload);
      const updated = res.data?.data ?? res.data;
      onUpdated?.(updated);
      setEditMode(false);
    } catch (err) {
      console.error('Failed to update task', err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      if (!tourId) throw new Error('Missing tourId for task delete');
      await apiClient.delete(`/tours/${tourId}/tasks/${id}`);
      onDeleted?.(id);
    } catch (err) {
      console.error('Failed to delete task', err);
    }
  };

  const openDetails = () => setShowDetails(true);
  const closeDetails = () => setShowDetails(false);
  const handleCardClick = () => {
    if (editMode) return;
    if (onCardClick) {
      onCardClick();
      return;
    }
    openDetails();
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'high':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'in_progress':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'not_started':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const assigneeUsers = (assignedUsers?.length ? assignedUsers : assigned_users?.length ? assigned_users : undefined)
    || (assignedTo ? [assignedTo] : (assignedTo as any)?.assigned_to ? [(assignedTo as any).assigned_to] : []);

  const assigneeName = assigneeUsers.length
    ? assigneeUsers.map((user: any) => user?.name || `User #${user?.id}`).filter(Boolean).join(', ')
    : '';
  const assigneeId = assigned_to_id || assigneeUsers[0]?.id || (assignedTo as any)?.id || (assignedTo as any)?.assigned_to_id;
  const currentProgress = Math.max(0, Math.min(100, Number(local.progress ?? progress ?? 0) || 0));

  return (
    <>
      <div
        onClick={handleCardClick}
        role={!editMode ? 'button' : undefined}
        tabIndex={!editMode ? 0 : undefined}
        onKeyDown={!editMode ? (e) => { if (e.key === 'Enter' || e.key === ' ') handleCardClick(); } : undefined}
        className={`rounded-xl border border-slate-200 bg-white p-4 hover:shadow-lg transition ${!editMode ? 'cursor-pointer' : ''}`}
      >
        <div className="space-y-3">
          {/* Title and Actions */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {editMode ? (
                <input
                  value={local.title}
                  onChange={(e) => setLocal({ ...local, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-600"
                />
              ) : (
                <p className="font-semibold text-slate-900 truncate">
                  {local.title}
                </p>
              )}
            </div>

            <div className="flex gap-1 flex-shrink-0">
              {editMode ? (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); save(); }}
                    disabled={saving}
                    className="rounded-lg bg-cyan-600 px-3 py-1 text-xs font-semibold text-white hover:bg-cyan-700 transition disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditMode(false); }}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  {!isEmployeeRole && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditMode(true); }}
                      className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 transition"
                      title="Edit task"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); remove(); }}
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 transition"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Status and Priority Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {editMode ? (
              <>
                <select
                  value={local.status}
                  onChange={(e) => setLocal({ ...local, status: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <select
                  value={local.priority}
                  onChange={(e) => setLocal({ ...local, priority: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
                >
                  <option value="">None</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </>
            ) : (
              <>
                <span
                  className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                    local.status
                  )}`}
                >
                  {local.status
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>

                {local.priority && (
                  <span
                    className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(
                      local.priority
                    )}`}
                  >
                    {local.priority.charAt(0).toUpperCase() + local.priority.slice(1)}
                  </span>
                )}
                <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium border bg-slate-100 text-slate-700 border-slate-200">
                  {getCategoryLabel(category, description)}
                </span>
              </>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
              <span>Progress</span>
              <span>{currentProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${currentProgress}%` }}
              />
            </div>
          </div>

          {assigneeName || assigneeId ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <span className="font-medium text-slate-700">Assigned to</span>
              {assigneeUsers.length ? (
                <div className="flex flex-wrap gap-2">
                  {assigneeUsers.map((user: any) => (
                    <Link
                      key={user?.id ?? user?.name ?? 'assignee'}
                      href={`/dashboard/admin/employees/${user?.id}/tasks`}
                      className="text-sm font-medium text-cyan-600 hover:text-cyan-800"
                    >
                      {user?.name ?? `User #${user?.id ?? assigneeId}`}
                    </Link>
                  ))}
                </div>
              ) : assigneeName ? (
                <Link href={`/dashboard/admin/employees/${(assignedTo as any)?.id ?? assigned_to_id}/tasks`} className="text-sm font-medium text-cyan-600 hover:text-cyan-800">
                  {assigneeName}
                </Link>
              ) : (
                <span className="text-sm font-medium text-slate-900">User #{assigneeId}</span>
              )}
            </div>
          ) : null}

          {/* Deadline Progress Bar */}
          {local.due_date && (
            <div className="space-y-2">
              <DeadlineProgressBar
                dueDate={local.due_date}
                createdAt={created_at}
                status={local.status as any}
                showLabel={true}
                size="sm"
              />
            </div>
          )}
        </div>
      </div>

      {showDetails ? (
        <TaskDetailsModal
          tourId={tourId}
          taskId={id}
          onClose={closeDetails}
          onUpdated={onUpdated}
          onUpdateAdded={onUpdateAdded}
        />
      ) : null}
    </>
  );
}
