<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('users') && Schema::hasColumn('users', 'status')) {
            DB::statement("ALTER TABLE `users` MODIFY `status` VARCHAR(50) NOT NULL DEFAULT 'active'");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reverting back to an enum is unsafe once custom values exist.
        if (Schema::hasTable('users') && Schema::hasColumn('users', 'status')) {
            DB::statement("ALTER TABLE `users` MODIFY `status` ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active'");
        }
    }
};
