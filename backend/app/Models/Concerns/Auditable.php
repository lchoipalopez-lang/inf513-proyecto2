<?php

namespace App\Models\Concerns;

use App\Services\Auditoria;
use Illuminate\Support\Arr;

trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(function ($modelo) {
            Auditoria::registrar('crear', $modelo, null, static::auditFiltrar($modelo->getAttributes()));
        });

        static::updated(function ($modelo) {
            $despues = static::auditFiltrar($modelo->getChanges());
            if (! $despues) {
                return;
            }

            $antes = static::auditFiltrar(Arr::only($modelo->getOriginal(), array_keys($despues)));
            $claves = array_keys($despues);

            if ($claves === ['password']) {
                $accion = 'cambiar_clave';
            } elseif ($claves === ['activo']) {
                $accion = $modelo->activo ? 'activar' : 'desactivar';
            } elseif (in_array('estado', $claves, true)) {
                $accion = 'cambiar_estado';
            } else {
                $accion = 'editar';
            }

            Auditoria::registrar($accion, $modelo, $antes, $despues);
        });

        static::deleted(function ($modelo) {
            Auditoria::registrar('eliminar', $modelo, static::auditFiltrar($modelo->getAttributes()), null);
        });
    }

    protected static function auditFiltrar(array $datos): array
    {
        $datos = Arr::except($datos, ['created_at', 'updated_at', 'remember_token']);

        // Las contraseñas nunca se guardan en la auditoría
        if (array_key_exists('password', $datos)) {
            $datos['password'] = '(oculta)';
        }

        return $datos;
    }
}