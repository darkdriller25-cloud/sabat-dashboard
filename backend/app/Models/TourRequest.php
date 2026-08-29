<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TourRequest extends Model
{
    protected $fillable = [
        'agency_id',
        'requested_by_id',
        'title',
        'description',
        'budget',
        'expected_date',
        'status',
        'rejection_reason',
    ];

    protected $casts = [
        'expected_date' => 'datetime',
        'budget' => 'decimal:2',
    ];

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by_id');
    }

    public function scopePending()
    {
        return $this->where('status', 'pending');
    }

    public function scopeApproved()
    {
        return $this->where('status', 'approved');
    }
}
