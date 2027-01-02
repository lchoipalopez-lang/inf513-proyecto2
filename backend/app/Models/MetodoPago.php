<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MetodoPago extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'metodo_pago';

    protected $fillable = ['paciente_id', 'tipo', 'alias', 'marca', 'ultimos4', 'vence_mes', 'vence_anio', 'activo'];

    protected function casts(): array
    {
        return ['activo' => 'boolean', 'vence_mes' => 'integer', 'vence_anio' => 'integer'];
    }

    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }
}