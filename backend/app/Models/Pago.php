<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pago extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'pago';

    protected $fillable = [
        'paciente_id', 'concepto', 'monto', 'factura_numero', 'fecha_pago',
        'origen', 'estado', 'motivo_anulacion', 'registrado_por', 'anulado_por',
    ];

    protected function casts(): array
    {
        return ['fecha_pago' => 'date', 'monto' => 'decimal:2'];
    }

    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }

    public function registrador()
    {
        return $this->belongsTo(User::class, 'registrado_por');
    }
}