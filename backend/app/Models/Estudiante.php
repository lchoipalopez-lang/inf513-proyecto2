<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Estudiante extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'estudiante';

    protected $fillable = ['user_id', 'registro', 'nombres', 'apellidos', 'ci', 'telefono', 'condicion', 'activo'];

    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    public function usuario()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}