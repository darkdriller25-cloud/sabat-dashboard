'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { Send, MessageSquare, CheckCircle, FileText, AlertCircle, Loader } from 'lucide-react';

interface TaskUpdate {
  id: number;
  tour_task_id: number;
  updated_by_id: number;
  update_type: 'note' | 'comment' | 'status_change' | 'progress_update';
  content: string;
  progress_percentage?: number;
  previous_status?: string;
  new_status?: string;
  created_at: string;
  attachments?: any[];
  updatedBy?: {
    id: number;
    name: string;
    photo_path?: string;
  };
}

interface TaskUpdatesProps {
  tourId: number;
  taskId: number;
  currentUserId?: number;
  onUpdateAdded?: (update: TaskUpdate) => void;
}

export default function TaskUpdatesSection({
  tourId,
  taskId,
  currentUserId,
  onUpdateAdded,
}: TaskUpdatesProps) {
  const [updates, setUpdates] = useState<TaskUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [updateType, setUpdateType] = useState<'note' | 'comment'>('note');
  const [filter, setFilter] = useState<'all' | 'notes' | 'status' | 'progress'>('all');

  useEffect(() => {
    fetchUpdates();
  }, [tourId, taskId]);

  const fetchUpdates = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/tours/${tourId}/tasks/${taskId}/updates`);
      setUpdates(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to fetch updates', err);
      toast.error('Failed to load updates');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newNote.trim()) {
      toast.error('Please enter a note or comment');
      return;
    }

    setSubmitting(true);
    // Prepare optimistic update (used if server is slow or returns minimal data)
    const optimisticId = Date.now();
    const optimisticUpdate: TaskUpdate = {
      id: optimisticId,
      tour_task_id: taskId,
      updated_by_id: currentUserId ?? 0,
      update_type: updateType as TaskUpdate['update_type'],
      content: newNote.trim(),
      created_at: new Date().toISOString(),
      updatedBy: { id: currentUserId ?? 0, name: 'You' },
    } as TaskUpdate;

    // Add optimistic item immediately
    setUpdates((prev) => [optimisticUpdate, ...prev]);
    setNewNote('');

    try {
      let res: any;

      if (selectedFiles && selectedFiles.length > 0) {
        const form = new FormData();
        form.append('update_type', updateType);
        form.append('content', optimisticUpdate.content);
        selectedFiles.forEach((f) => form.append('files[]', f));

        res = await apiClient.post(
          `/tours/${tourId}/tasks/${taskId}/updates`,
          form
        );
      } else {
        res = await apiClient.post(
          `/tours/${tourId}/tasks/${taskId}/updates`,
          {
            update_type: updateType,
            content: optimisticUpdate.content,
          }
        );
      }

      const created = res.data?.data || res.data;

      // If server returned the created update, replace optimistic one and refresh list
      if (created && created.id) {
        // refresh updates to ensure attachments and full relations are present
        await fetchUpdates();
      } else {
        // If server returned nothing, keep optimistic
        toast.success('Update added (optimistic)');
      }

      setSelectedFiles([]);
      onUpdateAdded?.(created || optimisticUpdate);
      if (created && created.id) toast.success('Update added successfully');
    } catch (err: any) {
      console.error('Failed to add update', err);
      // Remove the optimistic update we added earlier
      setUpdates((prev) => prev.filter((u) => u.id !== optimisticId));
      toast.error(err?.message || 'Failed to add update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles((prev) => [...prev, ...files]);
    // reset input
    e.currentTarget.value = '';
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const normalizedUpdates = Array.isArray(updates) ? updates.filter(Boolean) : [];

  const filteredUpdates = normalizedUpdates.filter((update) => {
    const type = update?.update_type ?? 'note';
    if (filter === 'all') return true;
    if (filter === 'notes') return ['note', 'comment'].includes(type);
    if (filter === 'status') return type === 'status_change';
    if (filter === 'progress') return type === 'progress_update';
    return true;
  });

  const getUpdateIcon = (updateType: string) => {
    switch (updateType) {
      case 'note':
      case 'comment':
        return <MessageSquare className="w-4 h-4 text-blue-500" />;
      case 'status_change':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'progress_update':
        return <AlertCircle className="w-4 h-4 text-orange-500" />;
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  const getUpdateBadgeColor = (updateType: string) => {
    switch (updateType) {
      case 'note':
      case 'comment':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'status_change':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'progress_update':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const assetBaseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'http://localhost:8000';

  const buildAttachmentUrl = (filePath: string) => {
    if (!filePath) return '';
    const normalizedPath = filePath.startsWith('/') ? filePath : `/storage/${filePath}`;
    if (normalizedPath.startsWith('/storage/')) {
      return `${assetBaseUrl}${normalizedPath}`;
    }
    return normalizedPath;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-4">
      {/* Add Update Form */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <form onSubmit={handleAddUpdate} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Add Note or Update
            </label>
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add a note or progress update..."
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
            />
          </div>

          {/* File attachments for this update */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Attach files
            </label>
            <input
              type="file"
              multiple
              onChange={handleFileSelection}
              className="w-full"
              accept="*"
            />

            {selectedFiles.length > 0 && (
              <div className="mt-2 space-y-2">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-2">
                    <div className="truncate text-sm">{f.name}</div>
                    <button type="button" onClick={() => removeSelectedFile(i)} className="text-xs text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-end justify-between gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Update Type
              </label>
              <select
                value={updateType}
                onChange={(e) => setUpdateType(e.target.value as 'note' | 'comment')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
              >
                <option value="note">Note</option>
                <option value="comment">Comment</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || !newNote.trim()}
              className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Post Update
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {['all', 'notes', 'status', 'progress'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab as any)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
              filter === tab
                ? 'border-cyan-600 text-cyan-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Updates List */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : filteredUpdates.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
            <MessageSquare className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="text-sm text-slate-600">
              {filter === 'all'
                ? 'No updates yet. Add one to get started!'
                : `No ${filter} found`}
            </p>
          </div>
        ) : (
          filteredUpdates.map((update) => {
            const type = update?.update_type ?? 'note';
            const label =
              type === 'status_change'
                ? 'Status Change'
                : type === 'progress_update'
                ? 'Progress Update'
                : type.charAt(0).toUpperCase() + type.slice(1);

            return (
              <div
                key={update.id ?? `update-${Math.random()}`}
                className="rounded-lg border border-slate-200 bg-white p-4 hover:shadow-md transition"
              >
                {/* Update Header */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-shrink-0">
                      {getUpdateIcon(type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-900">
                          {update.updatedBy?.name || 'Unknown User'}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getUpdateBadgeColor(
                            type
                          )}`}
                        >
                          {label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatDate(update.created_at)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Update Content */}
                <div className="ml-7">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {update.content}
                  </p>

                  {/* Progress Update Details */}
                  {type === 'progress_update' &&
                    update.progress_percentage !== undefined && (
                      <div className="mt-2 p-2 rounded-lg bg-slate-50">
                        <p className="text-xs text-slate-600">
                          Progress:{' '}
                          <span className="font-mono font-semibold text-slate-900">
                            {update.progress_percentage}%
                          </span>
                        </p>
                        <div className="mt-1 w-full h-2 rounded-full bg-slate-300">
                          <div
                            className="h-2 rounded-full bg-cyan-600"
                            style={{ width: `${update.progress_percentage}%` }}
                          />
                        </div>
                      </div>
                    )}

                  {/* Status Change Details */}
                  {type === 'status_change' &&
                    update.previous_status &&
                    update.new_status && (
                      <div className="mt-2 p-2 rounded-lg bg-green-50 border border-green-100">
                        <p className="text-xs text-green-700">
                          <span className="font-medium">
                            {update.previous_status
                              .replace(/_/g, ' ')
                              .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                          {' → '}
                          <span className="font-medium text-green-800">
                            {update.new_status
                              .replace(/_/g, ' ')
                              .replace(/\b\w/g, (c) => c.toUpperCase())}
                          </span>
                        </p>
                      </div>
                    )}

                  {update.attachments && update.attachments.length > 0 && (
                    <div className="mt-3">
                      <h4 className="text-xs font-medium text-slate-700 mb-2">Attachments</h4>
                      <div className="flex flex-wrap gap-2">
                        {update.attachments.map((att: any) => (
                          <a
                            key={att.id}
                            href={buildAttachmentUrl(att.file_path)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 hover:shadow-sm"
                          >
                            {att.attachment_type === 'image' ? (
                              <img src={buildAttachmentUrl(att.file_path)} alt={att.original_name} className="w-12 h-8 object-contain rounded" />
                            ) : (
                              <FileText className="w-4 h-4 text-slate-500" />
                            )}
                            <span className="truncate max-w-[120px]">{att.original_name}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
