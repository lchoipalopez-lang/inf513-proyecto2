<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('horario', function (Blueprint $table) {
            $table->id();
            $table->string('gestion', 10);                       // ej: 1/2027
            $table->foreignId('area_id')->constrained('area');
            $table->foreignId('docente_id')->constrained('docente');
            $table->unsignedTinyInteger('dia_semana');           // 1 = lunes ... 6 = sábado
            $table->time('hora_inicio');
            $table->time('hora_fin');
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->index(['gestion', 'dia_semana']);
        });

        Schema::create('horario_estudiante', function (Blueprint $table) {
            $table->foreignId('horario_id')->constrained('horario')->cascadeOnDelete();
            $table->foreignId('estudiante_id')->constrained('estudiante')->cascadeOnDelete();
            $table->primary(['horario_id', 'estudiante_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('horario_estudiante');
        Schema::dropIfExists('horario');
    }
};