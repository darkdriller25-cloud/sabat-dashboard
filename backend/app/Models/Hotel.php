<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\AsArrayObject;
use Illuminate\Database\Eloquent\Model;

class Hotel extends Model
{
    protected $fillable = [
        'name',
        'location',
        'city',
        'country',
        'hotel_type',
        'address',
        'phone',
        'email',
        'description',
        'rooms',
        'star_rating',
        'breakfast_included',
        'smoking_rooms',
        'room_types',
        'plans',
        'bed_types',
        'cuisines',
        'features',
        'prices',
        'photos',
        'currency',
    ];

    protected $casts = [
        'room_types' => 'array',
        'plans' => 'array',
        'bed_types' => 'array',
        'cuisines' => 'array',
        'features' => 'array',
        'photos' => 'array',
        'prices' => 'array',
        'breakfast_included' => 'boolean',
        'smoking_rooms' => 'boolean',
        'star_rating' => 'integer',
    ];
}
