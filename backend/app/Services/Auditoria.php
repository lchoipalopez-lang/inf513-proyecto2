<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Auditoria
{
    public static function registrar(string $accion, Model $modelo, ?array $antes = null, ?array $despues = null): void
    {
        DB::table('auditoria')->insert([
            'user_id'    => request()->user()?->id,
            'accion'     => $accion,
            'entidad'    => $modelo->getTable(),
            'entidad_id' => $modelo->getKey(),
            'descripcion' => Str::limit(self::etiqueta($modelo), 190, ''),
            'antes'      => $antes === null ? null : json_encode($antes, JSON_UNESCAPED_UNICODE),
            'despues'    => $despues === null ? null : json_encode($despues, JSON_UNESCAPED_UNICODE),
            'ip'         => app()->runningInConsole() ? null : request()->ip(),
        ]);
    }

    private static function etiqueta(Model $m): string
    {
        $a = $m->getAttributes();

        if (isset($a['apellidos'], $a['nombres'])) {
            return $a['apellidos'] . ', ' . $a['nombres'];
        }
        foreach (['name', 'nombre', 'referencia', 'factura_numero', 'alias', 'descripcion', 'concepto'] as $campo) {
            if (! empty($a[$campo])) {
                return (string) $a[$campo];
            }
        }

        return $m->getTable() . ' #' . $m->getKey();
    }
}