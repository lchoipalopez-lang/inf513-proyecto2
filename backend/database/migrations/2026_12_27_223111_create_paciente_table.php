<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paciente', function (Blueprint $table) {
            $table->id();
            $table->string('tipo', 20);                       // externo | universitario
            $table->string('nombres', 80);
            $table->string('apellidos', 80);
            $table->string('ci', 20)->unique();
            $table->date('fecha_nacimiento')->nullable();
            $table->string('sexo', 1)->nullable();            // M | F
            $table->string('telefono', 20)->nullable();
            $table->string('direccion')->nullable();
            $table->string('email', 150)->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paciente');
    }
};