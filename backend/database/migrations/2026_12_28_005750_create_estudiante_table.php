<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('estudiante', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('registro', 20)->unique();          // registro universitario
            $table->string('nombres', 80);
            $table->string('apellidos', 80);
            $table->string('ci', 20)->unique();
            $table->string('telefono', 20)->nullable();
            $table->string('condicion', 20)->default('regular'); // regular | interno
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('estudiante');
    }
};