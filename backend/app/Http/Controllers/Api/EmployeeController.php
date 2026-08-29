<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class EmployeeController
{
    private function ensurePublicPhotoExists(User $employee): void
    {
        if (!$employee->photo_path) {
            return;
        }

        $storagePath = storage_path('app/public/' . $employee->photo_path);
        $publicPath = public_path('storage/' . $employee->photo_path);

        if (!File::exists($storagePath)) {
            return;
        }

        File::ensureDirectoryExists(dirname($publicPath));
        if (!File::exists($publicPath)) {
            File::copy($storagePath, $publicPath);
        }
    }

    private function storePhotoFile($photo): string
    {
        $path = $photo->store('employee_photos', 'public');
        $storagePath = storage_path('app/public/' . $path);
        $publicPath = public_path('storage/' . $path);
        File::ensureDirectoryExists(dirname($publicPath));
        File::copy($storagePath, $publicPath);
        return $path;
    }

    public function index(Request $request)
    {
        $query = User::where('account_type', 'employee')
            ->with('agency')
            ->withCount('tourAssignments')
            ->withCount('assignedTasks')
            ->withCount(['assignedTasks as active_tasks_assigned_count' => function ($query) {
                $query->where('status', '!=', 'completed');
            }]);

        if ($request->user()->account_type === 'agency_admin') {
            $query->where('agency_id', $request->user()->agency_id);
        } elseif ($request->agency_id) {
            $query->where('agency_id', $request->agency_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('assigned')) {
            if ($request->assigned === 'true' || $request->assigned === '1') {
                $query->whereHas('tourAssignments');
            } elseif ($request->assigned === 'false' || $request->assigned === '0') {
                $query->whereDoesntHave('tourAssignments');
            }
        }

        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $employees = $query->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $employees->items(),
            'pagination' => [
                'total' => $employees->total(),
                'per_page' => $employees->perPage(),
                'current_page' => $employees->currentPage(),
            ]
        ]);
    }

    public function store(Request $request)
    {
        // Only admins can create employees
        if ($request->user()->account_type !== 'sabat_admin' && $request->user()->account_type !== 'agency_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users',
            'phone' => 'nullable|string|max:20',
            'position' => 'nullable|string|max:100',
            'group_name' => 'nullable|string|max:100',
            'status' => 'nullable|string|max:50',
            'status_color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'agency_id' => 'required|exists:agencies,id',
            'about' => 'nullable|string|max:2000',
            'password' => ['required', Password::min(8)],
            'photo' => 'nullable|image|max:5120',
        ]);

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $this->storePhotoFile($request->file('photo'));
        }

        $usernameBase = Str::slug($validated['name'], '_');
        $username = $usernameBase ?: 'employee';
        $suffix = 1;

        while (User::where('username', $username)->exists()) {
            $username = $usernameBase . '_' . $suffix;
            $suffix++;
        }

        $user = User::create([
            'name' => $validated['name'],
            'username' => $username,
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'position' => $validated['position'],
            'group_name' => $validated['group_name'] ?? null,
            'status' => $validated['status'] ?? 'active',
            'status_color' => $validated['status_color'] ?? null,
            'agency_id' => $validated['agency_id'],
            'about' => $validated['about'] ?? null,
            'photo_path' => $photoPath,
            'account_type' => 'employee',
            'password' => Hash::make($validated['password']),
            'email_verified_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Employee created successfully',
            'data' => $user
        ], 201);
    }

    public function show($id)
    {
        $employee = User::findOrFail($id);

        if ($employee->account_type !== 'employee') {
            return response()->json([
                'success' => false,
                'message' => 'User is not an employee'
            ], 404);
        }

        $this->ensurePublicPhotoExists($employee);

        return response()->json([
            'success' => true,
            'data' => $employee->load(['agency', 'tourAssignments.tour'])
        ]);
    }

    public function update(Request $request, $id)
    {
        $employee = User::findOrFail($id);

        if ($employee->account_type !== 'employee') {
            return response()->json([
                'success' => false,
                'message' => 'User is not an employee'
            ], 404);
        }

        if ($request->user()->account_type === 'agency_admin' && $employee->agency_id !== $request->user()->agency_id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users')->ignore($employee->id)],
            'phone' => 'nullable|string|max:20',
            'position' => 'nullable|string|max:100',
            'group_name' => 'nullable|string|max:100',
            'status' => 'nullable|string|max:50',
            'status_color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'agency_id' => 'nullable|exists:agencies,id',
            'about' => 'nullable|string|max:2000',
            'password' => ['nullable', 'string', Password::min(8), 'confirmed'],
            'photo' => 'nullable|image|max:5120',
        ]);

        if ($request->user()->account_type === 'agency_admin' && $request->filled('agency_id') && $request->agency_id !== $employee->agency_id) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to change employee agency'
            ], 403);
        }

        if ($request->hasFile('photo')) {
            $validated['photo_path'] = $this->storePhotoFile($request->file('photo'));
        }

        if (!empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $employee->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Employee updated',
            'data' => $employee->fresh()
        ]);
    }

    public function destroy($id)
    {
        $employee = User::findOrFail($id);

        if ($employee->account_type !== 'employee') {
            return response()->json([
                'success' => false,
                'message' => 'User is not an employee'
            ], 404);
        }

        $employee->delete();

        return response()->json([
            'success' => true,
            'message' => 'Employee deleted'
        ]);
    }

    public function assignToAgency(Request $request, $id)
    {
        $employee = User::findOrFail($id);

        if ($employee->account_type !== 'employee') {
            return response()->json([
                'success' => false,
                'message' => 'User is not an employee'
            ], 404);
        }

        $validated = $request->validate([
            'agency_id' => 'required|exists:agencies,id'
        ]);

        $employee->update(['agency_id' => $validated['agency_id']]);

        return response()->json([
            'success' => true,
            'message' => 'Employee assigned to agency',
            'data' => $employee
        ]);
    }
}
