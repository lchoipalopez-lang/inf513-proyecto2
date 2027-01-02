<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditoriaController extends Controller
{
    private const ENTIDADES = [
        'users', 'area', 'docente', 'estudiante', 'horario', 'paciente', 'cita',
        'pago', 'metodo_pago', 'plan_pago', 'cuota', 'transaccion',
    ];

    private const ACCIONES = [
        'crear', 'editar', 'activar', 'desactivar', 'cambiar_estado',
        'cambiar_clave', 'eliminar', 'asignar_estudiantes',
    ];

    public function index(Request $request): JsonResponse
    {
        $consulta = DB::table('auditoria as a')
            ->leftJoin('users as u', 'u.id', '=', 'a.user_id')
            ->select('a.*', 'u.name as usuario')
            ->orderByDesc('a.id');

        if (in_array($request->query('entidad'), self::ENTIDADES, true)) {
            $consulta->where('a.entidad', $request->query('entidad'));
        }
        if (in_array($request->query('accion'), self::ACCIONES, true)) {
            $consulta->where('a.accion', $request->query('accion'));
        }
        if ($request->filled('desde')) {
            $consulta->whereDate('a.created_at', '>=', $request->query('desde'));
        }
        if ($request->filled('hasta')) {
            $consulta->whereDate('a.created_at', '<=', $request->query('hasta'));
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('a.descripcion', 'ilike', "%{$q}%")
                  ->orWhere('u.name', 'ilike', "%{$q}%")
                  ->orWhere('u.email', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(15)->through(fn ($r) => [
            'id'          => $r->id,
            'fecha_hora'  => Carbon::parse($r->created_at)->format('d/m/Y H:i:s'),
            'usuario'     => $r->usuario ?? 'Sistema',
            'accion'      => $r->accion,
            'entidad'     => $r->entidad,
            'entidad_id'  => $r->entidad_id,
            'descripcion' => $r->descripcion,
            'antes'       => $r->antes ? json_decode($r->antes, true) : null,
            'despues'     => $r->despues ? json_decode($r->despues, true) : null,
            'ip'          => $r->ip,
        ]));
    }
}