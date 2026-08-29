<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hotels', function (Blueprint $table) {
            $table->string('city')->nullable()->after('name');
            $table->string('country')->nullable()->after('city');
            $table->string('hotel_type')->nullable()->after('country');
            $table->tinyInteger('star_rating')->unsigned()->nullable()->after('hotel_type');
            $table->text('description')->nullable()->after('email');
            $table->unsignedInteger('rooms')->nullable()->after('description');
            $table->boolean('breakfast_included')->default(false)->after('rooms');
            $table->boolean('smoking_rooms')->default(false)->after('breakfast_included');
            $table->json('room_types')->nullable()->after('smoking_rooms');
            $table->json('plans')->nullable()->after('room_types');
            $table->json('bed_types')->nullable()->after('plans');
            $table->json('cuisines')->nullable()->after('bed_types');
            $table->json('features')->nullable()->after('cuisines');
            $table->json('photos')->nullable()->after('features');
            $table->json('prices')->nullable()->after('photos');
        });
    }

    public function down(): void
    {
        Schema::table('hotels', function (Blueprint $table) {
            $table->dropColumn([
                'city',
                'country',
                'hotel_type',
                'star_rating',
                'description',
                'rooms',
                'breakfast_included',
                'smoking_rooms',
                'room_types',
                'plans',
                'bed_types',
                'cuisines',
                'features',
                'photos',
                'prices',
            ]);
        });
    }
};
