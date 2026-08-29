<?php

namespace App\Http\Controllers\Api;

use App\Models\TourTask;
use App\Models\TaskAttachment;
use App\Models\TaskUpdate;
use App\Models\TourActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class TourTaskController extends Controller
{
    private function findTour($id)
    {
        $query = \App\Models\Tour::query();

        if (Schema::hasColumn('tours', 'slug')) {
            $query->where('slug', $id)->orWhere('id', $id);
        } else {
            $query->where('id', $id);
        }

        return $query->first();
    }

    public function index(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $tasks = TourTask::where('tour_id', $tour->id)
            ->with('assignedBy', 'assignedUsers', 'attachments', 'updates')
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $tasks->items(),
        ]);
    }

    public function show(Request $request, $tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)
            ->with('assignedBy', 'assignedUsers', 'attachments.uploadedBy', 'updates.updatedBy')
            ->find($taskId);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $task,
        ]);
    }

    public function store(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $user = Auth::user();
        if ($user->account_type === 'employee' || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'category' => 'required|in:verification,documentation,logistics,health_safety,other',
            'priority' => 'required|in:low,medium,high',
            'assigned_to_ids' => 'nullable|array',
            'assigned_to_ids.*' => 'integer|exists:users,id',
            'assigned_to_id' => 'nullable|exists:users,id',
            'due_date' => 'nullable|date',
        ]);

        $validated['tour_id'] = $tour->id;
        $validated['assigned_by_id'] = Auth::id();
        $validated['status'] = 'not_started';

        $task = TourTask::create($validated);

        if (!empty($validated['assigned_to_ids'])) {
            $task->assignedUsers()->sync($validated['assigned_to_ids']);
            $task->assigned_to_id = $validated['assigned_to_ids'][0] ?? null;
            $task->save();
        } elseif (!empty($validated['assigned_to_id'])) {
            $task->assignedUsers()->sync([$validated['assigned_to_id']]);
            $task->assigned_to_id = $validated['assigned_to_id'];
            $task->save();
        }

        $task->load('assignedBy', 'assignedUsers');

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'task_created',
            'Task created: ' . $task->title,
            'tour_task',
            $task->id
        );

        return response()->json([
            'success' => true,
            'data' => $task,
            'message' => 'Task created successfully'
        ], 201);
    }

    public function update(Request $request, $tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $tour = $task->tour;
        if (!$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $originalAssignedUsers = $task->assignedUsers()->pluck('users.id')->sort()->values()->all();

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|nullable|string',
            'category' => 'sometimes|in:verification,documentation,logistics,health_safety,other',
            'priority' => 'sometimes|in:low,medium,high',
            'status' => 'sometimes|in:not_started,in_progress,completed,cancelled',
            'progress_percentage' => 'sometimes|integer|min:0|max:100',
            'assigned_to_ids' => 'sometimes|array',
            'assigned_to_ids.*' => 'integer|exists:users,id',
            'assigned_to_id' => 'sometimes|nullable|exists:users,id',
            'due_date' => 'sometimes|nullable|date',
        ]);

        $previousStatus = $task->status;

        if (isset($validated['assigned_to_ids'])) {
            $task->assignedUsers()->sync($validated['assigned_to_ids']);
            $validated['assigned_to_id'] = $validated['assigned_to_ids'][0] ?? null;
        } elseif (isset($validated['assigned_to_id'])) {
            $task->assignedUsers()->sync([$validated['assigned_to_id']]);
        }

        $task->update($validated);
        $task->load('assignedBy', 'assignedUsers');

        $updatedAssignedUsers = $task->assignedUsers()->pluck('users.id')->sort()->values()->all();
        $assignmentChanged = $originalAssignedUsers !== $updatedAssignedUsers;

        $changes = [];
        if ($task->wasChanged()) {
            foreach ($task->getChanges() as $field => $value) {
                if ($field !== 'updated_at') {
                    $changes[] = ucfirst(str_replace('_', ' ', $field)) . ' changed';
                }
            }
        }
        if ($assignmentChanged) {
            $changes[] = 'Assigned users changed';
        }

        if (!empty($changes)) {
            TourActivityLog::log(
                $tour->id,
                Auth::id(),
                'task_updated',
                'Task updated: ' . implode('; ', $changes),
                'tour_task',
                $task->id
            );
        }

        // Create status change log if status was updated
        if (isset($validated['status']) && $validated['status'] !== $previousStatus) {
            TaskUpdate::create([
                'tour_task_id' => $task->id,
                'updated_by_id' => Auth::id(),
                'update_type' => 'status_change',
                'content' => "Task status changed from {$previousStatus} to {$validated['status']}",
                'previous_status' => $previousStatus,
                'new_status' => $validated['status'],
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => $task,
            'message' => 'Task updated successfully'
        ]);
    }

    public function destroy($tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $tour = $task->tour;
        if ($tour->created_by !== Auth::id() && Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'task_deleted',
            'Task deleted: ' . $task->title,
            'tour_task',
            $task->id
        );

        $task->delete();

        return response()->json([
            'success' => true,
            'message' => 'Task deleted successfully'
        ]);
    }

    /**
     * Upload attachment to a task
     */
    public function uploadAttachment(Request $request, $tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);
        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $validated = $request->validate([
            'file' => 'required|file|max:102400', // 100MB max
        ]);

        $file = $validated['file'];
        $originalName = $file->getClientOriginalName();
        $extension = $file->getClientOriginalExtension();
        $mimeType = $file->getMimeType();

        // Determine attachment type
        $attachmentType = 'file';
        if (str_starts_with($mimeType, 'image/')) {
            $attachmentType = 'image';
        } elseif (in_array($extension, ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'])) {
            $attachmentType = 'document';
        }

        // Store file
        $filePath = $file->store("task-attachments/{$task->id}", 'public');

        // Create attachment record
        $attachmentData = [
            'tour_task_id' => $task->id,
            'uploaded_by_id' => Auth::id(),
            'original_name' => $originalName,
            'file_path' => $filePath,
            'file_type' => $mimeType,
            'file_size' => $file->getSize(),
            'file_extension' => $extension,
            'attachment_type' => $attachmentType,
        ];

        // if request includes task_update_id, store association
        if ($request->input('task_update_id')) {
            $attachmentData['task_update_id'] = intval($request->input('task_update_id'));
        }

        $attachment = TaskAttachment::create($attachmentData);

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'task_attachment_added',
            'Attachment uploaded for task ' . $task->title . ': ' . $originalName,
            'task_attachment',
            $attachment->id
        );

        return response()->json([
            'success' => true,
            'data' => $attachment,
            'message' => 'File uploaded successfully'
        ], 201);
    }

    /**
     * Get task attachments
     */
    public function getAttachments($tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);
        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $attachments = $task->attachments()->with('uploadedBy')->get();

        return response()->json([
            'success' => true,
            'data' => $attachments,
        ]);
    }

    /**
     * Delete attachment
     */
    public function deleteAttachment($tourId, $taskId, $attachmentId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);
        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $attachment = TaskAttachment::where('tour_task_id', $task->id)->find($attachmentId);
        if (!$attachment) {
            return response()->json(['error' => 'Attachment not found'], 404);
        }

        // Delete file
        if (Storage::disk('public')->exists($attachment->file_path)) {
            Storage::disk('public')->delete($attachment->file_path);
        }

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'task_attachment_removed',
            'Attachment removed from task ' . $task->title . ': ' . $attachment->original_name,
            'task_attachment',
            $attachment->id
        );

        $attachment->delete();

        return response()->json([
            'success' => true,
            'message' => 'Attachment deleted successfully'
        ]);
    }

    /**
     * Add update/note to task
     */
    public function addUpdate(Request $request, $tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);
        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $validated = $request->validate([
            'update_type' => 'required|in:note,comment,progress_update',
            'content' => 'required|string',
            'progress_percentage' => 'sometimes|nullable|integer|min:0|max:100',
            'files.*' => 'sometimes|file|max:102400', // max 100MB per file
        ]);

        $validated['tour_task_id'] = $task->id;
        $validated['updated_by_id'] = Auth::id();

        $update = TaskUpdate::create($validated);

        $description = match ($validated['update_type']) {
            'note' => 'Note added to task ' . $task->title . ': ' . mb_substr($validated['content'], 0, 120),
            'comment' => 'Comment added to task ' . $task->title . ': ' . mb_substr($validated['content'], 0, 120),
            'progress_update' => 'Progress updated for task ' . $task->title . ' to ' . ($validated['progress_percentage'] ?? 'N/A') . '%',
            default => 'Update added to task ' . $task->title,
        };

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'task_update',
            $description,
            'task_update',
            $update->id
        );

        // If it's a progress update, also update the task's progress
        if ($validated['update_type'] === 'progress_update' && isset($validated['progress_percentage'])) {
            $task->update(['progress_percentage' => $validated['progress_percentage']]);
        }

        // Handle any attached files uploaded as part of this update
        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $file) {
                $originalName = $file->getClientOriginalName();
                $extension = $file->getClientOriginalExtension();
                $mimeType = $file->getMimeType();

                $attachmentType = 'file';
                if (str_starts_with($mimeType, 'image/')) {
                    $attachmentType = 'image';
                } elseif (in_array($extension, ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'])) {
                    $attachmentType = 'document';
                }

                $filePath = $file->store("task-attachments/{$task->id}", 'public');

                TaskAttachment::create([
                    'tour_task_id' => $task->id,
                    'task_update_id' => $update->id,
                    'uploaded_by_id' => Auth::id(),
                    'original_name' => $originalName,
                    'file_path' => $filePath,
                    'file_type' => $mimeType,
                    'file_size' => $file->getSize(),
                    'file_extension' => $extension,
                    'attachment_type' => $attachmentType,
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'data' => $update->load('updatedBy'),
            'message' => 'Update added successfully'
        ], 201);
    }

    /**
     * Get task updates and notes
     */
    public function getUpdates($tourId, $taskId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $task = TourTask::where('tour_id', $tour->id)->find($taskId);
        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        $updates = $task->updates()
            ->with('updatedBy', 'attachments')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $updates,
        ]);
    }
}
