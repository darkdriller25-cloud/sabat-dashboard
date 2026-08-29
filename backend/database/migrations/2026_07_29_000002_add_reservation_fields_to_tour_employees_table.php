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
        Schema::table('tour_employees', function (Blueprint $table) {
            $table->date('check_in_date')->nullable()->after('hotel_id');
            $table->date('check_out_date')->nullable()->after('check_in_date');
            $table->string('room_type')->nullable()->after('check_out_date');
            $table->string('reservation_status')->nullable()->after('room_type');
            $table->string('invoice_url', 2048)->nullable()->after('reservation_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tour_employees', function (Blueprint $table) {
            $table->dropColumn([
                'check_in_date',
                'check_out_date',
                'room_type',
                'reservation_status',
                'invoice_url',
            ]);
        });
    }
};
