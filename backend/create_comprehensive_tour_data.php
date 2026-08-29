<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';

$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
use App\Models\Agency;
use App\Models\Tour;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

function generateUniqueUsername($name) {
    $base = Str::slug($name, '_') ?: 'user';
    $username = $base;
    $suffix = 1;

    while (User::where('username', $username)->exists()) {
        $username = $base . '_' . $suffix;
        $suffix++;
    }

    return $username;
}

// Check if data already exists
$existingAgency = Agency::where('email', 'info@adventure-exp.com')->first();
if ($existingAgency) {
    echo "✓ Data already exists! Using existing agency and tour.\n";
    $agency = $existingAgency;
    $tour = Tour::where('agency_id', $agency->id)->first();
    
    if (!$tour) {
        echo "Creating new tour for existing agency...\n";
    } else {
        echo "Tour already exists (ID: {$tour->id})\n";
        exit;
    }
} else {
    // Create Agency
    $agency = Agency::create([
        'name' => 'Adventure Expeditions Inc.',
        'email' => 'info@adventure-exp.com',
        'phone' => '+1-555-0200',
        'address' => '123 Travel Street',
        'city' => 'San Francisco',
        'country' => 'USA',
        'website' => 'www.adventure-exp.com',
        'contact_person' => 'Jane Smith',
        'status' => 'active'
    ]);

    echo "✓ Agency created: {$agency->name} (ID: {$agency->id})\n";
}

// Update agency admin user with agency_id
$agencyAdmin = User::where('email', 'agency@test.com')->first();
$agencyAdmin->update(['agency_id' => $agency->id]);
echo "✓ Agency admin linked to agency\n";

// Create a comprehensive tour
$tour = Tour::create([
    'name' => 'Summer European Adventure 2024',
    'description' => 'A 10-day journey through Europe visiting Paris, Rome, and Barcelona',
    'location' => 'Paris, Rome, Barcelona',
    'destination_country' => 'Multiple (France, Italy, Spain)',
    'agency_id' => $agency->id,
    'created_by' => User::where('email', 'admin@sabat.com')->first()->id,
    'status' => 'pending_approval',
    'start_date' => '2024-07-01',
    'end_date' => '2024-07-10',
    'total_employees' => 50,
    'budget' => 250000,
]);

echo "✓ Tour created: {$tour->name} (ID: {$tour->id})\n";

// Create 10 employee test users
$employeeData = [
    ['Sarah Johnson', 'sarah.j@company.com'],
    ['Mike Chen', 'mike.c@company.com'],
    ['Lisa Rodriguez', 'lisa.r@company.com'],
    ['James Wilson', 'james.w@company.com'],
    ['Emma Davis', 'emma.d@company.com'],
    ['David Brown', 'david.b@company.com'],
    ['Rachel Green', 'rachel.g@company.com'],
    ['Tom Anderson', 'tom.a@company.com'],
    ['Nina Patel', 'nina.p@company.com'],
    ['Kevin Martinez', 'kevin.m@company.com'],
];

$employees = [];
foreach ($employeeData as $data) {
    $emp = User::create([
        'name' => $data[0],
        'username' => generateUniqueUsername($data[0]),
        'email' => $data[1],
        'password' => Hash::make('EmployeePass123!'),
        'email_verified_at' => now(),
        'account_type' => 'employee',
        'status' => 'active',
        'agency_id' => $agency->id,
    ]);
    $employees[] = $emp;
}

echo "✓ Created " . count($employees) . " employees\n";

// Assign employees to tour
foreach ($employees as $emp) {
    $tour->employees()->create([
        'user_id' => $emp->id,
        'status' => 'registered',
    ]);
}

echo "✓ Assigned all employees to tour\n";

