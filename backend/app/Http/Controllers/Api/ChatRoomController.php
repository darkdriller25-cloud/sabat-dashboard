<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;

class ChatRoomController extends Controller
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

        $rooms = \App\Models\ChatRoom::with('members')->where('tour_id', $tour->id)->orderBy('created_at', 'desc')->get();

        return response()->json([ 'success' => true, 'data' => $rooms ]);
    }

    public function store(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:50',
            'is_private' => 'nullable|boolean',
        ]);

        $validated['tour_id'] = $tour->id;
        $validated['created_by'] = Auth::id();

        $room = \App\Models\ChatRoom::create($validated);

        // Add creator as member
        try {
            $room->members()->attach(Auth::id());
        } catch (\Throwable $e) {
            // ignore
        }

        return response()->json([ 'success' => true, 'data' => $room ], 201);
    }

    public function show(Request $request, $tourId, $roomId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $room = \App\Models\ChatRoom::with('members')->find($roomId);
        if (!$room || $room->tour_id !== $tour->id) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json([ 'success' => true, 'data' => $room ]);
    }

    public function update(Request $request, $tourId, $roomId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $room = \App\Models\ChatRoom::find($roomId);
        if (!$room || $room->tour_id !== $tour->id) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $validated = $request->validate([
            'name' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:50',
            'is_private' => 'nullable|boolean',
        ]);

        $room->update($validated);

        return response()->json([ 'success' => true, 'data' => $room ]);
    }

    public function destroy(Request $request, $tourId, $roomId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $room = \App\Models\ChatRoom::find($roomId);
        if (!$room || $room->tour_id !== $tour->id) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $room->delete();

        return response()->json([ 'success' => true ]);
    }

    public function addMember(Request $request, $tourId, $roomId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $room = \App\Models\ChatRoom::find($roomId);
        if (!$room || $room->tour_id !== $tour->id) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $validated = $request->validate(['user_id' => 'required|integer']);
        $userId = $validated['user_id'];

        try {
            $room->members()->attach($userId);
        } catch (\Throwable $e) {
            // ignore unique constraint
        }

        return response()->json([ 'success' => true ]);
    }

    public function removeMember(Request $request, $tourId, $roomId, $userId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $room = \App\Models\ChatRoom::find($roomId);
        if (!$room || $room->tour_id !== $tour->id) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $room->members()->detach((int)$userId);

        return response()->json([ 'success' => true ]);
    }

    public function createPrivateRoom(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour || !$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate(['user_id' => 'required|integer']);
        $otherId = (int)$validated['user_id'];
        $me = Auth::id();

        // Find existing private 1:1 room between the two users
        $existing = \App\Models\ChatRoom::where('tour_id', $tour->id)
            ->where('is_private', true)
            ->whereHas('members', function ($q) use ($me) { $q->where('user_id', $me); })
            ->whereHas('members', function ($q) use ($otherId) { $q->where('user_id', $otherId); })
            ->first();

        if ($existing) {
            return response()->json(['success' => true, 'data' => $existing]);
        }

        $userA = \App\Models\User::find($me);
        $userB = \App\Models\User::find($otherId);
        $name = ($userA->name ?? 'User') . ' ↔ ' . ($userB->name ?? 'User');

        $room = \App\Models\ChatRoom::create([
            'tour_id' => $tour->id,
            'name' => $name,
            'is_private' => true,
            'created_by' => $me,
        ]);

        $room->members()->attach([$me, $otherId]);

        return response()->json(['success' => true, 'data' => $room], 201);
    }
}
