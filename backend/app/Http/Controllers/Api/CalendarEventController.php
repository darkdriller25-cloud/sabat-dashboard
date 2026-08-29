<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\CalendarEvent;
use Illuminate\Support\Facades\Auth;

class CalendarEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Optionally filter by date range
        $query = CalendarEvent::orderBy('start_at', 'asc');
        if ($request->has('start') && $request->has('end')) {
            $query->whereBetween('start_at', [$request->get('start'), $request->get('end')]);
        }
        $events = $query->get();
        return response()->json(['success' => true, 'data' => $events]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'required|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
            'all_day' => 'boolean',
            'tour_id' => 'nullable|integer|exists:tours,id',
        ]);

        $validated['created_by'] = Auth::id();

        $event = CalendarEvent::create($validated);

        return response()->json(['success' => true, 'data' => $event], 201);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $event = CalendarEvent::find($id);
        if (!$event) return response()->json(['error' => 'Not found'], 404);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'start_at' => 'sometimes|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
            'all_day' => 'boolean',
            'tour_id' => 'nullable|integer|exists:tours,id',
        ]);

        $event->update($validated);

        return response()->json(['success' => true, 'data' => $event]);
    }

    public function destroy($id): JsonResponse
    {
        $event = CalendarEvent::find($id);
        if (!$event) return response()->json(['error' => 'Not found'], 404);
        $event->delete();
        return response()->json(['success' => true]);
    }
}
