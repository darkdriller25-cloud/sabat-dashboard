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
        Schema::create('task_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tour_task_id')->constrained('tour_tasks')->onDelete('cascade');
            $table->foreignId('updated_by_id')->constrained('users')->onDelete('restrict');
            $table->enum('update_type', ['note', 'status_change', 'progress_update', 'comment'])->default('note');
            $table->text('content');
            $table->integer('progress_percentage')->nullable(); // for progress updates
            $table->string('previous_status')->nullable(); // for status changes
            $table->string('new_status')->nullable(); // for status changes
            $table->timestamps();
            $table->index(['tour_task_id', 'created_at']);
            $table->index(['updated_by_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_updates');
    }
};
