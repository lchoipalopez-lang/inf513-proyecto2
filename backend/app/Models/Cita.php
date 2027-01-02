<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cita extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'cita';

    protected $fillable = ['paciente_id', 'horario_id', 'estudiante_id', 'fecha', 'hora', 'estado', 'motivo', 'creado_por'];

    protected function casts(): array
    {
        return ['fecha' => 'date'];
    }

    public function paciente()
    {
        return $this->belongsTo(Paciente::class, 'paciente_id');
    }

    public function horario()
    {
        return $this->belongsTo(Horario::class, 'horario_id');
    }

    public function estudiante()
    {
        return $this->belongsTo(Estudiante::class, 'estudiante_id');
    }
}