// Create tour tasks
$tasks = [
    [
        'title' => 'Confirm flight bookings',
        'description' => 'Contact airlines and confirm all flight reservations',
        'deadline' => '2024-06-20',
        'priority' => 'high',
        'status' => 'pending',
    ],
    [
        'title' => 'Hotel check-ins prepared',
        'description' => 'Ensure all hotel reservations are confirmed and key cards ready',
        'deadline' => '2024-06-25',
        'priority' => 'high',
        'status' => 'pending',
    ],
    [
        'title' => 'Travel documents verification',
        'description' => 'Check all passports and travel documents are valid',
        'deadline' => '2024-06-15',
        'priority' => 'critical',
        'status' => 'completed',
    ],
    [
        'title' => 'Group orientation meeting',
        'description' => 'Conduct pre-tour orientation with all participants',
        'deadline' => '2024-06-28',
        'priority' => 'high',
        'status' => 'in-progress',
    ],
    [
        'title' => 'Luggage allowance brief',
        'description' => 'Brief all participants on luggage allowance and packing',
        'deadline' => '2024-06-27',
        'priority' => 'medium',
        'status' => 'pending',
    ],
    [
        'title' => 'Emergency contacts collected',
        'description' => 'Collect emergency contact information from all employees',
        'deadline' => '2024-06-22',
        'priority' => 'high',
        'status' => 'completed',
    ],
];

foreach ($tasks as $taskData) {
    $tour->tasks()->create([
        'title' => $taskData['title'],
        'description' => $taskData['description'],
        'deadline' => $taskData['deadline'],
        'priority' => $taskData['priority'],
        'status' => $taskData['status'],
        'assigned_to' => $employees[array_rand($employees)]->id,
    ]);
}

echo "✓ Created " . count($tasks) . " tour tasks\n";

// Create activity log entries
$activityMessages = [
    'Tour created by admin',
    'Agency assigned: Adventure Expeditions Inc.',
    '50 employees added to tour',
    'Budget approved: $250,000',
    'Flight bookings confirmed',
    'Hotel reservations locked in',
    'Travel insurance purchased',
    'Group orientation scheduled',
];

foreach ($activityMessages as $msg) {
    $tour->activityLogs()->create([
        'action' => 'tour_update',
        'description' => $msg,
        'created_by' => User::where('email', 'admin@sabat.com')->first()->id,
    ]);
}

echo "✓ Created " . count($activityMessages) . " activity log entries\n";

// Create sample chat messages
$messages = [
    ['message' => 'Tour is all set! Just waiting for final approvals.', 'sender_id' => User::where('email', 'admin@sabat.com')->first()->id],
    ['message' => 'Great! Our team is excited. When should we start preparing?', 'sender_id' => $agencyAdmin->id],
    ['message' => 'Please start with document verification - deadline is June 15th', 'sender_id' => User::where('email', 'admin@sabat.com')->first()->id],
    ['message' => 'All documents collected and verified ✓', 'sender_id' => $employees[0]->id],
];

foreach ($messages as $msg) {
    $tour->chatMessages()->create([
        'message' => $msg['message'],
        'sender_id' => $msg['sender_id'],
    ]);
}

echo "✓ Created " . count($messages) . " chat messages\n";

echo "\n========================================\n";
echo "✅ TEST DATA SETUP COMPLETE!\n";
echo "========================================\n\n";

echo "Tour Details:\n";
echo "  Name: {$tour->name}\n";
echo "  ID: {$tour->id}\n";
echo "  Status: {$tour->status}\n";
echo "  Budget: \${$tour->budget}\n";
echo "  Employees: " . $tour->employees()->count() . "\n";
echo "  Tasks: " . $tour->tasks()->count() . "\n\n";

echo "Agency Details:\n";
echo "  Name: {$agency->name}\n";
echo "  ID: {$agency->id}\n";
echo "  Email: {$agency->email}\n\n";

echo "Test Accounts:\n";
echo "  Admin: admin@sabat.com / AdminPass123!\n";
echo "  Agency Admin: agency@test.com / AgencyPass123!\n";
echo "  Employees: sarah.j@company.com ... (all with EmployeePass123!)\n\n";

echo "Next Steps:\n";
echo "  1. Login as admin@sabat.com\n";
echo "  2. Go to Admin Dashboard (/dashboard/admin)\n";
echo "  3. Approve the pending tour\n";
echo "  4. View tour details, tasks, employees, etc.\n";
?>
