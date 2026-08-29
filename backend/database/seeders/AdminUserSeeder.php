<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $accounts = [
            ['name' => 'Reza', 'email' => 'reza@example.com', 'username' => 'reza', 'password' => 'Reza#2026!', 'account_type' => 'sabat_admin'],
            ['name' => 'Amirabbas', 'email' => 'amirabbas@example.com', 'username' => 'amirabbas', 'password' => 'AmirAbbas#2026!', 'account_type' => 'sabat_admin'],
            ['name' => 'Soad', 'email' => 'soad@example.com', 'username' => 'soad', 'password' => 'Soad#2026!', 'account_type' => 'sabat_admin'],
            ['name' => 'Hossein', 'email' => 'hossein@example.com', 'username' => 'hossein', 'password' => 'Hossein#2026!', 'account_type' => 'sabat_admin'],
            ['name' => 'AliSept', 'email' => 'alisept@example.com', 'username' => 'alisept', 'password' => 'AliSept#2026!', 'account_type' => 'sabat_admin'],
            ['name' => 'Ramin', 'email' => 'ramin@example.com', 'username' => 'ramin', 'password' => 'Ramin#2026!', 'account_type' => 'sabat_admin'],
        ];

        foreach ($accounts as $account) {
            User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'username' => $account['username'],
                    'password' => Hash::make($account['password']),
                    'account_type' => $account['account_type'],
                    'status' => 'active',
                    'email_verified_at' => now(),
                ]
            );
        }
    }
}
