<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('portal_aplikasi', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('category', 50)->default('internal');
            $table->text('description')->nullable();
            $table->string('url')->nullable();
            $table->string('logo')->nullable();
            $table->string('audience', 120)->nullable();
            $table->boolean('external')->default(true);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('urutan')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('portal_aplikasi');
    }
};
