<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Docente extends Model
{
    use \App\Models\Concerns\Auditable;
    protected $table = 'docente';

    protected $fillable = ['user_id', 'area_id', 'nombres', 'apellidos', 'ci', 'telefono', 'activo'];

    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }

    public function area()
    {
        return $this->belongsTo(Area::class, 'area_id');
    }

    public function usuario()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}