<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Paciente extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'paciente';

    protected $fillable = [
        'tipo', 'nombres', 'apellidos', 'ci', 'fecha_nacimiento', 'sexo',
        'telefono', 'direccion', 'email', 'activo',
    ];

    protected function casts(): array
    {
        return ['activo' => 'boolean', 'fecha_nacimiento' => 'date'];
    }
    public function citas()
    {
        return $this->hasMany(Cita::class, 'paciente_id');
    }
}