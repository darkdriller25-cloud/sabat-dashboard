<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TourEmployee extends Model
{
    protected $fillable = [
        'tour_id',
        'user_id',
        'status',
        'current_location',
        'room_number',
        'hotel_id',
        'check_in_date',
        'check_out_date',
        'room_type',
        'reservation_status',
        'invoice_url',
        'tasks_assigned',
        'tasks_completed',
        'emergency_contact_name',
        'emergency_contact_phone',
    ];

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function hotel(): BelongsTo
    {
        return $this->belongsTo(Hotel::class);
    }

    public function scopeActive()
    {
        return $this->whereIn('status', ['in_transit', 'at_hotel', 'at_venue']);
    }
}
