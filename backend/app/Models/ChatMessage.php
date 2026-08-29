<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChatMessage extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'tour_id',
        'sender_id',
        'message',
        'attachment_url',
        'chat_room_id',
        'mentions',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'mentions' => 'array',
    ];

    public function tour(): BelongsTo
    {
        return $this->belongsTo(Tour::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    protected static function booted()
    {
        static::created(function ($message) {
            try {
                $tour = $message->tour;
                if ($tour) {
                    \App\Models\TourActivityLog::create([
                        'tour_id' => $tour->id,
                        'user_id' => $message->sender_id,
                        'action' => 'message',
                        'description' => 'Message: ' . (strval($message->message) ?? ''),
                        'model_type' => 'chat_message',
                        'model_id' => $message->id,
                        'created_at' => now(),
                    ]);
                    // Create a notification for the tour creator if they're not the sender
                    try {
                        $creatorId = $tour->created_by ?? null;
                        if ($creatorId && $creatorId !== $message->sender_id) {
                            \App\Models\Notification::create([
                                'user_id' => $creatorId,
                                'actor_id' => $message->sender_id,
                                'type' => 'tour_message',
                                'data' => json_encode([ 'tour_id' => $tour->id, 'message' => $message->message ]),
                                'read' => false,
                                'created_at' => now(),
                            ]);
                        }
                    } catch (\Throwable $e) {
                        logger()->error('Failed to create notification for chat message: ' . $e->getMessage());
                    }
                }
            } catch (\Throwable $e) {
                // Log and ignore to avoid breaking message creation
                logger()->error('Failed to record activity for chat message: ' . $e->getMessage());
            }
        });
    }
}
