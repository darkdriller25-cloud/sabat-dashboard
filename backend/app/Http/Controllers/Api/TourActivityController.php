<?php

namespace App\Http\Controllers\Api;

use App\Models\Tour;
use App\Models\TourActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class TourActivityController
{
    private function findTour($id)
    {
        $query = Tour::query();

        if (Schema::hasColumn('tours', 'slug')) {
            $query->where('slug', $id)->orWhere('id', $id);
        } else {
            $query->where('id', $id);
        }

        return $query->first();
    }

    public function index($tourId)
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json([
                'success' => false,
                'message' => 'Tour not found'
            ], 404);
        }

        // Check authorization
        $user = auth()->user();
        if (!$user->canViewTour($tour)) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $tour->activityLogs()
                ->with('user')
                ->latest()
                ->paginate(20)
        ]);
    }

    public function logEvent(Request $request, $tourId)
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json([
                'success' => false,
                'message' => 'Tour not found'
            ], 404);
        }

        // Only tour creators and admins can log events
        $user = $request->user();
        if ($user->id !== $tour->created_by && $user->account_type !== 'sabat_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $validated = $request->validate([
            'type' => 'required|in:employee_update,task_created,task_completed,message_sent,expense_added,status_change,other',
            'description' => 'required|string',
            'metadata' => 'nullable|array', // store additional data like expense amount, etc.
        ]);

        $log = TourActivityLog::log(
            $tour->id,
            $user->id,
            $validated['type'],
            $validated['description'],
            null,
            null,
            $validated['metadata'] ?? []
        );

        return response()->json([
            'success' => true,
            'message' => 'Event logged',
            'data' => $log->load('user')
        ], 201);
    }

    public function logExpense(Request $request, $tourId)
    {
        $tour = $this->findTour($tourId);
        if (!$tour) {
            return response()->json([
                'success' => false,
                'message' => 'Tour not found'
            ], 404);
        }

        $user = $request->user();
        if ($user->id !== $tour->created_by && $user->account_type !== 'sabat_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $validated = $request->validate([
            'category' => 'required|in:accommodation,transportation,meals,activities,other',
            'amount' => 'required|numeric|min:0',
            'currency' => 'nullable|string|size:3', // USD, EUR, etc.
            'description' => 'required|string',
            'paid_by' => 'nullable|exists:users,id', // who paid for this
        ]);

        $log = TourActivityLog::log(
            $tour->id,
            $user->id,
            'expense_added',
            $validated['description'],
            null,
            null,
            [
                'category' => $validated['category'],
                'amount' => $validated['amount'],
                'currency' => $validated['currency'] ?? 'USD',
                'paid_by' => $validated['paid_by']
            ]
        );

        // Update tour budget if tracking
        $currentExpenses = $tour->activityLogs()
            ->where('action', 'expense_added')
            ->get()
            ->sum(fn($log) => $log->data['amount'] ?? 0);

        return response()->json([
            'success' => true,
            'message' => 'Expense logged',
            'data' => $log->load('user'),
            'total_expenses' => $currentExpenses + $validated['amount']
        ], 201);
    }
}
