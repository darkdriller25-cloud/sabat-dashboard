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
        Schema::create('task_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tour_task_id')->constrained('tour_tasks')->onDelete('cascade');
            $table->foreignId('uploaded_by_id')->constrained('users')->onDelete('restrict');
            $table->string('original_name');
            $table->string('file_path');
            $table->string('file_type'); // mime type
            $table->integer('file_size'); // in bytes
            $table->string('file_extension');
            $table->enum('attachment_type', ['document', 'image', 'file'])->default('file');
            $table->timestamps();
            $table->index(['tour_task_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('task_attachments');
    }
};
