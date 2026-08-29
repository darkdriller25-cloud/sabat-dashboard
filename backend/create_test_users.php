<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';

$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\User;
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

// Create Admin user
$admin = User::create([
    'name' => 'Admin User',
    'username' => generateUniqueUsername('Admin User'),
    'email' => 'admin@sabat.com',
    'password' => Hash::make('AdminPass123!'),
    'email_verified_at' => now(),
    'account_type' => 'sabat_admin',
    'status' => 'active'
]);

// Create Agency Admin user
$agency_admin = User::create([
    'name' => 'Agency Manager',
    'username' => generateUniqueUsername('Agency Manager'),
    'email' => 'agency@test.com',
    'password' => Hash::make('AgencyPass123!'),
    'email_verified_at' => now(),
    'account_type' => 'agency_admin',
    'status' => 'active'
]);

// Create Employee user
$employee = User::create([
    'name' => 'Employee',
    'username' => generateUniqueUsername('Employee'),
    'email' => 'employee@test.com',
    'password' => Hash::make('EmployeePass123!'),
    'email_verified_at' => now(),
    'account_type' => 'employee',
    'status' => 'active'
]);

echo "✓ Admin created: admin@sabat.com\n";
echo "✓ Agency Admin created: agency@test.com\n";
echo "✓ Employee created: employee@test.com\n";
?>
