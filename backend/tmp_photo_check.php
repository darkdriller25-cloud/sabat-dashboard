<?php
require __DIR__.'/vendor/autoload.php';
$app = require __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
foreach(App\Models\Hotel::all() as $hotel) {
    $photos = $hotel->photos;
    if (!is_array($photos)) continue;
    foreach ($photos as $photo) {
        $path = $photo;
        $exists = false;
        if (is_string($photo)) {
            $path = preg_replace('/^(https?:\/\/[^\/]+\/)?\/?storage\//i', '', $photo);
            $exists = file_exists(__DIR__.'/storage/app/public/'.ltrim($path, '/'));
        }
        echo json_encode(['id' => $hotel->id, 'photo' => $photo, 'exists' => $exists], JSON_UNESCAPED_SLASHES)."\n";
    }
}
