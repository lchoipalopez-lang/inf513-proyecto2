<?php

namespace App\Services;

use App\Models\MetodoPago;
use Illuminate\Support\Str;

class PasarelaSimulada
{
    /**
     * Simula el cobro. No se conecta con ningún banco.
     * Devuelve ['estado' => aprobada|rechazada|pendiente, 'motivo' => ?string].
     */
    public function cobrar(MetodoPago $metodo, float $monto, ?string $cvv): array
    {
        if ($metodo->tipo === 'qr') {
            return ['estado' => 'pendiente', 'motivo' => null];
        }

        $hoy = now();
        if ($metodo->vence_anio < $hoy->year || ($metodo->vence_anio === $hoy->year && $metodo->vence_mes < $hoy->month)) {
            return ['estado' => 'rechazada', 'motivo' => 'Tarjeta vencida.'];
        }
        if ($cvv === '000') {
            return ['estado' => 'rechazada', 'motivo' => 'Código de seguridad incorrecto.'];
        }
        if ($metodo->ultimos4 === '0002') {
            return ['estado' => 'rechazada', 'motivo' => 'Fondos insuficientes.'];
        }
        if ($metodo->ultimos4 === '0069') {
            return ['estado' => 'rechazada', 'motivo' => 'Tarjeta bloqueada por el banco.'];
        }

        return ['estado' => 'aprobada', 'motivo' => null];
    }

    public function referencia(): string
    {
        return 'SIM-' . now()->format('ymd') . '-' . strtoupper(Str::random(6));
    }
}