<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pago', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('paciente');
            $table->string('concepto', 150);
            $table->decimal('monto', 10, 2);
            $table->string('factura_numero', 30);
            $table->date('fecha_pago');
            $table->string('origen', 15)->default('caja');        // caja | simulado (para el módulo simulado)
            $table->string('estado', 15)->default('registrado');  // registrado | anulado
            $table->string('motivo_anulacion')->nullable();
            $table->foreignId('registrado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('anulado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('fecha_pago');
            $table->index('factura_numero');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pago');
    }
};