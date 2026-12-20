<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $permisos = DB::table('rol_permiso')
            ->join('permiso', 'permiso.id', '=', 'rol_permiso.permiso_id')
            ->where('rol_permiso.rol_id', $user->rol_id)
            ->pluck('permiso.nombre');

        // Visible para todos los roles con acceso al panel
        $datos = [
            'visitas_totales' => (int) DB::table('visita')->sum('total'),
            'paginas_top'     => DB::table('visita')->orderByDesc('total')->limit(5)->get(['pagina', 'total']),
        ];

        if ($permisos->contains('bitacora.ver')) {
            $hoy = now()->startOfDay();

            $datos['logins_exitosos_hoy'] = DB::table('bitacora_acceso')
                ->where('evento', 'login_exitoso')->where('created_at', '>=', $hoy)->count();
            $datos['logins_fallidos_hoy'] = DB::table('bitacora_acceso')
                ->where('evento', 'login_fallido')->where('created_at', '>=', $hoy)->count();
            $datos['accesos_denegados'] = DB::table('bitacora_acceso')
                ->where('evento', 'acceso_denegado')->count();

            $filas = DB::table('bitacora_acceso')
                ->selectRaw("to_char(created_at, 'YYYY-MM-DD') as dia, evento, count(*) as total")
                ->where('created_at', '>=', now()->subDays(6)->startOfDay())
                ->whereIn('evento', ['login_exitoso', 'login_fallido'])
                ->groupBy('dia', 'evento')
                ->get();

            $dias = [];
            for ($i = 6; $i >= 0; $i--) {
                $d = now()->subDays($i)->toDateString();
                $dias[$d] = ['dia' => $d, 'exitosos' => 0, 'fallidos' => 0];
            }
            foreach ($filas as $f) {
                if (isset($dias[$f->dia])) {
                    $campo = $f->evento === 'login_exitoso' ? 'exitosos' : 'fallidos';
                    $dias[$f->dia][$campo] = (int) $f->total;
                }
            }
            $datos['accesos_por_dia'] = array_values($dias);

            $datos['recursos_top'] = DB::table('bitacora_acceso')
                ->selectRaw('recurso, count(*) as total')
                ->where('evento', 'acceso_recurso')
                ->whereNotNull('recurso')
                ->groupBy('recurso')
                ->orderByDesc('total')
                ->limit(5)
                ->get();
        }

        if ($permisos->contains('usuarios.gestionar')) {
            $datos['usuarios_activos'] = DB::table('users')->where('activo', true)->count();
            $datos['usuarios_por_rol'] = DB::table('users')
                ->join('rol', 'rol.id', '=', 'users.rol_id')
                ->selectRaw('rol.nombre as rol, count(*) as total')
                ->groupBy('rol.nombre')
                ->orderBy('rol.nombre')
                ->get();
        }

        return response()->json($datos);
    }
}