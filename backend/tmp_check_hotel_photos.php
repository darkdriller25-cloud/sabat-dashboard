<?php
require __DIR__.'/vendor/autoload.php';
$app = require __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$missing = [];
foreach(App\Models\Hotel::all() as $hotel) {
    $photos = $hotel->photos;
    if (!is_array($photos)) continue;
    foreach ($photos as $photo) {
        if (!is_string($photo)) continue;
        $path = preg_replace('/^\/+(storage\/)?/i', '', $photo);
        $exists = file_exists(__DIR__.'/storage/app/public/'.ltrim($path, '/'));
        if (!$exists) {
            $missing[] = ['id' => $hotel->id, 'photo' => $photo];
        }
    }
}
echo json_encode(['missing' => $missing, 'missing_count' => count($missing)], JSON_UNESCAPED_SLASHES|JSON_PRETTY_PRINT);
