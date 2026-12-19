<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Menu extends Model
{
    protected $table = 'menu';

    protected $fillable = ['padre_id', 'nombre', 'ruta', 'icono', 'orden', 'permiso_id', 'activo'];

    public function hijos()
    {
        return $this->hasMany(Menu::class, 'padre_id')->orderBy('orden');
    }

    public function permiso()
    {
        return $this->belongsTo(Permiso::class, 'permiso_id');
    }
}