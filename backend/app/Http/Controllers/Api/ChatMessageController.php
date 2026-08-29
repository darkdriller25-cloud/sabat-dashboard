<?php

namespace App\Http\Controllers\Api;

use App\Models\ChatMessage;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;

class ChatMessageController extends Controller
{
    private function findTour($id)
    {
        $query = \App\Models\Tour::query();

        if (Schema::hasColumn('tours', 'slug')) {
            $query->where('slug', $id)->orWhere('id', $id);
        } else {
            $query->where('id', $id);
        }

        return $query->first();
    }

    public function index(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $query = ChatMessage::where('tour_id', $tour->id)->with('sender');
        $roomId = $request->query('room_id') ?? $request->input('room_id');
        if ($roomId) {
            $query->where('chat_room_id', $roomId);
        }

        $messages = $query->orderBy('created_at', 'desc')->paginate(50);

        $items = array_map(function ($m) {
            $mArr = $m->toArray();
            $mArr['room_id'] = $mArr['chat_room_id'] ?? null;
            return $mArr;
        }, $messages->items());

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    public function store(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'message' => 'required|string|max:1000',
            'attachment_url' => 'nullable|string|url',
            'chat_room_id' => 'nullable|integer',
            'room_id' => 'nullable|integer',
        ]);

        // support both frontend 'room_id' and 'chat_room_id'
        if (empty($validated['chat_room_id']) && !empty($validated['room_id'])) {
            $validated['chat_room_id'] = $validated['room_id'];
        }

        $validated['tour_id'] = $tour->id;
        $validated['sender_id'] = Auth::id();
        $validated['created_at'] = now();

        // If chat_room_id provided, ensure room exists and user is a member when room is private
        if (!empty($validated['chat_room_id'])) {
            $room = \App\Models\ChatRoom::find($validated['chat_room_id']);
            if (!$room || $room->tour_id !== $tour->id) {
                return response()->json(['error' => 'Invalid room'], 400);
            }
            if ($room->is_private) {
                $isMember = $room->members()->where('user_id', Auth::id())->exists();
                if (!$isMember) {
                    return response()->json(['error' => 'Unauthorized for private room'], 403);
                }
            }
        }

        $message = ChatMessage::create($validated);

        $mArr = $message->toArray();
        $mArr['room_id'] = $mArr['chat_room_id'] ?? null;

        return response()->json([
            'success' => true,
            'data' => $mArr,
            'message' => 'Message sent successfully'
        ], 201);
    }
}
