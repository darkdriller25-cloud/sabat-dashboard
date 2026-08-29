<?php

namespace App\Http\Controllers\Api;

use App\Models\Tour;
use App\Models\Agency;
use App\Models\ApprovalRequest;
use App\Models\TourActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class TourController extends Controller
{
    private function findTour(string $id)
    {
        $query = Tour::query();

        if (Schema::hasColumn('tours', 'slug')) {
            $query->where('slug', $id)->orWhere('id', $id);
        } else {
            $query->where('id', $id);
        }

        return $query->first();
    }
    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();
        $query = Tour::with(['agency', 'creator', 'employees.user']);
        $agencyId = $request->query('agency_id');

        if ($user->account_type === 'sabat_admin') {
            if ($agencyId) {
                $query->where('agency_id', $agencyId);
            }
            $tours = $query->paginate(15);
        } elseif ($user->account_type === 'agency_admin') {
            $query->where('agency_id', $user->agency_id);
            $tours = $query->paginate(15);
        } elseif ($user->account_type === 'employee') {
            // Employees see only tours they're assigned to
            $tours = $query->whereHas('employees', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            })->paginate(15);
        } else {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $tours->items(),
            'pagination' => [
                'total' => $tours->total(),
                'per_page' => $tours->perPage(),
                'current_page' => $tours->currentPage(),
                'last_page' => $tours->lastPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = Auth::user();

        // Allow sabat_admin to create for any agency, agency_admin only for their agency
        if ($user->account_type !== 'sabat_admin' && $user->account_type !== 'agency_admin') {
            return response()->json(['error' => 'Only Sabat admins or Agency admins can create tours'], 403);
        }
        $validated = $request->validate([
            'agency_id' => 'required|exists:agencies,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'itinerary' => 'nullable|string',
            'location' => 'required|string|max:255',
            'destination_country' => 'required|string|max:255',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'budget' => 'required|numeric|min:0',
            'currency' => 'required|string|size:3',
            'status' => 'in:draft,pending_approval,approved,active,completed,cancelled',
        ]);

        $validated['created_by'] = $user->id;

        // If agency_admin, enforce agency_id to their agency and default status to pending_approval
        if ($user->account_type === 'agency_admin') {
            $validated['agency_id'] = $user->agency_id;
            if (empty($validated['status'])) {
                $validated['status'] = 'pending_approval';
            }
        }

        // If sabat_admin and no status provided default to active
        if ($user->account_type === 'sabat_admin' && empty($validated['status'])) {
            $validated['status'] = 'active';
        }

        if (empty($validated['currency'])) {
            $validated['currency'] = 'USD';
        }

        $tour = Tour::create($validated);

        TourActivityLog::log(
            $tour->id,
            $user->id,
            'tour_created',
            'Tour created: ' . $tour->name,
            'tour',
            $tour->id
        );

        // If tour is pending_approval create an ApprovalRequest so it surfaces in admin queue
        if (isset($validated['status']) && $validated['status'] === 'pending_approval') {
            ApprovalRequest::create([
                'type' => 'tour',
                'ref_id' => $tour->id,
                'requested_by_user_id' => $user->id,
                'status' => 'pending'
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => $tour,
            'message' => 'Tour created successfully'
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $tour = $this->findTour($id)?->load(['agency', 'creator', 'hotel', 'employees.user', 'tasks.assignedTo', 'activityLogs.user']);

        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        if (!$tour->canUserAccess(Auth::id())) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $tour
        ]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $tour = $this->findTour($id);

        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        $user = Auth::user();
        if ($user->account_type !== 'sabat_admin' && !($user->account_type === 'agency_admin' && $user->agency_id === $tour->agency_id)) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'sometimes|nullable|string',
            'itinerary' => 'sometimes|nullable|string',
            'location' => 'sometimes|string|max:255',
            'destination_country' => 'sometimes|string|max:255',
            'start_date' => 'sometimes|date',
            'end_date' => 'sometimes|date',
            'budget' => 'sometimes|numeric|min:0',
            'currency' => 'sometimes|string|size:3',
            'total_spent' => 'sometimes|numeric|min:0',
            'hotel_id' => 'sometimes|nullable|integer|exists:hotels,id',
            'status' => 'sometimes|in:draft,pending_approval,approved,active,completed,cancelled',
            'routes' => 'sometimes|array',
            'routes.*.id' => 'required|string',
            'routes.*.name' => 'required|string|max:255',
            'routes.*.assignedEmployeeIds' => 'sometimes|array',
            'routes.*.connections' => 'sometimes|array',
            'routes.*.stops' => 'sometimes|array',
            'routes.*.stops.*.id' => 'required|string',
            'routes.*.stops.*.type' => 'required|in:origin,stop,destination',
            'routes.*.stops.*.label' => 'required|string|max:255',
            'routes.*.stops.*.location' => 'required|string|max:255',
            'routes.*.stops.*.lat' => 'required|numeric',
            'routes.*.stops.*.lng' => 'required|numeric',
            'routes.*.stops.*.icon' => 'sometimes|string',
            'routes.*.stops.*.color' => 'sometimes|string',
            'routes.*.stops.*.x' => 'sometimes|numeric',
            'routes.*.stops.*.y' => 'sometimes|numeric',
            'routes.*.stops.*.distanceKm' => 'sometimes|numeric',
            'routes.*.status' => 'sometimes|in:draft,live,paused,completed',
            'routes.*.currentStopId' => 'sometimes|nullable|string',
            'routes.*.etaMinutes' => 'sometimes|nullable|integer',
            'routes.*.progressPercent' => 'sometimes|nullable|integer',
            'routes.*.startedAt' => 'sometimes|nullable|string',
            'routes.*.completedAt' => 'sometimes|nullable|string',
            'routes.*.timeline' => 'sometimes|array',
            'routes.*.timeline.*.id' => 'sometimes|string',
            'routes.*.timeline.*.type' => 'sometimes|in:started,arrived,paused,resumed,completed',
            'routes.*.timeline.*.message' => 'sometimes|string',
            'routes.*.timeline.*.timestamp' => 'sometimes|string',
            'routes.*.timeline.*.stopLabel' => 'sometimes|nullable|string',
        ]);

        $changedFields = [];
        $trackableFields = ['name', 'description', 'itinerary', 'location', 'destination_country', 'start_date', 'end_date', 'budget', 'total_spent', 'status'];
        foreach ($trackableFields as $field) {
            if (array_key_exists($field, $validated) && $validated[$field] !== $tour->$field) {
                $changedFields[] = ucfirst(str_replace('_', ' ', $field)) . " changed";
            }
        }

        if (array_key_exists('routes', $validated)) {
            $changedFields[] = 'Routes updated';
        }

        $tour->update($validated);

        // If routes were updated, create a more detailed activity log with the routes payload
        if (array_key_exists('routes', $validated)) {
            try {
                TourActivityLog::log(
                    $tour->id,
                    Auth::id(),
                    'routes_updated',
                    'Routes updated via route planner',
                    'routes',
                    null,
                    ['routes' => $validated['routes']]
                );
            } catch (\Throwable $e) {
                // don't break the update flow if logging fails
                logger()->error('Failed to record routes activity: ' . $e->getMessage());
            }
        }

        if (!empty($changedFields)) {
            TourActivityLog::log(
                $tour->id,
                Auth::id(),
                'tour_updated',
                'Tour updated: ' . implode('; ', $changedFields),
                'tour',
                $tour->id
            );
        }

        return response()->json([
            'success' => true,
            'data' => $tour,
            'message' => 'Tour updated successfully'
        ]);
    }

    public function destroy($id): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Only Sabat admins can delete tours'], 403);
        }

        $tour = $this->findTour($id);

        if (!$tour) {
            return response()->json(['error' => 'Tour not found'], 404);
        }

        TourActivityLog::log(
            $tour->id,
            Auth::id(),
            'tour_deleted',
            'Tour deleted: ' . $tour->name,
            'tour',
            $tour->id
        );

        $tour->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tour deleted successfully'
        ]);
    }
}
