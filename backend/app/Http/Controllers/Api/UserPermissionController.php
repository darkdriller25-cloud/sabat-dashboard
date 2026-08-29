<?php

namespace App\Http\Controllers\Api;

use App\Models\UserPermission;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;

class UserPermissionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $permissions = UserPermission::with('user', 'grantedBy')->paginate(50);

        return response()->json([
            'success' => true,
            'data' => $permissions->items(),
        ]);
    }

    public function grant(Request $request, $userId): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'permission_name' => 'required|string',
        ]);

        $permission = UserPermission::create([
            'user_id' => $userId,
            'permission_name' => $validated['permission_name'],
            'granted_by_id' => Auth::id(),
            'granted_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'data' => $permission,
            'message' => 'Permission granted successfully'
        ]);
    }

    public function revoke(Request $request, $userId, $permissionName): JsonResponse
    {
        if (Auth::user()->account_type !== 'sabat_admin') {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        UserPermission::where('user_id', $userId)
            ->where('permission_name', $permissionName)
            ->delete();

        return response()->json([
            'success' => true,
            'message' => 'Permission revoked successfully'
        ]);
    }

    public function userPermissions($userId): JsonResponse
    {
        $user = \App\Models\User::with('permissions')->find($userId);

        if (!$user) {
            return response()->json(['error' => 'User not found'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $user->permissions,
        ]);
    }
}
