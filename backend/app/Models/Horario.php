<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Horario extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'horario';

    protected $fillable = ['gestion', 'area_id', 'docente_id', 'dia_semana', 'hora_inicio', 'hora_fin', 'activo'];

    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    public function area()
    {
        return $this->belongsTo(Area::class, 'area_id');
    }

    public function docente()
    {
        return $this->belongsTo(Docente::class, 'docente_id');
    }

    public function estudiantes()
    {
        return $this->belongsToMany(Estudiante::class, 'horario_estudiante', 'horario_id', 'estudiante_id');
    }
}