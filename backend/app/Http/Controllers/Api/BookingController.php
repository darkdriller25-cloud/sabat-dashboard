<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Booking;
use Illuminate\Support\Facades\Auth;

class BookingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Booking::orderBy('start_at', 'desc')->get();
        return response()->json(['success' => true, 'data' => $q]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'hotel_id' => 'required|integer|exists:hotels,id',
            'tour_id' => 'nullable|integer|exists:tours,id',
            'start_at' => 'required|date',
            'end_at' => 'nullable|date|after_or_equal:start_at',
        ]);

        $validated['user_id'] = Auth::id();
        $booking = Booking::create($validated);
        return response()->json(['success' => true, 'data' => $booking], 201);
    }
}
