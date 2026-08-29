<?php
// Script to add employees and tasks to existing tour

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Tour;
use App\Models\TourEmployee;
use App\Models\TourTask;

try {
    // Get existing tour
    $tour = Tour::find(1);
    if (!$tour) {
        echo "✗ Tour with ID 1 not found\n";
        exit(1);
    }
    
    echo "✓ Using tour: " . $tour->name . "\n";
    
    // Get or create employees
    $employees = [];
    $employeeEmails = [
        'sarah.j@company.com', 'mike.c@company.com', 'lisa.r@company.com',
        'james.w@company.com', 'emma.d@company.com', 'david.b@company.com',
        'rachel.g@company.com', 'tom.a@company.com', 'nina.p@company.com',
        'kevin.m@company.com'
    ];
    
    foreach ($employeeEmails as $email) {
        $user = User::where('email', $email)->first();
        if ($user) {
            $employees[] = $user->id;
        }
    }
    
    echo "✓ Found " . count($employees) . " existing employees\n";
    
    // Attach employees to tour if not already attached
    foreach ($employees as $userId) {
        $exists = TourEmployee::where('tour_id', $tour->id)
            ->where('user_id', $userId)
            ->exists();
        
        if (!$exists) {
            TourEmployee::create([
                'tour_id' => $tour->id,
                'user_id' => $userId,
                'status' => 'registered',
                'location' => null,
                'room_number' => null,
                'hotel_id' => null,
                'tasks_assigned' => 0,
                'tasks_completed' => 0
            ]);
        }
    }
    
    $employeeCount = TourEmployee::where('tour_id', $tour->id)->count();
    echo "✓ Tour now has " . $employeeCount . " employees assigned\n";
    
    // Create tasks
    $tasks = [
        [
            'title' => 'Confirm flight bookings',
            'description' => 'Verify all flight reservations are confirmed',
            'priority' => 'high'
        ],
        [
            'title' => 'Hotel check-ins prepared',
            'description' => 'Prepare hotel check-in documents',
            'priority' => 'high'
        ],
        [
            'title' => 'Travel documents verification',
            'description' => 'Verify all passports and visas',
            'priority' => 'high'
        ],
        [
            'title' => 'Group orientation meeting',
            'description' => 'Conduct pre-trip orientation',
            'priority' => 'high'
        ],
        [
            'title' => 'Luggage allowance brief',
            'description' => 'Brief team on luggage limits',
            'priority' => 'medium'
        ],
        [
            'title' => 'Emergency contacts collected',
            'description' => 'Collect emergency contact info',
            'priority' => 'high'
        ]
    ];
    
    $existingTaskCount = TourTask::where('tour_id', $tour->id)->count();
    
    foreach ($tasks as $taskData) {
        $exists = TourTask::where('tour_id', $tour->id)
            ->where('title', $taskData['title'])
            ->exists();
        
        if (!$exists) {
            $task = new TourTask();
            $task->tour_id = $tour->id;
            $task->title = $taskData['title'];
            $task->description = $taskData['description'];
            $task->priority = $taskData['priority'];
            $task->assigned_by_id = 4; // admin user
            $task->save();
        }
    }
    
    $newTaskCount = TourTask::where('tour_id', $tour->id)->count();
    echo "✓ Tour now has " . $newTaskCount . " tasks (" . ($newTaskCount - $existingTaskCount) . " new)\n";
    
    echo "\n✓ Test data setup complete!\n";
    echo "  - Tour ID: " . $tour->id . "\n";
    echo "  - Employees: " . $employeeCount . "\n";
    echo "  - Tasks: " . $newTaskCount . "\n";
    
} catch (\Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    echo "  File: " . $e->getFile() . ":" . $e->getLine() . "\n";
    exit(1);
}
