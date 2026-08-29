<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Schema;

class TourActivityLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'tour_id',
        'user_id',
        'action',
        'description',
        'model_type',
        'model_id',
        'data',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'data' => 'array',
    ];

    public static function log(int $tourId, ?int $userId, string $action, string $description, ?string $modelType = null, ?int $modelId = null, array $data = [])
    {
        $payload = [
            'tour_id' => $tourId,
            'user_id' => $userId,
            'action' => $action,
            'description' => $description,
            'model_type' => $modelType,
            'model_id' => $modelId,
            'created_at' => now(),
        ];

        if (Schema::hasColumn('tour_activity_logs', 'data')) {
            $payload['data'] = $data;
        }

        return static::create($payload);
    }

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
