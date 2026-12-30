<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BitacoraController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $consulta = DB::table('bitacora_acceso as b')
            ->leftJoin('users as u', 'u.id', '=', 'b.user_id')
            ->select(
                'b.id', 'b.evento', 'b.ip', 'b.recurso', 'b.metodo', 'b.codigo_http',
                'b.email_intento', 'b.created_at', 'u.name as usuario', 'u.email as usuario_email'
            )
            ->orderByDesc('b.id');

        $eventos = ['login_exitoso', 'login_fallido', 'logout', 'acceso_recurso', 'acceso_denegado'];
        if (in_array($request->query('evento'), $eventos, true)) {
            $consulta->where('b.evento', $request->query('evento'));
        }
        if ($request->filled('desde')) {
            $consulta->whereDate('b.created_at', '>=', $request->query('desde'));
        }
        if ($request->filled('hasta')) {
            $consulta->whereDate('b.created_at', '<=', $request->query('hasta'));
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('b.ip', 'ilike', "%{$q}%")
                  ->orWhere('b.recurso', 'ilike', "%{$q}%")
                  ->orWhere('b.email_intento', 'ilike', "%{$q}%")
                  ->orWhere('u.name', 'ilike', "%{$q}%")
                  ->orWhere('u.email', 'ilike', "%{$q}%");
            });
        }

        $pagina = $consulta->paginate(15)->through(fn ($r) => [
            'id'          => $r->id,
            'fecha_hora'  => Carbon::parse($r->created_at)->format('d/m/Y H:i:s'),
            'evento'      => $r->evento,
            'usuario'     => $r->usuario ?? $r->email_intento,
            'ip'          => $r->ip,
            'recurso'     => $r->recurso,
            'metodo'      => $r->metodo,
            'codigo_http' => $r->codigo_http,
        ]);

        return response()->json($pagina);
    }
}