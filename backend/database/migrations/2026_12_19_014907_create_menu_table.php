<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu', function (Blueprint $table) {
            $table->id();
            $table->foreignId('padre_id')->nullable()->constrained('menu')->nullOnDelete();
            $table->string('nombre', 80);
            $table->string('ruta', 150)->nullable();
            $table->string('icono', 50)->nullable();
            $table->unsignedSmallInteger('orden')->default(0);
            // El ítem se muestra solo a los roles que tengan este permiso
            $table->foreignId('permiso_id')->nullable()->constrained('permiso')->nullOnDelete();
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu');
    }
};