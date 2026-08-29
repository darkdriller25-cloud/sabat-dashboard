<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class Agency extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'email',
        'phone',
        'address',
        'city',
        'country',
        'contact_person',
        'subscription_status',
        'subscription_start',
        'subscription_end',
        'logo_path',
    ];

    protected $casts = [
        'subscription_start' => 'datetime',
        'subscription_end' => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function (Agency $agency) {
            if (Schema::hasColumn('agencies', 'slug')) {
                $agency->slug = $agency->makeSlug($agency->name);
            }
        });

        static::updating(function (Agency $agency) {
            if (Schema::hasColumn('agencies', 'slug') && $agency->isDirty('name')) {
                $agency->slug = $agency->makeSlug($agency->name);
            }
        });
    }

    public function makeSlug(string $name): string
    {
        $slug = Str::slug($name) ?: 'agency';

        if (!Schema::hasColumn('agencies', 'slug')) {
            return $slug;
        }

        $original = $slug;
        $counter = 1;

        while (static::where('slug', $slug)
            ->when($this->id, fn ($query) => $query->where('id', '!=', $this->id))
            ->exists()) {
            $slug = $original . '-' . $counter++;
        }

        return $slug;
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function tours(): HasMany
    {
        return $this->hasMany(Tour::class);
    }

    public function tourRequests(): HasMany
    {
        return $this->hasMany(TourRequest::class);
    }

    public function scopeActive()
    {
        return $this->where('subscription_status', 'active');
    }
}
