<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('metodo_pago', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('paciente')->cascadeOnDelete();
            $table->string('tipo', 10);                       // tarjeta | qr
            $table->string('alias', 60);                      // titular (tarjeta) o descripción (qr)
            $table->string('marca', 20)->nullable();
            $table->string('ultimos4', 4)->nullable();        // nunca se guarda el número completo
            $table->unsignedTinyInteger('vence_mes')->nullable();
            $table->unsignedSmallInteger('vence_anio')->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();
        });

        Schema::create('plan_pago', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('paciente');
            $table->string('descripcion', 150);
            $table->decimal('monto_total', 10, 2);
            $table->unsignedTinyInteger('num_cuotas');
            $table->date('fecha_inicio');
            $table->string('estado', 15)->default('activo');  // activo | completado | cancelado
            $table->foreignId('creado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cuota', function (Blueprint $table) {
            $table->id();
            $table->foreignId('plan_pago_id')->constrained('plan_pago')->cascadeOnDelete();
            $table->unsignedTinyInteger('numero');
            $table->date('fecha_vencimiento');
            $table->decimal('monto', 10, 2);
            $table->string('estado', 15)->default('pendiente'); // pendiente | pagada | cancelada
            $table->timestamp('pagada_en')->nullable();
            $table->timestamps();

            $table->unique(['plan_pago_id', 'numero']);
        });

        Schema::create('transaccion', function (Blueprint $table) {
            $table->id();
            $table->foreignId('paciente_id')->constrained('paciente');
            $table->foreignId('metodo_pago_id')->nullable()->constrained('metodo_pago')->nullOnDelete();
            $table->foreignId('cuota_id')->nullable()->constrained('cuota')->nullOnDelete();
            $table->string('concepto', 150);
            $table->decimal('monto', 10, 2);
            $table->string('estado', 15);                     // aprobada | rechazada | pendiente
            $table->string('referencia', 30)->unique();
            $table->string('motivo', 150)->nullable();
            $table->foreignId('creado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transaccion');
        Schema::dropIfExists('cuota');
        Schema::dropIfExists('plan_pago');
        Schema::dropIfExists('metodo_pago');
    }
};