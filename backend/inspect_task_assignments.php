<?php
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$tasks = App\Models\TourTask::with('assignedUsers')->whereHas('assignedUsers')->take(5)->get();
foreach ($tasks as $task) {
    $users = [];
    foreach ($task->assignedUsers as $u) {
        $users[] = ['id' => $u->id, 'name' => $u->name];
    }
    echo json_encode(['id' => $task->id, 'assigned_to_id' => $task->assigned_to_id, 'assignedUsers' => $users], JSON_UNESCAPED_UNICODE) . "\n";
}
