<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Hotel;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\IOFactory;

class HotelController extends Controller
{
    private function normalizePhotoReference($photo): ?string
    {
        if (!is_string($photo)) {
            return null;
        }

        $photo = trim($photo);
        if ($photo === '') {
            return null;
        }

        if (preg_match('/^https?:\/\//i', $photo)) {
            return $photo;
        }

        $photo = str_replace('\\', '/', $photo);
        $photo = preg_replace('/^\/+/', '', $photo);
        if (str_starts_with($photo, 'storage/')) {
            $photo = substr($photo, strlen('storage/'));
        }

        if (str_starts_with($photo, 'hotels/')) {
            return $photo;
        }

        return null;
    }

    private function ensurePublicHotelPhotoExists(string $photo): void
    {
        if (!str_starts_with($photo, 'hotels/')) {
            return;
        }

        $storagePath = storage_path('app/public/' . $photo);
        $publicPath = public_path('storage/' . $photo);

        if (!File::exists($storagePath)) {
            return;
        }

        File::ensureDirectoryExists(dirname($publicPath));
        if (!File::exists($publicPath)) {
            File::copy($storagePath, $publicPath);
        }
    }

    private function normalizePhotoEntry($photo): ?array
    {
        if (is_array($photo)) {
            $src = $photo['src'] ?? $photo['url'] ?? null;
            $src = is_string($src) ? $this->normalizePhotoReference($src) : null;
            if ($src === null) {
                return null;
            }

            return [
                'src' => $src,
                'caption' => isset($photo['caption']) && is_string($photo['caption']) ? $photo['caption'] : '',
            ];
        }

        $src = $this->normalizePhotoReference($photo);
        if ($src === null) {
            return null;
        }

        return ['src' => $src, 'caption' => ''];
    }

