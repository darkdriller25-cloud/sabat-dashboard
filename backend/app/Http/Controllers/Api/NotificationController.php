<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Notification;
use Illuminate\Support\Facades\Auth;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $items = Notification::where('user_id', $user->id)->orderBy('created_at', 'desc')->get();
        return response()->json(['success' => true, 'data' => $items]);
    }

    public function markRead($id): JsonResponse
    {
        $user = Auth::user();
        $n = Notification::where('id', $id)->where('user_id', $user->id)->first();
        if (!$n) return response()->json(['error' => 'Not found'], 404);
        $n->update(['read' => true]);
        return response()->json(['success' => true, 'data' => $n]);
    }
}
