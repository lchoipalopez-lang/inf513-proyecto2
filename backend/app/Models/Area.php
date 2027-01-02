<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Area extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'area';

    protected $fillable = ['nombre', 'descripcion', 'activo'];

    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    public function docentes()
    {
        return $this->hasMany(Docente::class, 'area_id');
    }
}