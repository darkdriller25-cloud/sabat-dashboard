<?php

namespace App\Http\Controllers\Api;

use App\Models\TourEmployee;
use App\Models\TourActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;

class TourEmployeeController extends Controller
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

        $employees = TourEmployee::where('tour_id', $tour->id)->with(['user', 'hotel'])->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $employees->items(),
        ]);
    }

    public function store(Request $request, $tourId): JsonResponse
    {
        $tour = $this->findTour($tourId);

        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $user = Auth::user();
        if ($user->account_type !== 'sabat_admin' && !($user->account_type === 'agency_admin' && $user->agency_id === $tour->agency_id)) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'status' => 'sometimes|in:registered,in_transit,at_hotel,at_venue,completed',
            'hotel_id' => 'sometimes|nullable|integer|exists:hotels,id',
        ]);

        $validated['tour_id'] = $tour->id;

        $tourEmployee = TourEmployee::create($validated);

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'employee_added',
            'Employee added to tour: user_id ' . $tourEmployee->user_id,
            'tour_employee',
            $tourEmployee->id
        );

        return response()->json([
            'success' => true,
            'data' => $tourEmployee,
            'message' => 'Employee added to tour'
        ], 201);
    }

    public function update(Request $request, $tourId, $employeeId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $tourEmployee = TourEmployee::where('tour_id', $tour->id)->find($employeeId);

        if (!$tourEmployee) {
            return response()->json(['error' => 'Tour employee not found'], 404);
        }

        $tour = $tourEmployee->tour;
        if (!$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'status' => 'sometimes|in:registered,in_transit,at_hotel,at_venue,completed',
            'current_location' => 'sometimes|nullable|string',
            'room_number' => 'sometimes|nullable|string',
            'hotel_id' => 'sometimes|nullable|integer|exists:hotels,id',
            'check_in_date' => 'sometimes|nullable|date',
            'check_out_date' => 'sometimes|nullable|date',
            'room_type' => 'sometimes|nullable|string|max:255',
            'reservation_status' => 'sometimes|nullable|string|max:255',
            'invoice_url' => 'sometimes|nullable|string|max:2048',
            'emergency_contact_name' => 'sometimes|nullable|string',
            'emergency_contact_phone' => 'sometimes|nullable|string',
        ]);

        $tourEmployee->update($validated);

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'employee_updated',
            'Employee assignment updated for user_id ' . $tourEmployee->user_id,
            'tour_employee',
            $tourEmployee->id
        );

        return response()->json([
            'success' => true,
            'data' => $tourEmployee,
            'message' => 'Employee updated successfully'
        ]);
    }

    public function destroy($tourId, $employeeId): JsonResponse
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $tourEmployee = TourEmployee::where('tour_id', $tour->id)->find($employeeId);

        if (!$tourEmployee) {
            return response()->json(['error' => 'Tour employee not found'], 404);
        }

        $tour = $tourEmployee->tour;
        if (!$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'employee_removed',
            'Employee removed from tour: user_id ' . $tourEmployee->user_id,
            'tour_employee',
            $tourEmployee->id
        );

        $tourEmployee->delete();

        return response()->json([
            'success' => true,
            'message' => 'Employee removed from tour'
        ]);
    }
}
