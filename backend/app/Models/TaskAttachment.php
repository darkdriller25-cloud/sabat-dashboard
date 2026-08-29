<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskAttachment extends Model
{
    protected $fillable = [
        'tour_task_id',
        'task_update_id',
        'uploaded_by_id',
        'original_name',
        'file_path',
        'file_type',
        'file_size',
        'file_extension',
        'attachment_type',
    ];

    public function taskUpdate(): BelongsTo
    {
        return $this->belongsTo(TaskUpdate::class, 'task_update_id');
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(TourTask::class, 'tour_task_id');
    }

    public function uploadedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by_id');
    }

    /**
     * Get the URL to download the file
     */
    public function getDownloadUrl(): string
    {
        return url("storage/{$this->file_path}");
    }

    /**
     * Check if attachment is an image
     */
    public function isImage(): bool
    {
        return str_starts_with($this->file_type, 'image/');
    }

    /**
     * Check if attachment is a document
     */
    public function isDocument(): bool
    {
        $documentTypes = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];
        return in_array(strtolower($this->file_extension), $documentTypes);
    }
}
