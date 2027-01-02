<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Transaccion extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'transaccion';

    protected $fillable = [
        'paciente_id', 'metodo_pago_id', 'cuota_id', 'concepto', 'monto',
        'estado', 'referencia', 'motivo', 'creado_por',
    ];

    protected function casts(): array
    {
        return ['monto' => 'decimal:2'];
    }

    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }

    public function metodo()
    {
        return $this->belongsTo(MetodoPago::class, 'metodo_pago_id');
    }
}