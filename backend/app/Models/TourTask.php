<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TourTask extends Model
{
    protected $fillable = [
        'tour_id',
        'assigned_by_id',
        'assigned_to_id',
        'title',
        'description',
        'category',
        'priority',
        'status',
        'due_date',
        'progress_percentage',
    ];

    protected $casts = [
        'due_date' => 'datetime',
    ];

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by_id');
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to_id');
    }

    public function assignedUsers()
    {
        return $this->belongsToMany(User::class, 'task_user', 'tour_task_id', 'user_id')->withTimestamps();
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(TaskAttachment::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(TaskUpdate::class);
    }

    /**
     * Get time remaining until due date
     */
    public function getTimeRemaining(): ?\DateInterval
    {
        if (!$this->due_date) {
            return null;
        }

        $now = now();
        if ($now > $this->due_date) {
            return null;
        }

        return $this->due_date->diff($now);
    }

    /**
     * Calculate percentage of time used
     */
    public function getDeadlineProgressPercentage(): int
    {
        if (!$this->due_date || !$this->created_at) {
            return 0;
        }

        $totalTime = $this->due_date->getTimestamp() - $this->created_at->getTimestamp();
        $elapsedTime = now()->getTimestamp() - $this->created_at->getTimestamp();

        if ($totalTime <= 0) {
            return 0;
        }

        $percentage = ($elapsedTime / $totalTime) * 100;
        return min((int)$percentage, 100);
    }

    /**
     * Check if task is overdue
     */
    public function isOverdue(): bool
    {
        return $this->due_date && now() > $this->due_date && $this->status !== 'completed';
    }

    public function scopePending($query)
    {
        return $query->where('status', '!=', 'completed')->where('status', '!=', 'cancelled');
    }

    public function scopeOverdue($query)
    {
        return $query->where('due_date', '<', now())->where('status', '!=', 'completed');
    }
}
