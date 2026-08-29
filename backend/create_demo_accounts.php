<?php
require __DIR__ . '/vendor/autoload.php';

$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Agency;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

$agency = Agency::firstOrCreate(
    ['email' => 'agency@example.com'],
    [
        'name' => 'Demo Agency',
        'phone' => '+254700000000',
        'address' => 'Nairobi',
        'city' => 'Nairobi',
        'country' => 'Kenya',
        'contact_person' => 'Demo Agency Admin',
        'subscription_status' => 'active',
    ]
);

$accounts = [
    ['name' => 'Reza', 'email' => 'reza@example.com', 'username' => 'reza', 'password' => 'Reza#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'Amirabbas', 'email' => 'amirabbas@example.com', 'username' => 'amirabbas', 'password' => 'AmirAbbas#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'Soad', 'email' => 'soad@example.com', 'username' => 'soad', 'password' => 'Soad#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'Hossein', 'email' => 'hossein@example.com', 'username' => 'hossein', 'password' => 'Hossein#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'AliSept', 'email' => 'alisept@example.com', 'username' => 'alisept', 'password' => 'AliSept#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'Ramin', 'email' => 'ramin@example.com', 'username' => 'ramin', 'password' => 'Ramin#2026!', 'account_type' => 'sabat_admin', 'agency_id' => null],
    ['name' => 'Agency Admin', 'email' => 'agency.admin@example.com', 'username' => 'soad-agency', 'password' => 'Soad#2026!', 'account_type' => 'agency_admin', 'agency_id' => $agency->id],
    ['name' => 'Employee One', 'email' => 'employee1@example.com', 'username' => 'hossein-employee', 'password' => 'Hossein#2026!', 'account_type' => 'employee', 'agency_id' => $agency->id],
    ['name' => 'Employee Two', 'email' => 'employee2@example.com', 'username' => 'ali-employee', 'password' => 'Ali#2026!', 'account_type' => 'employee', 'agency_id' => $agency->id],
    ['name' => 'Employee Three', 'email' => 'employee3@example.com', 'username' => 'amirabbas-employee', 'password' => 'AmirAbbas#2026!', 'account_type' => 'employee', 'agency_id' => $agency->id],
];

foreach ($accounts as $data) {
    User::updateOrCreate(
        ['email' => $data['email']],
        [
            'name' => $data['name'],
            'username' => $data['username'],
            'password' => Hash::make($data['password']),
            'account_type' => $data['account_type'],
            'agency_id' => $data['agency_id'],
            'status' => 'active',
            'email_verified_at' => now(),
        ]
    );
}

