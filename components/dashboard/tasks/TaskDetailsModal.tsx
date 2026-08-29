'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { X, AlertCircle } from 'lucide-react';
import DeadlineProgressBar from './DeadlineProgressBar';
import TaskAttachments from './TaskAttachments';
import TaskUpdatesSection from './TaskUpdatesSection';

interface TaskDetailsModalProps {
  tourId: number | null | undefined;
  taskId: number;
  onClose: () => void;
  onUpdated?: (task: any) => void;
  onUpdateAdded?: (update: any) => void;
}

export default function TaskDetailsModal({
  tourId,
  taskId,
  onClose,
  onUpdated,
  onUpdateAdded,
}: TaskDetailsModalProps) {
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'attachments' | 'updates'>(
    'overview'
  );

  // Edit state
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    status: '',
    priority: '',
    progress_percentage: 0,
  });

  useEffect(() => {
    void fetchTask();
  }, [taskId, tourId]);

  const fetchTask = async () => {
    if (!tourId) return;
    setLoading(true);
    try {
      const res = await apiClient.get(`/tours/${tourId}/tasks/${taskId}`);
      const taskData = res.data?.data || res.data;
      setTask(taskData);
      setEditForm({
        title: taskData?.title || '',
        description: taskData?.description || '',
        status: taskData?.status || '',
        priority: taskData?.priority || '',
        progress_percentage: taskData?.progress_percentage || 0,
      });
    } catch (err) {
      console.error('Failed to fetch task', err);
      toast.error('Failed to load task details');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!tourId) return;
    setSaving(true);
    try {
      const res = await apiClient.put(`/tours/${tourId}/tasks/${taskId}`, editForm);
      const updated = res.data?.data ?? res.data;
      setTask(updated);
      onUpdated?.(updated);
      setEditMode(false);
      toast.success('Task updated successfully');
    } catch (err: any) {
      console.error('Failed to update task', err);
      toast.error(err?.message || 'Failed to update task');
    } finally {
      setSaving(false);
    }
  };

  const getCategoryLabel = (category: string, description?: string) => {
    if (category && category !== 'other') {
      return category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }

    const match = description?.match(/^\[Category:\s*([^\]]+)\]/i);
    if (match) {
      return match[1];
    }

    return 'Other';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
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

  const getStatusColor = (status: string) => {
    switch (status) {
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

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="rounded-2xl bg-white p-8">
          <p className="text-slate-600">Loading task details...</p>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="rounded-2xl bg-white p-8">
          <p className="text-slate-600">Task not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white shadow-xl m-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Task Details</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Task Title and Status - shown in both view and edit modes */}
          {editMode ? (
            <div className="space-y-4">
              <input
                type="text"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
                className="w-full text-2xl font-bold rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              />
              <textarea
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
                placeholder="Task description"
                rows={4}
                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              />

              {/* Edit mode controls for metadata */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-500 uppercase mb-2 block">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({ ...editForm, status: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 uppercase mb-2 block">Priority</label>
                  <select
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm({ ...editForm, priority: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 uppercase mb-2 block">Progress</label>
                  <div className="space-y-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={editForm.progress_percentage}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          progress_percentage: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {editForm.progress_percentage}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <h3 className="text-2xl font-bold text-slate-900">{task.title}</h3>
            </>
          )}

          {/* Tabs */}
          <div className="border-b border-slate-200 flex gap-4">
            {['overview', 'attachments', 'updates'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                  activeTab === tab
                    ? 'border-cyan-600 text-cyan-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {editMode && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    Editing mode active. Click "Save Changes" to apply updates.
                  </p>
                </div>
              )}
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Details</h3>
                  <p className="text-slate-600">{task.description || 'No description provided'}</p>
                </div>

                {task.due_date && (
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Deadline</h3>
                    <DeadlineProgressBar
                      dueDate={task.due_date}
                      createdAt={task.created_at}
                      status={task.status}
                      showLabel={true}
                      size="md"
                    />
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">Task Information</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-1">Status</p>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                        {task.status.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-1">Priority</p>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(task.priority)}`}>
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-1">Progress</p>
                      <div className="space-y-2">
                        <div className="w-full h-2 rounded-full bg-slate-300">
                          <div className="h-2 rounded-full bg-cyan-600" style={{ width: `${task.progress_percentage || 0}%` }} />
                        </div>
                        <span className="text-sm font-medium text-slate-700">{task.progress_percentage || 0}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-1">Category</p>
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {getCategoryLabel(task.category || 'other', task.description)}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">Assignment</h3>
                  <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 border border-slate-200 p-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-2">Assigned By</p>
                      <p className="text-sm font-medium text-slate-900">{task.assignedBy?.name || 'System'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase mb-2">Assigned To</p>
                      {(Array.isArray(task.assignedUsers) && task.assignedUsers.length > 0) || (Array.isArray(task.assigned_users) && task.assigned_users.length > 0) ? (
                        <div className="flex flex-wrap gap-2">
                          {(task.assignedUsers || task.assigned_users).map((user: any) => (
                            <a
                              key={user.id ?? user.name}
                              href={`/dashboard/admin/employees/${user.id}/tasks`}
                              className="text-sm font-medium text-cyan-600 hover:text-cyan-800"
                            >
                              {user.name ?? `User #${user.id}`}
                            </a>
                          ))}
                        </div>
                      ) : task.assignedTo || task.assigned_to ? (
                        <a
                          href={`/dashboard/admin/employees/${task.assignedTo?.id ?? task.assigned_to?.id ?? task.assigned_to_id}/tasks`}
                          className="text-sm font-medium text-cyan-600 hover:text-cyan-800"
                        >
                          {task.assignedTo?.name ?? task.assigned_to?.name ?? `User #${task.assigned_to_id}`}
                        </a>
                      ) : task.assigned_to_id ? (
                        <span className="text-sm font-medium text-slate-900">User #{task.assigned_to_id}</span>
                      ) : (
                        <span className="text-sm font-medium text-slate-900">Unassigned</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attachments' && tourId && (
            <TaskAttachments
              tourId={tourId}
              taskId={taskId}
              canUpload={!editMode}
            />
          )}

          {activeTab === 'updates' && tourId && (
            <TaskUpdatesSection tourId={tourId} taskId={taskId} onUpdateAdded={onUpdateAdded} />
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={() => {
              setEditMode(!editMode);
              if (editMode) {
                setEditForm({
                  title: task.title || '',
                  description: task.description || '',
                  status: task.status || '',
                  priority: task.priority || '',
                  progress_percentage: task.progress_percentage || 0,
                });
              }
            }}
            className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            {editMode ? 'Cancel' : 'Edit'}
          </button>

          {editMode && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-cyan-600 px-6 py-2.5 font-medium text-white hover:bg-cyan-700 transition disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}

          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
