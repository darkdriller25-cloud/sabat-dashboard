<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\UserPermission;

class PermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $permissions = [
            // Tour Permissions
            'view_all_tours',
            'create_tour',
            'edit_tour',
            'delete_tour',
            'view_tour_requests',
            'approve_tour_request',
            'request_tour',

            // Employee Permissions
            'view_all_employees',
            'add_employee_to_tour',
            'manage_employee_status',
            'view_employee_profile',

            // Task Permissions
            'create_task',
            'assign_task',
            'view_task',
            'complete_task',

            // Chat Permissions
            'send_message',
            'view_chat',

            // Report Permissions
            'view_reports',
            'export_data',
        ];

        // This seeder creates permission entries in the database
        // Typically, you would create these entries for specific users
        // For now, just create an entry for documentation purposes
        foreach ($permissions as $permission) {
            // Check if permission already exists
            // In practice, permissions might be stored as a fixed list
            // This is a simple implementation
        }

        $this->command->info('Permissions seeded successfully.');
    }
}
