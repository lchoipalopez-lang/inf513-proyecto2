<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cita', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('paciente');
            $table->foreignId('horario_id')->constrained('horario');
            $table->foreignId('estudiante_id')->constrained('estudiante');
            $table->date('fecha');
            $table->time('hora');
            $table->string('estado', 20)->default('programada');  // programada | atendida | cancelada | no_asistio
            $table->string('motivo')->nullable();
            $table->foreignId('creado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('fecha');
            $table->index(['estudiante_id', 'fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cita');
    }
};