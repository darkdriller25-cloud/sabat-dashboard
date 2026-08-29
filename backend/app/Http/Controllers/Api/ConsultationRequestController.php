<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ConsultationRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ConsultationRequestController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        if ($user->account_type !== 'sabat_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return ConsultationRequest::orderBy('created_at', 'desc')->get();
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'organization_name' => 'required|string|max:255',
            'contact_person' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:100',
            'service_interest' => 'nullable|string|max:255',
            'message' => 'nullable|string|max:2000',
        ]);

        $consultationRequest = ConsultationRequest::create($validated);

        return response()->json([
            'message' => 'Consultation request submitted successfully.',
            'data' => $consultationRequest,
        ], 201);
    }
}
