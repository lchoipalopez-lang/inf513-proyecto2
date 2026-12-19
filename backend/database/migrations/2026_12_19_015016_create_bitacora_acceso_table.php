<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bitacora_acceso', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('email_intento', 150)->nullable();   // correo escrito en un login fallido
            $table->string('evento', 30);                       // login_exitoso, login_fallido, logout, acceso_recurso
            $table->string('ip', 45);
            $table->text('user_agent')->nullable();
            $table->string('recurso', 200)->nullable();         // ruta visitada
            $table->string('metodo', 10)->nullable();           // GET, POST...
            $table->unsignedSmallInteger('codigo_http')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('evento');
            $table->index('recurso');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bitacora_acceso');
    }
};