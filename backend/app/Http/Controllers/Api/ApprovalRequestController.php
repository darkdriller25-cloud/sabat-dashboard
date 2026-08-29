<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\ApprovalRequest;
use App\Models\Tour;
use Illuminate\Support\Facades\Auth;

class ApprovalRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Filter by status query parameter, default to 'pending'
        $status = $request->query('status', 'pending');
        $requests = ApprovalRequest::with('requester')
            ->where('status', $status)
            ->orderBy('created_at', 'desc')
            ->get();

        // Attach referenced data for convenience (e.g., tour details)
        $payload = $requests->map(function ($r) {
            $item = $r->toArray();
            if ($r->type === 'tour') {
                $tour = Tour::with('agency')->find($r->ref_id);
                $item['ref'] = $tour ? $tour->toArray() : null;
            }
            return $item;
        });

        return response()->json(['success' => true, 'data' => $payload]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => 'required|string',
            'ref_id' => 'required|integer',
            'notes' => 'nullable|string',
        ]);

        $validated['requested_by_user_id'] = Auth::id();

        $ar = ApprovalRequest::create($validated);

        return response()->json(['success' => true, 'data' => $ar], 201);
    }

    public function approve($id): JsonResponse
    {
        $ar = ApprovalRequest::find($id);
        if (!$ar) return response()->json(['success' => false, 'error' => 'Approval request not found'], 404);

        if ($ar->status !== 'pending') {
            return response()->json(['success' => false, 'error' => "Cannot approve: request is already {$ar->status}"], 422);
        }

        $ar->update(['status' => 'approved']);

        if ($ar->type === 'tour') {
            $tour = Tour::find($ar->ref_id);
            if ($tour) {
                $tour->update(['status' => 'approved']);
            }
        }

        return response()->json(['success' => true, 'data' => $ar]);
    }

    public function reject($id, Request $request): JsonResponse
    {
        $ar = ApprovalRequest::find($id);
        if (!$ar) return response()->json(['success' => false, 'error' => 'Approval request not found'], 404);

        if ($ar->status !== 'pending') {
            return response()->json(['success' => false, 'error' => "Cannot reject: request is already {$ar->status}"], 422);
        }

        $ar->update(['status' => 'rejected', 'notes' => $request->input('notes')]);

        if ($ar->type === 'tour') {
            $tour = Tour::find($ar->ref_id);
            if ($tour) {
                $tour->update(['status' => 'rejected']);
            }
        }

        return response()->json(['success' => true, 'data' => $ar]);
    }
}
