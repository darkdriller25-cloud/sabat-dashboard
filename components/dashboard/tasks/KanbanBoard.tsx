 'use client';

import React from 'react';
import { apiClient } from '@/lib/api-client';
import TaskCard from './TaskCard';

interface Task {
  id: number;
  title: string;
  status: string;
  priority?: string;
  due_date?: string;
  progress?: number;
  progress_percentage?: number;
  category?: string;
  description?: string;
  assigned_to_id?: number;
  assignedTo?: any;
  assignedUsers?: any[];
  assigned_users?: any[];
  created_at?: string;
}

interface KanbanBoardProps {
  tasks: Task[];
  tourId?: number | null;
  onTasksUpdated?: (tasks: Task[]) => void;
  onUpdateAdded?: (update: any) => void;
}

const COLUMNS = [
  { id: 'pending', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'blocked', title: 'Blocked' },
  { id: 'completed', title: 'Done' },
];

export default function KanbanBoard({ tasks, tourId, onTasksUpdated, onUpdateAdded }: KanbanBoardProps) {
  const grouped = COLUMNS.reduce<Record<string, Task[]>>((acc, col) => {
    acc[col.id] = tasks.filter((t) => (t.status || 'pending') === col.id);
    return acc;
  }, {} as Record<string, Task[]>);

  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    e.dataTransfer.setData('text/plain', String(taskId));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData('text/plain'));
    if (!id || !tourId) return;
    try {
      const res = await apiClient.put(`/tours/${tourId}/tasks/${id}`, { status: colId });
      const updated = res.data?.data ?? res.data;
      const updatedTasks = tasks.map((t) => (t.id === updated.id ? updated : t));
      onTasksUpdated?.(updatedTasks);
    } catch (err) {
      console.error('Failed to move task', err);
    }
  };

  return (
    <div className="grid grid-cols-4 gap-4">
      {COLUMNS.map((col) => (
        <div key={col.id} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, col.id)} className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-700">{col.title}</h3>
          <div className="mt-3 space-y-3">
              {grouped[col.id].map((task) => (
                <div key={task.id} draggable onDragStart={(e) => handleDragStart(e, task.id)}>
                  <TaskCard
                    id={task.id}
                    title={task.title}
                    status={task.status}
                    priority={task.priority}
                    category={task.category}
                    description={task.description}
                    due_date={task.due_date}
                    progress={task.progress || 0}
                    assigned_to_id={task.assigned_to_id}
                    assignedTo={task.assignedTo}
                    assignedUsers={task.assignedUsers ?? task.assigned_users}
                    assigned_users={task.assigned_users ?? task.assignedUsers}
                    tourId={tourId}
                    onUpdated={(t) => onTasksUpdated?.(tasks.map((x) => (x.id === t.id ? t : x)))}
                    onUpdateAdded={onUpdateAdded}
                    onDeleted={(id) => onTasksUpdated?.(tasks.filter((x) => x.id !== id))}
                  />
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
