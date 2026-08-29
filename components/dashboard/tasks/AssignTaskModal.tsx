'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

interface AssignTaskModalProps {
  tourId: number | null | undefined;
  defaultAssignee?: number | null;
  onClose: () => void;
  onCreated: (task: any) => void;
}

export default function AssignTaskModal({ tourId, defaultAssignee, onClose, onCreated }: AssignTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('other');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignee, setAssignee] = useState<number | null>(defaultAssignee || null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tourId) return;
    void fetchEmployees();
  }, [tourId]);

  const fetchEmployees = async () => {
    try {
      const res = await apiClient.get(`/tours/${tourId}/employees`);
      setEmployees(res.data || []);
    } catch (err) {
      console.error('Failed to fetch employees', err);
    }
  };

  const handleCreate = async () => {
    if (!tourId) return;
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        category,
        priority,
        assigned_to_id: assignee || null,
        due_date: dueDate || null,
      };

      const res = await apiClient.post(`/tours/${tourId}/tasks`, payload);
      const created = res.data?.data ?? res.data;
      toast.success('Task created');
      onCreated(created);
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">Create Task</h3>
        <div className="mt-4 grid gap-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="w-full rounded-2xl border border-slate-200 px-4 py-3" rows={4} />
          <div className="grid grid-cols-3 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-2xl border border-slate-200 px-3 py-2">
              <option value="verification">Verification</option>
              <option value="documentation">Documentation</option>
              <option value="logistics">Logistics</option>
              <option value="health_safety">Health & Safety</option>
              <option value="other">Other</option>
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-2xl border border-slate-200 px-3 py-2">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="rounded-2xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="text-sm text-slate-600">Assign to</label>
            <select value={assignee ?? ''} onChange={(e) => setAssignee(e.target.value ? Number(e.target.value) : null)} className="w-full rounded-2xl border border-slate-200 px-3 py-2 mt-2">
              <option value="">Unassigned</option>
              {employees.map((emp: any) => (
                <option key={emp.id} value={emp.user?.id ?? emp.id}>{emp.user?.name ?? emp.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button onClick={onClose} className="rounded-2xl border border-slate-200 bg-white px-4 py-2">Cancel</button>
          <button onClick={handleCreate} disabled={loading} className="rounded-2xl bg-cyan-600 px-4 py-2 text-white">{loading ? 'Creating…' : 'Create task'}</button>
        </div>
      </div>
    </div>
  );
}
