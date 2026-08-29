<?php

namespace App\Http\Controllers\Api;

use App\Models\Agency;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AgencyController extends Controller
{
    private function findAgency(string $id)
    {
        $query = Agency::query();

        if (Schema::hasColumn('agencies', 'slug')) {
            $query->where('slug', $id)->orWhere('id', $id);
        } else {
            $query->where('id', $id);
        }

        return $query->first();
    }

    private function ensurePublicLogoExists(Agency $agency): void
    {
        if (!$agency->logo_path) {
            return;
        }

        $storagePath = storage_path('app/public/' . $agency->logo_path);
        $publicPath = public_path('storage/' . $agency->logo_path);

        if (!File::exists($storagePath)) {
            return;
        }

        File::ensureDirectoryExists(dirname($publicPath));

        if (!File::exists($publicPath)) {
            File::copy($storagePath, $publicPath);
        }
    }

    private function storeLogoFile($logo): string
    {
        $extension = strtolower($logo->getClientOriginalExtension());
        $directory = storage_path('app/public/agency-logos');
        File::ensureDirectoryExists($directory);

        $filename = Str::random(40) . '.' . $extension;
        $logo->move($directory, $filename);

        $relativePath = 'agency-logos/' . $filename;
        $publicPath = public_path('storage/' . $relativePath);
        File::ensureDirectoryExists(dirname($publicPath));
        File::copy(storage_path('app/public/' . $relativePath), $publicPath);

        return $relativePath;
    }

    public function index(Request $request): JsonResponse
    {
        $user = Auth::user();

        if ($user->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $agencies = Agency::withCount(['users', 'tours'])->paginate(15);
        $agencies->getCollection()->transform(function ($agency) {
            $this->ensurePublicLogoExists($agency);
            $agency->logo_url = $agency->logo_path ? Storage::disk('public')->url($agency->logo_path) : null;
            return $agency;
        });

        return response()->json([
            'success' => true,
            'data' => $agencies->items(),
            'pagination' => [
                'total' => $agencies->total(),
                'per_page' => $agencies->perPage(),
                'current_page' => $agencies->currentPage(),
            ]
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Only Sabat admins can create agencies'], 403);
        }

        $request->merge([
            'admin_email' => $request->input('admin_email') ?: null,
            'admin_name' => $request->input('admin_name') ?: null,
            'admin_password' => $request->input('admin_password') ?: null,
            'admin_password_confirmation' => $request->input('admin_password_confirmation') ?: null,
        ]);

        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:agencies',
            'email' => 'required|email|unique:agencies',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100',
            'contact_person' => 'nullable|string|max:255',
            'admin_name' => 'nullable|string|max:255',
            'admin_email' => 'nullable|email|unique:users,email',
            'admin_password' => 'nullable|string|min:8|confirmed',
            'logo' => 'nullable|file|max:2048',
        ]);

        $agencyData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'address' => $validated['address'] ?? null,
            'city' => $validated['city'] ?? null,
            'country' => $validated['country'] ?? null,
            'contact_person' => $validated['contact_person'] ?? null,
        ];

        if ($request->hasFile('logo')) {
            $logo = $request->file('logo');
            $extension = strtolower($logo->getClientOriginalExtension());
            if (!in_array($extension, ['jpg', 'jpeg', 'png', 'svg'], true)) {
                return response()->json(['error' => 'Logo must be a JPG, JPEG, PNG, or SVG file.'], 422);
            }

            $agencyData['logo_path'] = $this->storeLogoFile($logo);
        }

        $agency = Agency::create($agencyData);

        $adminEmail = $validated['admin_email'] ?? $validated['email'];
        if (User::where('email', $adminEmail)->exists()) {
            return response()->json(['error' => 'Agency admin email already exists. Provide a different admin email.'], 422);
        }

        $adminName = $validated['admin_name'] ?? $validated['contact_person'] ?? $validated['name'] . ' Admin';
        $password = $validated['admin_password'] ?? Str::random(12);
        $usernameBase = Str::slug($adminName, '_');
        $username = $usernameBase;
        $suffix = 1;

        while (User::where('username', $username)->exists()) {
            $username = $usernameBase . '_' . $suffix;
            $suffix++;
        }

        $adminUser = User::create([
            'name' => $adminName,
            'email' => $adminEmail,
            'username' => $username,
            'agency_id' => $agency->id,
            'account_type' => 'agency_admin',
            'status' => 'active',
            'password' => Hash::make($password),
            'email_verified_at' => now(),
        ]);

        $agencyData = $agency->toArray();
        $agencyData['logo_url'] = $agency->logo_path ? Storage::disk('public')->url($agency->logo_path) : null;

        return response()->json([
            'success' => true,
            'data' => $agencyData,
            'admin_user' => [
                'id' => $adminUser->id,
                'name' => $adminUser->name,
                'email' => $adminUser->email,
            ],
            'admin_password' => $password,
            'message' => 'Agency created successfully',
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $agency = $this->findAgency($id)?->load(['users', 'tours']);

        if (!$agency) {
            return response()->json(['error' => 'Agency not found'], 404);
        }

        if (!$this->userCanManageAgency($agency)) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $agencyData = $agency->toArray();
        $agencyAdmin = $agency->users()->where('account_type', 'agency_admin')->first();
        $this->ensurePublicLogoExists($agency);
        $agencyData['logo_url'] = $agency->logo_path ? Storage::disk('public')->url($agency->logo_path) : null;
        $agencyData['admin_email'] = $agencyAdmin?->email;
        $agencyData['admin_name'] = $agencyAdmin?->name;

        return response()->json([
            'success' => true,
            'data' => $agencyData
        ]);
    }

    private function userCanManageAgency(Agency $agency): bool
    {
        $user = Auth::user();
        // Allow sabat admins, agency admins for the same agency, and employees of the same agency (read-only)
        return $user->account_type === 'sabat_admin'
            || ($user->account_type === 'agency_admin' && $user->agency_id === $agency->id)
            || ($user->account_type === 'employee' && $user->agency_id === $agency->id);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $agency = $this->findAgency($id);

        if (!$agency) {
            return response()->json(['error' => 'Agency not found'], 404);
        }

        if (!$this->userCanManageAgency($agency)) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $agencyAdmin = $agency->users()->where('account_type', 'agency_admin')->first();

        $rules = [
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:agencies,email,' . $agency->id,
            'phone' => 'sometimes|nullable|string|max:20',
            'address' => 'sometimes|nullable|string',
            'city' => 'sometimes|nullable|string|max:100',
            'country' => 'sometimes|nullable|string|max:100',
            'contact_person' => 'sometimes|nullable|string|max:255',
            'subscription_status' => 'sometimes|in:active,inactive,expired,suspended',
            'subscription_start' => 'sometimes|nullable|date',
            'subscription_end' => 'sometimes|nullable|date',
            'logo' => 'sometimes|nullable|file|max:2048',
            'admin_email' => [
                'sometimes',
                'nullable',
                'email',
                Rule::unique('users', 'email')->ignore($agencyAdmin?->id),
            ],
        ];

        if (Auth::user()->account_type === 'sabat_admin') {
            $rules['admin_password'] = 'sometimes|nullable|string|min:8|confirmed';
        }

        if ($request->has('admin_password') || $request->has('admin_password_confirmation')) {
            $rules['admin_password'] = 'required|string|min:8|confirmed';
        }

        $validated = $request->validate($rules);

        if ($request->hasFile('logo')) {
            if ($agency->logo_path) {
                Storage::disk('public')->delete($agency->logo_path);
                $existingPublicPath = public_path('storage/' . $agency->logo_path);
                if (File::exists($existingPublicPath)) {
                    File::delete($existingPublicPath);
                }
            }

            $logo = $request->file('logo');
            $extension = strtolower($logo->getClientOriginalExtension());
            if (!in_array($extension, ['jpg', 'jpeg', 'png', 'svg'], true)) {
                return response()->json(['error' => 'Logo must be a JPG, JPEG, PNG, or SVG file.'], 422);
            }

            $validated['logo_path'] = $this->storeLogoFile($logo);
        }

        if (isset($validated['admin_email'])) {
            $agencyAdminToUpdate = $agency->users()->where('account_type', 'agency_admin')->first();
            if ($agencyAdminToUpdate) {
                $agencyAdminToUpdate->email = $validated['admin_email'];
                $agencyAdminToUpdate->save();
            }
            unset($validated['admin_email']);
        }

        if (isset($validated['admin_password'])) {
            $agencyAdmin = $agency->users()->where('account_type', 'agency_admin')->first();
            if ($agencyAdmin) {
                $agencyAdmin->password = Hash::make($validated['admin_password']);
                $agencyAdmin->save();
            }
            unset($validated['admin_password'], $validated['admin_password_confirmation']);
        }

        $agency->update($validated);
        $agencyData = $agency->toArray();
        $agencyAdmin = $agency->users()->where('account_type', 'agency_admin')->first();
        $this->ensurePublicLogoExists($agency);
        $agencyData['logo_url'] = $agency->logo_path ? Storage::disk('public')->url($agency->logo_path) : null;
        $agencyData['admin_email'] = $agencyAdmin?->email;
        $agencyData['admin_name'] = $agencyAdmin?->name;

        return response()->json([
            'success' => true,
            'data' => $agencyData,
            'message' => 'Agency updated successfully'
        ]);
    }

    public function destroy($id): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $agency = $this->findAgency($id);
        if (!$agency) {
            return response()->json(['error' => 'Agency not found'], 404);
        }

        if ($agency->logo_path) {
            Storage::disk('public')->delete($agency->logo_path);
        }

        // Remove users that belong to the deleted agency, including any orphaned agency admin accounts.
        $agencyUserEmails = $agency->users()->pluck('email')->all();
        if (!empty($agencyUserEmails)) {
            User::whereIn('email', $agencyUserEmails)->delete();
        }

        $agency->delete();

        return response()->json([
            'success' => true,
            'message' => 'Agency deleted successfully'
        ]);
    }
}
