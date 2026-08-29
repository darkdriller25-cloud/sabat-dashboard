<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use App\Models\Hotel;

class Tour extends Model
{
    protected $fillable = [
        'agency_id',
        'created_by',
        'name',
        'slug',
        'description',
        'itinerary',
        'location',
        'destination_country',
        'start_date',
        'end_date',
        'budget',
        'currency',
        'total_spent',
        'employee_count',
        'hotel_id',
        'status',
        'routes',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'budget' => 'decimal:2',
        'total_spent' => 'decimal:2',
        'routes' => 'array',
    ];

    protected static function booted()
    {
        static::creating(function (Tour $tour) {
            $tour->slug = $tour->makeSlug($tour->name);
        });

        static::updating(function (Tour $tour) {
            if ($tour->isDirty('name')) {
                $tour->slug = $tour->makeSlug($tour->name);
            }
        });
    }

    public function makeSlug(string $name): string
    {
        $slug = Str::slug($name) ?: 'tour';
        $original = $slug;
        $counter = 1;

        while (static::where('slug', $slug)
            ->when($this->id, fn ($query) => $query->where('id', '!=', $this->id))
            ->exists()) {
            $slug = $original . '-' . $counter++;
        }

        return $slug;
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function hotel(): BelongsTo
    {
        return $this->belongsTo(Hotel::class);
    }

    public function employees(): HasMany
    {
        return $this->hasMany(TourEmployee::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(TourTask::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(TourActivityLog::class);
    }

    public function chatMessages(): HasMany
    {
        return $this->hasMany(ChatMessage::class);
    }

    public function scopeActive()
    {
        return $this->where('status', 'active');
    }

    public function scopeByAgency($query, $agencyId)
    {
        return $query->where('agency_id', $agencyId);
    }

    public function scopeByEmployee($query, $userId)
    {
        return $query->whereHas('employees', function ($q) use ($userId) {
            $q->where('user_id', $userId);
        });
    }

    public function getProgressPercentage(): int
    {
        $totalTasks = $this->tasks()->count();
        if ($totalTasks === 0) {
            return 0;
        }
        $completedTasks = $this->tasks()->where('status', 'completed')->count();
        return (int) (($completedTasks / $totalTasks) * 100);
    }

    public function canUserAccess($userId): bool
    {
        $user = User::find($userId);
        if (!$user) {
            return false;
        }

        if ($user->account_type === 'sabat_admin') {
            return true;
        }

        if ($user->account_type === 'agency_admin' && $user->agency_id === $this->agency_id) {
            return true;
        }

        if ($user->account_type === 'employee') {
            return $this->employees()->where('user_id', $userId)->exists();
        }

        return false;
    }
}
