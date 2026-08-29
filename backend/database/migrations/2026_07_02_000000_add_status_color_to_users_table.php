<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasColumn('users', 'status_color')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('status_color', 7)->nullable()->after('status');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('users', 'status_color')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('status_color');
            });
        }
    }
};
