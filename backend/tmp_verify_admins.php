<?php

require __DIR__ . '/vendor/autoload.php';

$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$users = App\Models\User::whereIn('username', ['ramin', 'soad', 'hossein', 'ali', 'amirabbas', 'reza'])
    ->pluck('username')
    ->sort()
    ->values()
    ->all();

echo implode(',', $users);
