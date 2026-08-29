<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\TourController;
use App\Http\Controllers\Api\AgencyController;
use App\Http\Controllers\Api\TourEmployeeController;
use App\Http\Controllers\Api\TourTaskController;
use App\Http\Controllers\Api\ChatMessageController;
use App\Http\Controllers\Api\UserPermissionController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\TourActivityController;
use App\Http\Controllers\Api\ApprovalRequestController;
use App\Http\Controllers\Api\ConsultationRequestController;
use App\Http\Controllers\Api\NotificationController;
use App\Models\TourActivityLog;
use App\Http\Controllers\Api\CalendarEventController;
use App\Http\Controllers\Api\HotelController;
use App\Http\Controllers\Api\BookingController;

Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'message' => 'API is healthy',
        'status_code' => 200,
        'timestamp' => now()->toIso8601String()
    ]);
});

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        return response()->json([
            'success' => true,
            'message' => 'API is healthy',
            'status_code' => 200,
            'timestamp' => now()->toIso8601String()
        ]);
    });

    Route::prefix('auth')->group(function () {
        // Public auth routes
        Route::post('/signup', [AuthController::class, 'signup']);
        Route::post('/signin', [AuthController::class, 'signin']);
        Route::post('/verify-code', [AuthController::class, 'verifyCode']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
        
        // Protected auth routes
        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::post('/refresh', [AuthController::class, 'refresh']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });
    
    Route::post('/consultation-requests', [ConsultationRequestController::class, 'store']);

    // Protected routes
    Route::middleware('auth:sanctum')->group(function () {
        Route::prefix('user')->group(function () {
            Route::get('/profile', function (Request $request) {
                return response()->json([
                    'success' => true,
                    'data' => $request->user()
                ]);
            });
            
            Route::put('/profile', function (Request $request) {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'phone' => 'nullable|string|max:20',
                    'position' => 'nullable|string|max:100',
                    'about' => 'nullable|string|max:2000',
                    'photo' => 'nullable|image|max:5120',
                ]);

                if ($request->hasFile('photo')) {
                    $validated['photo_path'] = $request->file('photo')->store('employee_photos', 'public');
                }

                $request->user()->update($validated);

                return response()->json([
                    'success' => true,
                    'message' => 'Profile updated',
                    'data' => $request->user()->fresh()
                ]);
            });

            Route::post('/change-password', function (Request $request) {
                $validated = $request->validate([
                    'current_password' => 'required|string',
                    'password' => 'required|string|min:6|confirmed',
                ]);

                $user = $request->user();

                if (!\Illuminate\Support\Facades\Hash::check($validated['current_password'], $user->password)) {
                    return response()->json([
                        'message' => 'Current password is incorrect',
                        'errors' => ['current_password' => 'Current password is incorrect']
                    ], 422);
                }

                $user->update(['password' => \Illuminate\Support\Facades\Hash::make($validated['password'])]);

                return response()->json([
                    'success' => true,
                    'message' => 'Password changed successfully'
                ]);
            });
        });

        // Tours routes
        Route::get('/tours', [TourController::class, 'index']);
        Route::post('/tours', [TourController::class, 'store']);
        Route::get('/tours/{id}', [TourController::class, 'show']);
        Route::put('/tours/{id}', [TourController::class, 'update']);
        Route::delete('/tours/{id}', [TourController::class, 'destroy']);

        // Tour Employees routes
        Route::get('/tours/{tourId}/employees', [TourEmployeeController::class, 'index']);
        Route::post('/tours/{tourId}/employees', [TourEmployeeController::class, 'store']);
        Route::put('/tours/{tourId}/employees/{employeeId}', [TourEmployeeController::class, 'update']);
        Route::delete('/tours/{tourId}/employees/{employeeId}', [TourEmployeeController::class, 'destroy']);

        // Tour Activity/Events routes
        Route::get('/tours/{tourId}/activities', [TourActivityController::class, 'index']);
        Route::post('/tours/{tourId}/activities/event', [TourActivityController::class, 'logEvent']);
        Route::post('/tours/{tourId}/activities/expense', [TourActivityController::class, 'logExpense']);

        // Employee Management routes
        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::post('/employees', [EmployeeController::class, 'store']);
        Route::get('/employees/{id}', [EmployeeController::class, 'show']);
        Route::put('/employees/{id}', [EmployeeController::class, 'update']);
        Route::delete('/employees/{id}', [EmployeeController::class, 'destroy']);
        Route::post('/employees/{id}/assign-agency', [EmployeeController::class, 'assignToAgency']);

        // Tour Tasks routes
        Route::get('/tours/{tourId}/tasks', [TourTaskController::class, 'index']);
        Route::get('/tours/{tourId}/tasks/{taskId}', [TourTaskController::class, 'show']);
        Route::post('/tours/{tourId}/tasks', [TourTaskController::class, 'store']);
        Route::put('/tours/{tourId}/tasks/{taskId}', [TourTaskController::class, 'update']);
        Route::delete('/tours/{tourId}/tasks/{taskId}', [TourTaskController::class, 'destroy']);

        // Task Attachments routes
        Route::post('/tours/{tourId}/tasks/{taskId}/attachments', [TourTaskController::class, 'uploadAttachment']);
        Route::get('/tours/{tourId}/tasks/{taskId}/attachments', [TourTaskController::class, 'getAttachments']);
        Route::delete('/tours/{tourId}/tasks/{taskId}/attachments/{attachmentId}', [TourTaskController::class, 'deleteAttachment']);

        // Task Updates/Notes routes
        Route::post('/tours/{tourId}/tasks/{taskId}/updates', [TourTaskController::class, 'addUpdate']);
        Route::get('/tours/{tourId}/tasks/{taskId}/updates', [TourTaskController::class, 'getUpdates']);

        // Chat Messages routes
        Route::get('/tours/{tourId}/messages', [ChatMessageController::class, 'index']);
        Route::post('/tours/{tourId}/messages', [ChatMessageController::class, 'store']);

        // Chat rooms
        Route::get('/tours/{tourId}/rooms', [\App\Http\Controllers\Api\ChatRoomController::class, 'index']);
        Route::post('/tours/{tourId}/rooms', [\App\Http\Controllers\Api\ChatRoomController::class, 'store']);
        Route::get('/tours/{tourId}/rooms/{roomId}', [\App\Http\Controllers\Api\ChatRoomController::class, 'show']);
        Route::put('/tours/{tourId}/rooms/{roomId}', [\App\Http\Controllers\Api\ChatRoomController::class, 'update']);
        Route::delete('/tours/{tourId}/rooms/{roomId}', [\App\Http\Controllers\Api\ChatRoomController::class, 'destroy']);
        Route::post('/tours/{tourId}/rooms/{roomId}/members', [\App\Http\Controllers\Api\ChatRoomController::class, 'addMember']);
        Route::delete('/tours/{tourId}/rooms/{roomId}/members/{userId}', [\App\Http\Controllers\Api\ChatRoomController::class, 'removeMember']);
        Route::post('/tours/{tourId}/rooms/private', [\App\Http\Controllers\Api\ChatRoomController::class, 'createPrivateRoom']);

        // Uploads
        Route::post('/uploads', [\App\Http\Controllers\Api\UploadController::class, 'store']);

        // Compatibility endpoints expected by frontend (return sensible defaults or aggregated data)
        // Expose notifications at top-level for older frontend callers
        Route::get('/notifications', [NotificationController::class, 'index']);

        // Support tickets may not be implemented in backend; return an empty list to avoid 404 noise
        Route::get('/support/tickets', function () {
            return response()->json([
                'success' => true,
                'data' => [],
            ]);
        });

        // Provide a simple global activity logs endpoint that aggregates recent tour activity logs
        Route::get('/activity-logs', function () {
            $logs = TourActivityLog::with('user')->latest()->paginate(10);
            return response()->json([
                'success' => true,
                'data' => $logs,
            ]);
        });

        // Permissions routes (Admin only)
        Route::prefix('admin')->group(function () {
            Route::get('/permissions', [UserPermissionController::class, 'index']);
            Route::get('/permissions/user/{userId}', [UserPermissionController::class, 'userPermissions']);
            Route::post('/permissions/{userId}', [UserPermissionController::class, 'grant']);
            Route::delete('/permissions/{userId}/{permissionName}', [UserPermissionController::class, 'revoke']);

            // Agency routes
            Route::get('/agencies', [AgencyController::class, 'index']);
            Route::post('/agencies', [AgencyController::class, 'store']);
            Route::get('/agencies/{id}', [AgencyController::class, 'show']);
            Route::put('/agencies/{id}', [AgencyController::class, 'update']);
            Route::delete('/agencies/{id}', [AgencyController::class, 'destroy']);

            // Approval requests
            Route::get('/approvals', [ApprovalRequestController::class, 'index']);
            Route::post('/approvals', [ApprovalRequestController::class, 'store']);
            Route::post('/approvals/{id}/approve', [ApprovalRequestController::class, 'approve']);
            Route::post('/approvals/{id}/reject', [ApprovalRequestController::class, 'reject']);

            // Consultation requests
            Route::get('/consultation-requests', [ConsultationRequestController::class, 'index']);

            // Notifications
            Route::get('/notifications', [NotificationController::class, 'index']);
            Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead']);

            // Calendar events
            Route::get('/events', [CalendarEventController::class, 'index']);
            Route::post('/events', [CalendarEventController::class, 'store']);
            Route::put('/events/{id}', [CalendarEventController::class, 'update']);
            Route::delete('/events/{id}', [CalendarEventController::class, 'destroy']);

            // Hotels & Bookings
            Route::get('/hotels', [HotelController::class, 'index']);
            Route::get('/hotels/{id}', [HotelController::class, 'show']);
            Route::post('/hotels', [HotelController::class, 'store']);
            Route::post('/hotels/import-preview', [HotelController::class, 'importPreview']);
            Route::put('/hotels/{id}', [HotelController::class, 'update']);
            Route::delete('/hotels/{id}', [HotelController::class, 'destroy']);

            Route::get('/bookings', [BookingController::class, 'index']);
            Route::post('/bookings', [BookingController::class, 'store']);
        });
    });
});
