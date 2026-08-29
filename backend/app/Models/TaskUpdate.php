<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskUpdate extends Model
{
    protected $fillable = [
        'tour_task_id',
        'updated_by_id',
        'update_type',
        'content',
        'progress_percentage',
        'previous_status',
        'new_status',
    ];

    public function task(): BelongsTo
    {
        return $this->belongsTo(TourTask::class, 'tour_task_id');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by_id');
    }

    public function attachments()
    {
        return $this->hasMany(\App\Models\TaskAttachment::class, 'task_update_id');
    }

    /**
     * Get all notes and comments for a task
     */
    public function scopeNotes($query)
    {
        return $query->whereIn('update_type', ['note', 'comment']);
    }

    /**
     * Get status changes only
     */
    public function scopeStatusChanges($query)
    {
        return $query->where('update_type', 'status_change');
    }

    /**
     * Get progress updates only
     */
    public function scopeProgressUpdates($query)
    {
        return $query->where('update_type', 'progress_update');
    }
}
