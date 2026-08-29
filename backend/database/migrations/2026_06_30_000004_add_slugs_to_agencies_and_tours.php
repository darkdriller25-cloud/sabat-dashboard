<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('agencies', function (Blueprint $table) {
            $table->string('slug')->nullable()->unique()->after('name');
        });

        Schema::table('tours', function (Blueprint $table) {
            $table->string('slug')->nullable()->unique()->after('name');
        });

        DB::table('agencies')->orderBy('id')->chunk(100, function ($agencies) {
            foreach ($agencies as $agency) {
                $slug = Str::slug($agency->name) ?: 'agency';
                $original = $slug;
                $counter = 1;

                while (DB::table('agencies')->where('slug', $slug)->exists()) {
                    $slug = $original . '-' . $counter++;
                }

                DB::table('agencies')->where('id', $agency->id)->update(['slug' => $slug]);
            }
        });

        DB::table('tours')->orderBy('id')->chunk(100, function ($tours) {
            foreach ($tours as $tour) {
                $slug = Str::slug($tour->name) ?: 'tour';
                $original = $slug;
                $counter = 1;

                while (DB::table('tours')->where('slug', $slug)->exists()) {
                    $slug = $original . '-' . $counter++;
                }

                DB::table('tours')->where('id', $tour->id)->update(['slug' => $slug]);
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('agencies', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn('slug');
        });

        Schema::table('tours', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn('slug');
        });
    }
};
