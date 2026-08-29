<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;

class UploadController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        if (!Auth::check()) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $request->validate([
            'file' => 'required|file|max:10240', // 10 MB
            'room_id' => 'nullable|integer',
        ]);

        $file = $request->file('file');
        $roomId = $request->input('room_id');
        $folder = 'uploads';
        if ($roomId) {
            $folder = "uploads/rooms/{$roomId}";
        }
        $path = $file->store($folder, 'public');

        $url = Storage::disk('public')->url($path);

        return response()->json(['success' => true, 'data' => ['url' => $url, 'path' => $path]]);
    }
}
