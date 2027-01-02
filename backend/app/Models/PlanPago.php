<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlanPago extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'plan_pago';

    protected $fillable = ['paciente_id', 'descripcion', 'monto_total', 'num_cuotas', 'fecha_inicio', 'estado', 'creado_por'];

    protected function casts(): array
    {
        return ['fecha_inicio' => 'date', 'monto_total' => 'decimal:2'];
    }

    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }

    public function cuotas()
    {
        return $this->hasMany(Cuota::class, 'plan_pago_id')->orderBy('numero');
    }
}