    private function collectHotelPhotoEntries(Request $request, ?array $existingPhotos = null): array
    {
        $entries = [];

        $existingPhotoRefs = $request->input('existing_photos', []);
        if (!is_array($existingPhotoRefs) || $existingPhotoRefs === []) {
            $existingPhotoRefs = (array) ($existingPhotos ?? []);
        }

        foreach ((array) $existingPhotoRefs as $index => $photo) {
            $entry = $this->normalizePhotoEntry($photo);
            if ($entry === null) {
                continue;
            }

            $captions = $request->input('existing_photo_captions', []);
            if (is_array($captions) && isset($captions[$index])) {
                $entry['caption'] = (string) $captions[$index];
            }

            $entries[] = $entry;
        }

        $uploadedCaptions = $request->input('photo_captions', []);
        if ($request->hasFile('photos')) {
            foreach ($request->file('photos') as $index => $file) {
                if (!$file || !$file->isValid()) {
                    continue;
                }

                $storedPath = str_replace('\\', '/', $file->store('hotels', 'public'));
                $entries[] = [
                    'src' => $storedPath,
                    'caption' => is_array($uploadedCaptions) && isset($uploadedCaptions[$index]) ? (string) $uploadedCaptions[$index] : '',
                ];
                $this->ensurePublicHotelPhotoExists($storedPath);
            }
        }

        if (is_array($request->input('photos', null))) {
            foreach ($request->input('photos') as $index => $photoItem) {
                $entry = $this->normalizePhotoEntry($photoItem);
                if ($entry === null) {
                    continue;
                }

                if (is_array($uploadedCaptions) && isset($uploadedCaptions[$index])) {
                    $entry['caption'] = (string) $uploadedCaptions[$index];
                }

                $entries[] = $entry;
            }
        }

        return array_values($entries);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Hotel::orderBy('name');

        if ($request->has('city') && $request->city !== 'all') {
            $query->where('city', $request->city);
        }

        if ($request->has('star_rating') && $request->star_rating !== 'all') {
            $query->where('star_rating', (int) $request->star_rating);
        }

        if ($request->has('search') && trim($request->search) !== '') {
            $search = trim($request->search);
            $query->where(function ($subQuery) use ($search) {
                $subQuery->where('name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('country', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $hotels = $query->get();
        return response()->json(['success' => true, 'data' => $hotels]);
    }

    public function show($id): JsonResponse
    {
        $h = Hotel::find($id);
        if (!$h) return response()->json(['error' => 'Not found'], 404);

        foreach ((array) $h->photos as $photo) {
            $photoRef = is_string($photo) ? $photo : ($photo['src'] ?? null);
            if (is_string($photoRef)) {
                $this->ensurePublicHotelPhotoExists($photoRef);
            }
        }

        return response()->json(['success' => true, 'data' => $h]);
    }

    public function store(Request $request): JsonResponse
    {
        $v = $request->validate([
            'name' => 'required|string|max:255',
            'hotel_type' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'location' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:1024',
            'phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'description' => 'nullable|string',
            'rooms' => 'nullable|integer|min:0',
            'star_rating' => 'nullable|integer|min:0|max:5',
            'breakfast_included' => 'nullable|boolean',
            'smoking_rooms' => 'nullable|boolean',
            'room_types' => 'nullable|array',
            'room_types.*' => 'nullable|string|max:255',
            'plans' => 'nullable|array',
            'plans.*.name' => 'required_with:plans|string|max:255',
            'plans.*.price' => 'required_with:plans|numeric|min:0',
            'bed_types' => 'nullable|array',
            'bed_types.*' => 'nullable|string|max:255',
            'cuisines' => 'nullable|array',
            'cuisines.*' => 'nullable|string|max:255',
            'features' => 'nullable|array',
            'features.*' => 'nullable|string|max:255',
            // photos may be uploaded files (multipart) or an array of urls
            'photos' => 'nullable',
            'photos.*' => 'nullable',
            'prices' => 'nullable|array',
            'currency' => 'nullable|string|size:3',
        ]);

        $v['currency'] = strtoupper(trim($v['currency'] ?? 'USD')) ?: 'USD';

        $photos = $this->collectHotelPhotoEntries($request, $v['photos'] ?? []);
        $v['photos'] = array_values(array_filter($photos, fn($item) => is_array($item) && !empty($item['src'])));

        $h = Hotel::create($v);
        return response()->json(['success' => true, 'data' => $h], 201);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $h = Hotel::find($id);
        if (!$h) return response()->json(['error' => 'Not found'], 404);

        $v = $request->validate([
            'name' => 'required|string|max:255',
            'hotel_type' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:255',
            'country' => 'nullable|string|max:255',
            'location' => 'nullable|string|max:255',
            'address' => 'nullable|string|max:1024',
            'phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'description' => 'nullable|string',
            'rooms' => 'nullable|integer|min:0',
            'star_rating' => 'nullable|integer|min:0|max:5',
            'breakfast_included' => 'nullable|boolean',
            'smoking_rooms' => 'nullable|boolean',
            'room_types' => 'nullable|array',
            'room_types.*' => 'nullable|string|max:255',
            'plans' => 'nullable|array',
            'plans.*.name' => 'required_with:plans|string|max:255',
            'plans.*.price' => 'required_with:plans|numeric|min:0',
            'bed_types' => 'nullable|array',
            'bed_types.*' => 'nullable|string|max:255',
            'cuisines' => 'nullable|array',
            'cuisines.*' => 'nullable|string|max:255',
            'features' => 'nullable|array',
            'features.*' => 'nullable|string|max:255',
            // photos may be uploaded files (multipart) or an array of urls
            'photos' => 'nullable',
            'photos.*' => 'nullable',
            'prices' => 'nullable|array',
            'currency' => 'nullable|string|size:3',
        ]);

        $v['currency'] = strtoupper(trim($v['currency'] ?? $h->currency ?? 'USD')) ?: 'USD';

        $photos = $this->collectHotelPhotoEntries($request, $v['photos'] ?? []);
        $v['photos'] = array_values(array_filter($photos, fn($item) => is_array($item) && !empty($item['src'])));

        $h->update($v);
        return response()->json(['success' => true, 'data' => $h]);
    }

    public function destroy($id): JsonResponse
    {
        $h = Hotel::find($id);
        if (!$h) return response()->json(['error' => 'Not found'], 404);
        $h->delete();
        return response()->json(['success' => true]);
    }

    public function importPreview(Request $request): JsonResponse
    {
        $request->validate([
            'excel' => 'required|file|mimes:xls,xlsx,xlsm,xlsb,csv',
        ]);

        $file = $request->file('excel');
        if (!$file || !$file->isValid()) {
            return response()->json(['success' => false, 'message' => 'Invalid file upload'], 422);
        }

        try {
            $path = $file->getPathname();
            if (!is_string($path) || $path === '' || !file_exists($path)) {
                throw new \RuntimeException('Uploaded file path could not be resolved.');
            }

            $tempDir = storage_path('app/temp_imports');
            if (!is_dir($tempDir)) {
                mkdir($tempDir, 0755, true);
            }

            $extension = strtolower($file->getClientOriginalExtension() ?: 'xlsx');
            $tempFileName = sprintf('hotel_import_%s.%s', uniqid(), $extension);
            $tempPath = $tempDir . DIRECTORY_SEPARATOR . $tempFileName;
            if (!copy($path, $tempPath)) {
                throw new \RuntimeException('Could not copy uploaded file for processing.');
            }

            $reader = IOFactory::createReaderForFile($tempPath);
            $reader->setReadDataOnly(true);
            $spreadsheet = $reader->load($tempPath);

            // also return raw header row and first data row so frontend/dev can inspect template
            $sheet = $this->findBestHotelSheet($spreadsheet);
            $rows = $sheet->toArray(null, true, true, true);
            $headerRow = array_shift($rows);
            $firstDataRow = $rows ? reset($rows) : [];

            $hotelData = $this->parseHotelSpreadsheet($spreadsheet);

            if (file_exists($tempPath)) {
                @unlink($tempPath);
            }

            return response()->json([
                'success' => true,
                'data' => $hotelData,
                'meta' => [
                    'raw_headers' => $headerRow,
                    'raw_first_row' => $firstDataRow,
                ],
            ]);
        } catch (\Throwable $exception) {
            if (!empty($tempPath) && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            Log::error('Hotel Excel import failed', [
                'message' => $exception->getMessage(),
                'file' => $exception->getFile(),
                'line' => $exception->getLine(),
                'previous' => $exception->getPrevious()?->getMessage(),
                'path' => $tempPath ?? $path,
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Unable to read Excel file',
                'error' => $exception->getMessage(),
            ], 422);
        }
    }

    private function parseHotelSpreadsheet($spreadsheet): array
    {
        $sheet = $this->findBestHotelSheet($spreadsheet);
        $rows = $sheet->toArray(null, true, true, true);
        if (count($rows) < 2) {
            return [];
        }

        $headerRow = array_shift($rows);
        $firstDataRow = reset($rows);
        if (!$firstDataRow) {
            return [];
        }

        // Default hotel skeleton
        $hotel = [
            'name' => null,
            'hotel_type' => null,
            'city' => null,
            'country' => null,
            'location' => null,
            'address' => null,
            'phone' => null,
            'email' => null,
            'description' => null,
            'rooms' => null,
            'star_rating' => null,
            'breakfast_included' => false,
            'smoking_rooms' => false,
            'room_types' => [],
            'bed_types' => [],
            'cuisines' => [],
            'features' => [],
            'photos' => [],
            'plans' => [],
            'currency' => 'USD',
        ];

        $planNameColumns = [];
        $planPriceColumns = [];

        // Detect vertical key/value layout (first column = field name, second = value)
        $keys = array_keys($headerRow);
        $firstKey = $keys[0] ?? null;
        $secondKey = $keys[1] ?? null;
        $verticalScore = 0;
        $checkRows = array_slice($rows, 0, 12);
        foreach ($checkRows as $r) {
            $a = trim((string) ($r[$firstKey] ?? ''));
            $b = trim((string) ($r[$secondKey] ?? ''));
            if ($a !== '' && $b !== '') $verticalScore++;
        }

        if ($verticalScore / max(1, count($checkRows)) >= 0.6) {
            // treat as vertical key/value sheet
            $fieldMap = [
                $this->normalizeHeader('نام هتل') => 'name',
                $this->normalizeHeader('نام') => 'name',
                $this->normalizeHeader('شهر') => 'city',
                $this->normalizeHeader('شه') => 'city',
                $this->normalizeHeader('کشور') => 'country',
                $this->normalizeHeader('آدرس') => 'address',
                $this->normalizeHeader('نشانی') => 'address',
                $this->normalizeHeader('تلفن') => 'phone',
                $this->normalizeHeader('شماره تلفن') => 'phone',
                $this->normalizeHeader('ایمیل') => 'email',
                $this->normalizeHeader('پست الکترونیکی') => 'email',
                $this->normalizeHeader('توضیحات') => 'description',
                $this->normalizeHeader('شرح') => 'description',
                $this->normalizeHeader('تعداد اتاق') => 'rooms',
                $this->normalizeHeader('تعداد اتاق‌ها') => 'rooms',
                $this->normalizeHeader('رده هتل') => 'star_rating',
                $this->normalizeHeader('رده') => 'star_rating',
                $this->normalizeHeader('ویژگی') => 'features',
                $this->normalizeHeader('ویژگی‌ها') => 'features',
                $this->normalizeHeader('امکانات') => 'features',
                $this->normalizeHeader('واحد پول') => 'currency',
                $this->normalizeHeader('ارز') => 'currency',
                $this->normalizeHeader('اتاق ها') => 'room_types',
                $this->normalizeHeader('نوع اتاق') => 'room_types',
                $this->normalizeHeader('تخت ها') => 'bed_types',
                $this->normalizeHeader('قیمت') => 'prices',
                $this->normalizeHeader('صبحانه') => 'breakfast_included',
                $this->normalizeHeader('سیگار') => 'smoking_rooms',
            ];

            foreach ($rows as $row) {
                $rawKey = trim((string) ($row[$firstKey] ?? ''));
                $rawVal = trim((string) ($row[$secondKey] ?? ''));
                if ($rawKey === '') continue;
                $nKey = $this->normalizeHeader($rawKey);
                if (isset($fieldMap[$nKey])) {
                    $mapped = $fieldMap[$nKey];
                    if (in_array($mapped, ['features', 'room_types', 'bed_types', 'cuisines', 'photos', 'prices'])) {
                        $hotel[$mapped] = array_filter($this->splitArrayValue($rawVal));
                        continue;
                    }
                    if ($mapped === 'breakfast_included' || $mapped === 'smoking_rooms') {
                        $hotel[$mapped] = $this->parseBoolean($rawVal);
                        continue;
                    }
                    if ($mapped === 'rooms' || $mapped === 'star_rating') {
                        $hotel[$mapped] = is_numeric($rawVal) ? (int) $rawVal : null;
                        continue;
                    }
                    if ($mapped === 'currency') {
                        $hotel['currency'] = strtoupper(substr($rawVal, 0, 3)) ?: $hotel['currency'];
                        continue;
                    }
                    $hotel[$mapped] = $rawVal;
                } else {
                    // unknown key: if it looks like phone/address/email, try heuristics
                    $val = $rawVal;
                    if (filter_var($val, FILTER_VALIDATE_EMAIL)) {
                        $hotel['email'] = $val;
                    } elseif (preg_match('/\+?\d[\d\s\-\(\)]+/', $val)) {
                        $hotel['phone'] = $val;
                    } else {
                        // append unknown fields to description
                        $hotel['description'] = trim(($hotel['description'] ?? '') . "\n{$rawKey}: {$val}");
                    }
                }
            }

            $hotel = array_filter($hotel, fn($value) => $value !== null && $value !== [] && $value !== '');
            return $hotel;
        }

        foreach ($headerRow as $column => $title) {
            $header = $this->normalizeHeader($title);
            $value = trim((string) ($firstDataRow[$column] ?? ''));
            if ($value === '') {
                continue;
            }

            if ($this->isHotelNameHeader($header)) {
                $hotel['name'] = $value;
                continue;
            }
            if ($this->isHotelTypeHeader($header)) {
                $hotel['hotel_type'] = $value;
                continue;
            }
            if ($this->isCityHeader($header)) {
                $hotel['city'] = $value;
                continue;
            }
            if ($this->isCountryHeader($header)) {
                $hotel['country'] = $value;
                continue;
            }
            if ($this->isLocationHeader($header)) {
                $hotel['location'] = $value;
                continue;
            }
            if ($this->isAddressHeader($header)) {
                $hotel['address'] = $value;
                continue;
            }
            if ($this->isPhoneHeader($header)) {
                $hotel['phone'] = $value;
                continue;
            }
            if ($this->isEmailHeader($header)) {
                $hotel['email'] = $value;
                continue;
            }
            if ($this->isDescriptionHeader($header)) {
                $hotel['description'] = $value;
                continue;
            }
            if ($this->isRoomsHeader($header)) {
                $hotel['rooms'] = is_numeric($value) ? (int) $value : null;
                continue;
            }
            if ($this->isStarRatingHeader($header)) {
                $hotel['star_rating'] = is_numeric($value) ? (int) $value : null;
                continue;
            }
            if ($this->isBreakfastHeader($header)) {
                $hotel['breakfast_included'] = $this->parseBoolean($value);
                continue;
            }
            if ($this->isSmokingHeader($header)) {
                $hotel['smoking_rooms'] = $this->parseBoolean($value);
                continue;
            }
            if ($this->isRoomTypesHeader($header)) {
                $hotel['room_types'] = array_filter($this->splitArrayValue($value));
                continue;
            }
            if ($this->isBedTypesHeader($header)) {
                $hotel['bed_types'] = array_filter($this->splitArrayValue($value));
                continue;
            }
            if ($this->isCuisinesHeader($header)) {
                $hotel['cuisines'] = array_filter($this->splitArrayValue($value));
                continue;
            }
            if ($this->isFeaturesHeader($header)) {
                $hotel['features'] = array_filter($this->splitArrayValue($value));
                continue;
            }
            if ($this->isPhotoHeader($header)) {
                $hotel['photos'] = array_filter($this->splitArrayValue($value));
                continue;
            }
            if ($this->isCurrencyHeader($header)) {
                $hotel['currency'] = strtoupper(substr($value, 0, 3));
                continue;
            }
            if ($this->isPlanNameHeader($header)) {
                $planNameColumns[$column] = $value;
                continue;
            }
            if ($this->isPlanPriceHeader($header)) {
                $planPriceColumns[$column] = $value;
                continue;
            }
            if ($this->isPriceHeader($header)) {
                $hotel['prices'] = array_filter($this->splitArrayValue($value));
                continue;
            }
        }

        $hotelsPlans = [];
        foreach ($planNameColumns as $column => $name) {
            if ($name === '') {
                continue;
            }
            $price = null;
            foreach ($planPriceColumns as $priceColumn => $priceValue) {
                if ($priceColumn === $column || $this->hasSimilarPlanColumn($column, $priceColumn, $headerRow)) {
                    $price = $this->normalizeNumber($priceValue);
                    break;
                }
            }
            $hotelsPlans[] = ['name' => $name, 'price' => $price !== null ? $price : 0];
        }

        $hotel['plans'] = $hotelsPlans;
        $hotel = array_filter($hotel, fn($value) => $value !== null && $value !== [] && $value !== '');

        return $hotel;
    }

    private function findBestHotelSheet($spreadsheet)
    {
        $bestSheet = $spreadsheet->getSheet(0);
        $bestScore = -1;
        foreach ($spreadsheet->getAllSheets() as $sheet) {
            $rows = $sheet->toArray(null, true, true, true);
            if (count($rows) < 1) {
                continue;
            }
            $headerRow = array_shift($rows);
            $score = 0;
            foreach ($headerRow as $cell) {
                $header = $this->normalizeHeader($cell);
                if ($header === '') {
                    continue;
                }
                if ($this->isHotelNameHeader($header) || $this->isCityHeader($header) || $this->isCountryHeader($header)) {
                    $score += 5;
                }
                if ($this->isAddressHeader($header) || $this->isPhoneHeader($header) || $this->isEmailHeader($header)) {
                    $score += 2;
                }
                if ($this->isRoomTypesHeader($header) || $this->isBedTypesHeader($header) || $this->isFeaturesHeader($header)) {
                    $score += 1;
                }
            }
            if ($score > $bestScore) {
                $bestScore = $score;
                $bestSheet = $sheet;
            }
        }

        return $bestSheet;
    }

    private function normalizeHeader(?string $value): string
    {
        if ($value === null) {
            return '';
        }
        // preserve Unicode letters and numbers, collapse separators to single space
        $clean = preg_replace('/[^\p{L}\p{N}]+/u', ' ', $value);
        return mb_strtolower(trim($clean), 'UTF-8');
    }

    private function parseBoolean(string $value): bool
    {
        $value = strtolower(trim($value));
        return in_array($value, ['1', 'yes', 'true', 'y', 'ok', 'included', 'available'], true);
    }

    private function splitArrayValue(string $value): array
    {
        return array_map('trim', preg_split('/[,;|\\n\\r]+/', $value));
    }

    private function normalizeNumber(string $value): ?float
    {
        $clean = preg_replace('/[^0-9.\-]/', '', $value);
        if ($clean === '' || $clean === '-' || $clean === '.') {
            return null;
        }
        return (float) $clean;
    }

    private function hasSimilarPlanColumn(string $nameColumn, string $priceColumn, array $headerRow): bool
    {
        $nameHeader = $this->normalizeHeader($headerRow[$nameColumn] ?? '');
        $priceHeader = $this->normalizeHeader($headerRow[$priceColumn] ?? '');
        return str_contains($nameHeader, 'plan') && str_contains($priceHeader, 'price');
    }

    private function isHotelNameHeader(string $header): bool
    {
        return preg_match('/\b(hotel name|name|property name|hotel)\b/', $header);
    }

    private function isHotelTypeHeader(string $header): bool
    {
        return preg_match('/\b(hotel type|type|accommodation type|property type)\b/', $header);
    }

    private function isCityHeader(string $header): bool
    {
        return preg_match('/\b(city|town|municipality)\b/', $header);
    }

    private function isCountryHeader(string $header): bool
    {
        return preg_match('/\b(country|nation)\b/', $header);
    }

    private function isLocationHeader(string $header): bool
    {
        return preg_match('/\b(location|area|district|neighborhood|region)\b/', $header);
    }

    private function isAddressHeader(string $header): bool
    {
        return preg_match('/\b(address|street|road|postal address)\b/', $header);
    }

    private function isPhoneHeader(string $header): bool
    {
        return preg_match('/\b(phone|telephone|mobile|contact number)\b/', $header);
    }

    private function isEmailHeader(string $header): bool
    {
        return preg_match('/\b(email|e-mail|contact email)\b/', $header);
    }

    private function isDescriptionHeader(string $header): bool
    {
        return preg_match('/\b(description|details|summary|about)\b/', $header);
    }

    private function isRoomsHeader(string $header): bool
    {
        return preg_match('/\b(room count|rooms|number of rooms|room number)\b/', $header);
    }

    private function isStarRatingHeader(string $header): bool
    {
        return preg_match('/\b(star rating|stars|rating)\b/', $header);
    }

    private function isBreakfastHeader(string $header): bool
    {
        return preg_match('/\b(breakfast|breakfast included|meal included)\b/', $header);
    }

    private function isSmokingHeader(string $header): bool
    {
        return preg_match('/\b(smoking|smoking rooms|smoke)\b/', $header);
    }

    private function isRoomTypesHeader(string $header): bool
    {
        return preg_match('/\b(room types|room type|rooms type)\b/', $header);
    }

    private function isBedTypesHeader(string $header): bool
    {
        return preg_match('/\b(bed types|bed type|beds type)\b/', $header);
    }

    private function isCuisinesHeader(string $header): bool
    {
        return preg_match('/\b(cuisines|cuisine|food types|food)\b/', $header);
    }

    private function isFeaturesHeader(string $header): bool
    {
        return preg_match('/\b(features|amenities|facilities|services)\b/', $header);
    }

    private function isPhotoHeader(string $header): bool
    {
        return preg_match('/\b(photo|image|photos|images|gallery)\b/', $header);
    }

    private function isCurrencyHeader(string $header): bool
    {
        return preg_match('/\b(currency|price currency|curr)\b/', $header);
    }

    private function isPlanNameHeader(string $header): bool
    {
        return preg_match('/\b(plan.*name|name.*plan|plan name|rate name|package name)\b/', $header);
    }

    private function isPlanPriceHeader(string $header): bool
    {
        return preg_match('/\b(plan.*price|price.*plan|plan price|rate price|package price)\b/', $header);
    }

    private function isPriceHeader(string $header): bool
    {
        return preg_match('/\b(prices|price list|price)\b/', $header) && !str_contains($header, 'plan');
    }
}
