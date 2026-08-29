<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $fillable = ['hotel_id','user_id','tour_id','start_at','end_at','status'];
    protected $casts = ['start_at' => 'datetime', 'end_at' => 'datetime'];
}
