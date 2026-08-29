# Task Management System - Implementation Guide

## Overview

This comprehensive task management system includes:

1. **Task Creation Form** - Multi-step form with attachments support
2. **Deadline Progress Bar** - Live countdown with visual indicators
3. **Task Updates & Notes** - Track progress, updates, and comments
4. **File Attachments** - Upload and manage documents, images, and files
5. **Task Details Modal** - Full task management interface

## Components

### 1. TaskAddForm (`components/dashboard/tasks/TaskAddForm.tsx`)

Multi-step form for creating new tasks with all fields:

```tsx
import TaskAddForm from '@/components/dashboard/tasks/TaskAddForm';

<TaskAddForm
  tourId={tourId}
  onClose={() => setShowForm(false)}
  onCreated={(task) => console.log('Task created:', task)}
/>
```

**Features:**
- Step 1: Basic info (name, description, category, priority, deadline, assignee)
- Step 2: Attachments (upload files, images, documents)
- Step 3: Review and create

### 2. DeadlineProgressBar (`components/dashboard/tasks/DeadlineProgressBar.tsx`)

Real-time countdown progress bar that updates every second:

```tsx
import DeadlineProgressBar from '@/components/dashboard/tasks/DeadlineProgressBar';

<DeadlineProgressBar
  dueDate={task.due_date}
  createdAt={task.created_at}
  status={task.status}
  showLabel={true}
  size="md"
/>
```

**Props:**
- `dueDate` - Task deadline (string or Date)
- `createdAt` - Task creation date (for calculating progress)
- `status` - Task status (not_started, in_progress, completed, cancelled)
- `showLabel` - Show countdown text (default: true)
- `size` - Component size: 'sm' | 'md' | 'lg'

**Visual Indicators:**
- Red: Overdue or not started
- Orange: Urgent (less than 24 hours)
- Yellow: 75% time used
- Cyan: Normal progress

### 3. TaskUpdatesSection (`components/dashboard/tasks/TaskUpdatesSection.tsx`)

Track task progress with notes, comments, and updates:

```tsx
import TaskUpdatesSection from '@/components/dashboard/tasks/TaskUpdatesSection';

<TaskUpdatesSection
  tourId={tourId}
  taskId={taskId}
  onUpdateAdded={(update) => console.log('Update added:', update)}
/>
```

**Features:**
- Add notes and comments
- Track progress updates with percentages
- View status change history
- Filter by update type (all, notes, status, progress)

### 4. TaskAttachments (`components/dashboard/tasks/TaskAttachments.tsx`)

Manage file attachments for tasks:

```tsx
import TaskAttachments from '@/components/dashboard/tasks/TaskAttachments';

<TaskAttachments
  tourId={tourId}
  taskId={taskId}
  canUpload={true}
  onAttachmentAdded={(att) => console.log('Attached:', att)}
/>
```

**Features:**
- Upload documents, images, files (max 100MB each)
- Image preview
- Download files
- Delete attachments
- Track file metadata

### 5. TaskDetailsModal (Updated)

Enhanced modal with all task information and tabs:

```tsx
import TaskDetailsModal from '@/components/dashboard/tasks/TaskDetailsModal';

<TaskDetailsModal
  tourId={tourId}
  taskId={taskId}
  onClose={() => setShowModal(false)}
  onUpdated={(task) => console.log('Updated:', task)}
/>
```

**Tabs:**
- Overview - Basic task info with deadline progress
- Attachments - File management
- Updates - Task history and notes

## Database Schema

### task_attachments table

```sql
- id (primary key)
- tour_task_id (foreign key to tour_tasks)
- uploaded_by_id (foreign key to users)
- original_name (string)
- file_path (string)
- file_type (string - mime type)
- file_size (integer)
- file_extension (string)
- attachment_type (enum: document, image, file)
- timestamps
```

### task_updates table

```sql
- id (primary key)
- tour_task_id (foreign key to tour_tasks)
- updated_by_id (foreign key to users)
- update_type (enum: note, status_change, progress_update, comment)
- content (text)
- progress_percentage (nullable integer)
- previous_status (nullable string)
- new_status (nullable string)
- timestamps
```

## API Endpoints

### Task Management
- `GET /v1/tours/{tourId}/tasks` - List tasks
- `GET /v1/tours/{tourId}/tasks/{taskId}` - Get task details
- `POST /v1/tours/{tourId}/tasks` - Create task
- `PUT /v1/tours/{tourId}/tasks/{taskId}` - Update task
- `DELETE /v1/tours/{tourId}/tasks/{taskId}` - Delete task

### Attachments
- `POST /v1/tours/{tourId}/tasks/{taskId}/attachments` - Upload file
- `GET /v1/tours/{tourId}/tasks/{taskId}/attachments` - List attachments
- `DELETE /v1/tours/{tourId}/tasks/{taskId}/attachments/{attachmentId}` - Delete file

### Updates/Notes
- `POST /v1/tours/{tourId}/tasks/{taskId}/updates` - Add update/note
- `GET /v1/tours/{tourId}/tasks/{taskId}/updates` - Get all updates

## Example Integration

```tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import TaskAddForm from '@/components/dashboard/tasks/TaskAddForm';
import TaskCard from '@/components/dashboard/tasks/TaskCard';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <Button onClick={() => setShowForm(true)}>Add Task</Button>
      </div>

      {/* Tasks Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            {...task}
            tourId={tourId}
            onUpdated={(updated) => {
              setTasks((prev) =>
                prev.map((t) => (t.id === updated.id ? updated : t))
              );
            }}
            onDeleted={(id) => {
              setTasks((prev) => prev.filter((t) => t.id !== id));
            }}
          />
        ))}
      </div>

      {/* Add Task Form */}
      {showForm && (
        <TaskAddForm
          tourId={tourId}
          onClose={() => setShowForm(false)}
          onCreated={(task) => {
            setTasks((prev) => [task, ...prev]);
            setShowForm(false);
          }}
        />
      )}
    </div>
  );
}
```

## Model Methods

### TourTask Model

```php
// Get time remaining until deadline
$task->getTimeRemaining() // Returns DateInterval

// Get deadline progress percentage (time elapsed)
$task->getDeadlineProgressPercentage() // Returns 0-100

// Check if task is overdue
$task->isOverdue() // Returns boolean

// Relationships
$task->attachments() // Has many TaskAttachment
$task->updates() // Has many TaskUpdate
```

### TaskAttachment Model

```php
// Get download URL
$attachment->getDownloadUrl() // Returns string

// Check if is image
$attachment->isImage() // Returns boolean

// Check if is document
$attachment->isDocument() // Returns boolean
```

## Migration

Run the migrations:

```bash
php artisan migrate
```

This creates:
- `task_attachments` table
- `task_updates` table

## Notes

1. **Deadline Calculation**: Progress bar calculates based on time elapsed from task creation to now vs total time available
2. **Status Change Tracking**: Any status change is automatically logged in task_updates
3. **File Storage**: Files are stored in `storage/app/public/task-attachments/{taskId}/`
4. **Real-time Updates**: Countdown timer updates every second
5. **Authorization**: All endpoints require authentication and tour access

## Styling

All components use Tailwind CSS and follow the existing design system:
- Colors: Slate, Cyan, Red, Orange, Yellow, Green
- Border radius: rounded-lg (default)
- Spacing: Standard Tailwind scale

## Future Enhancements

1. Task templates
2. Bulk operations
3. Task dependencies
4. Recurring tasks
5. Task delegation
6. Email notifications
7. Mobile app sync
