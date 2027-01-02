<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cuota extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'cuota';

    protected $fillable = ['plan_pago_id', 'numero', 'fecha_vencimiento', 'monto', 'estado', 'pagada_en'];

    protected function casts(): array
    {
        return ['fecha_vencimiento' => 'date', 'monto' => 'decimal:2', 'pagada_en' => 'datetime'];
    }

    public function plan()
    {
        return $this->belongsTo(PlanPago::class, 'plan_pago_id');
    }
}