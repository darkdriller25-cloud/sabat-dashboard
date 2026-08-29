<?php

namespace App\Models;

use App\Models\Tour;
use App\Models\TourTask;
// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'phone',
        'position',
        'group_name',
        'agency_id',
        'photo_path',
        'about',
        'account_type',
        'status',
        'status_color',
        'verification_code',
        'verification_code_expires_at',
        'password_reset_code',
        'password_reset_code_expires_at',
        'email_verified_at',
    ];

    protected $appends = [
        'photo_url',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'verification_code_expires_at' => 'datetime',
            'password_reset_code_expires_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function getPhotoUrlAttribute()
    {
        if (!$this->photo_path) {
            return null;
        }

        return asset('storage/' . $this->photo_path);
    }

    public function agency()
    {
        return $this->belongsTo(Agency::class);
    }

    public function permissions()
    {
        return $this->hasMany(UserPermission::class);
    }

    public function tourEmployeeAssignments()
    {
        return $this->hasMany(TourEmployee::class);
    }

    public function tourAssignments()
    {
        return $this->hasMany(TourEmployee::class);
    }

    public function toursCreated()
    {
        return $this->hasMany(Tour::class, 'created_by');
    }

    public function chatMessages()
    {
        return $this->hasMany(ChatMessage::class, 'sender_id');
    }

    public function assignedTasks()
    {
        return $this->hasMany(TourTask::class, 'assigned_to_id');
    }

    public function collaborativeTasks()
    {
        return $this->belongsToMany(TourTask::class, 'task_user', 'user_id', 'tour_task_id')->withTimestamps();
    }

    public function canViewTour(Tour $tour): bool
    {
        return $tour->canUserAccess($this->id);
    }

    public function hasPermission($permissionName): bool
    {
        return $this->permissions()
            ->where('permission_name', $permissionName)
            ->exists();
    }

    public function grantPermission($permissionName)
    {
        return UserPermission::firstOrCreate([
            'user_id' => $this->id,
            'permission_name' => $permissionName,
        ]);
    }

    public function revokePermission($permissionName)
    {
        return $this->permissions()
            ->where('permission_name', $permissionName)
            ->delete();
    }

    public function scopeActive()
    {
        return $this->where('status', 'active');
    }

    public function scopeSabatAdmins()
    {
        return $this->where('account_type', 'sabat_admin');
    }

    public function scopeAgencyAdmins()
    {
        return $this->where('account_type', 'agency_admin');
    }

    public function scopeEmployees()
    {
        return $this->where('account_type', 'employee');
    }

    public static function generateUniqueUsername(string $name): string
    {
        $base = Str::slug($name, '_') ?: 'user';
        $username = $base;
        $suffix = 1;

        while (self::where('username', $username)->exists()) {
            $username = $base . '_' . $suffix;
            $suffix++;
        }

        return $username;
    }

    protected static function booted(): void
    {
        static::creating(function (self $user) {
            if (empty($user->username)) {
                $fallbackName = $user->name ?: ($user->email ?: 'user');
                $user->username = self::generateUniqueUsername($fallbackName);
            }
        });
    }
}
