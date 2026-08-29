<?php
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$hotel = App\Models\Hotel::find(2);
echo json_encode($hotel ? $hotel->toArray() : null, JSON_PRETTY_PRINT);
