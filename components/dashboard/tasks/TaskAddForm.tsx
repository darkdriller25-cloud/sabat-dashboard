'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react';

interface TaskAddFormProps {
  tourId: number | null | undefined;
  onClose?: () => void;
  onCreated?: (task: any) => void;
  defaultAssignees?: number[];
}

interface Attachment {
  id?: number;
  file: File;
  name: string;
  type: string;
  size: number;
  progress?: number;
}

export default function TaskAddForm({ tourId, onClose, onCreated, defaultAssignees }: TaskAddFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('other');
  const [customCategory, setCustomCategory] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignees, setAssignees] = useState<number[]>(defaultAssignees && defaultAssignees.length ? defaultAssignees : []);
  const [employees, setEmployees] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [step, setStep] = useState(1); // 1: Basic Info, 2: Attachments, 3: Review

  useEffect(() => {
    if (!tourId) return;
    void fetchEmployees();
  }, [tourId]);

  useEffect(() => {
    if (defaultAssignees && Array.isArray(defaultAssignees) && defaultAssignees.length) {
      setAssignees(defaultAssignees);
    }
  }, [defaultAssignees]);

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get(`/tours/${tourId}/employees`);
      setEmployees(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to fetch employees', err);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    for (const file of files) {
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        toast.error(`File ${file.name} is too large (max 100MB)`);
        continue;
      }

      const newAttachment: Attachment = {
        file,
        name: file.name,
        type: file.type,
        size: file.size,
        progress: 0,
      };

      setAttachments(prev => [...prev, newAttachment]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
    return '📎';
  };

  const handleCreate = async () => {
    if (!tourId) return;
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }

    if (!dueDate) {
      toast.error('Deadline is required');
      return;
    }

    setLoading(true);
    try {
      // Prepare description and create task(s)
      const baseDescription = description.trim() || '';
      const finalDescription = category === 'other' && customCategory.trim() ? `[Category: ${customCategory.trim()}]\n${baseDescription}` : (baseDescription || null);

      const taskPayload = {
        title: title.trim(),
        description: finalDescription,
        category,
        priority,
        assigned_to_ids: assignees.length > 0 ? assignees : null,
        assigned_to_id: assignees.length > 0 ? assignees[0] : null,
        due_date: dueDate,
      };

      const taskRes = await apiClient.post(`/tours/${tourId}/tasks`, taskPayload);
      const createdTask = taskRes.data?.data ?? taskRes.data;

      // Upload attachments if any to the created task
      if (attachments.length > 0) {
        for (const attachment of attachments) {
          const formData = new FormData();
          formData.append('file', attachment.file, attachment.name);

          try {
            await apiClient.post(
              `/tours/${tourId}/tasks/${createdTask.id}/attachments`,
              formData
            );
          } catch (err) {
            console.error(`Failed to upload ${attachment.name}`, err);
            toast.error(`Failed to upload ${attachment.name}`);
          }
        }
      }

      toast.success('Task created successfully!');
      onCreated?.(createdTask);
      resetForm();
      onClose?.();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('other');
    setCustomCategory('');
    setPriority('medium');
    setDueDate('');
    setAssignees(defaultAssignees && defaultAssignees.length ? defaultAssignees : []);
    setAttachments([]);
    setStep(1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-8 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">
            {step === 1 && 'Create New Task'}
            {step === 2 && 'Add Attachments'}
            {step === 3 && 'Review & Create'}
          </h2>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Progress Indicator */}
        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-2 rounded-full ${
                s <= step ? 'bg-cyan-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Task Name *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter task name"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter task description"
                rows={5}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                >
                  <option value="verification">Verification</option>
                  <option value="documentation">Documentation</option>
                  <option value="logistics">Logistics</option>
                  <option value="health_safety">Health & Safety</option>
                  <option value="other">Other</option>
                </select>
                {category === 'other' ? (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Enter custom category"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                  />
                ) : null}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Priority *
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Deadline *
                </label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Pick the date and time from the selector
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Assign To</label>
                <select
                  multiple
                  value={assignees.map((a) => String(a))}
                  onChange={(e) => {
                    const opts = Array.from(e.target.selectedOptions || []).map((o) => Number(o.value));
                    setAssignees(opts);
                  }}
                  className="w-full h-32 rounded-lg border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-600"
                >
                  {employees.map((emp: any) => (
                    <option key={emp.id} value={emp.user?.id ?? emp.id}>
                      {emp.user?.name ?? emp.name} — {emp.user?.email ?? emp.email}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1">Hold Ctrl/Cmd to select multiple assignees, or use the Assign modal.</p>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Attachments */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg border-2 border-dashed border-slate-300 p-6 text-center hover:border-cyan-600 hover:bg-cyan-50 transition">
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                id="file-input"
                accept="*"
              />
              <label htmlFor="file-input" className="cursor-pointer block">
                <Upload className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Images, documents, files (Max 100MB each)
                </p>
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-slate-700">
                  Attached Files ({attachments.length})
                </h4>
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="text-lg">{getFileIcon(att.type)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {att.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatFileSize(att.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeAttachment(idx)}
                      className="text-slate-400 hover:text-red-600 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <CheckCircle className="w-4 h-4 inline mr-2" />
                You can add attachments here, or add them after creating the task
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-lg p-4 space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Task Name</p>
                <p className="text-slate-900 font-medium">{title}</p>
              </div>
              {description && (
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Description</p>
                  <p className="text-slate-700 text-sm">{description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Category</p>
                  <p className="text-slate-900 capitalize">{category === 'other' && customCategory ? customCategory : category.replace('_', ' ')}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Priority</p>
                  <p className="text-slate-900 capitalize">{priority}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Deadline</p>
                  <p className="text-slate-900">
                    {dueDate ? new Date(dueDate).toLocaleString() : 'Not set'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Assigned To</p>
                  <p className="text-slate-900">
                    {assignees && assignees.length > 0
                      ? assignees.map((a) => employees.find((e) => (e.user?.id ?? e.id) === a)?.user?.name ?? employees.find((e) => (e.user?.id ?? e.id) === a)?.name).filter(Boolean).join(', ')
                      : 'Unassigned'}
                  </p>
                </div>
              </div>
              {attachments.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">
                    Attachments
                  </p>
                  <p className="text-slate-900">{attachments.length} file(s)</p>
                </div>
              )}
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">
                <CheckCircle className="w-4 h-4 inline mr-2" />
                Ready to create this task with a countdown deadline!
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 flex items-center justify-end gap-3">
          <button
            onClick={() => {
              if (step > 1) {
                setStep(step - 1);
              } else {
                resetForm();
                onClose?.();
              }
            }}
            className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 3 ? (
            <button
              onClick={() => {
                if (step === 1 && !title.trim()) {
                  toast.error('Please enter a task name');
                  return;
                }
                if (step === 1 && !dueDate) {
                  toast.error('Please set a deadline');
                  return;
                }
                setStep(step + 1);
              }}
              className="rounded-lg bg-cyan-600 px-6 py-2.5 font-medium text-white hover:bg-cyan-700 transition"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={loading}
              className="rounded-lg bg-green-600 px-6 py-2.5 font-medium text-white hover:bg-green-700 transition disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Task'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
