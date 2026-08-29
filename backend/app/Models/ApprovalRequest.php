<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApprovalRequest extends Model
{
    protected $fillable = [
        'type',
        'ref_id',
        'requested_by_user_id',
        'status',
        'notes',
    ];

    public function requester()
    {
        return $this->belongsTo(User::class, 'requested_by_user_id');
    }
}
