<?php

namespace App\Http\Controllers;

use App\Models\Area;
use App\Models\Cita;
use App\Models\Docente;
use App\Models\Estudiante;
use App\Models\Paciente;
use App\Models\Pago;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $esEstudiante = $user->rol?->nombre === 'Estudiante';
        $hoy = now()->toDateString();

        $permisos = DB::table('rol_permiso')
            ->join('permiso', 'permiso.id', '=', 'rol_permiso.permiso_id')
            ->where('rol_permiso.rol_id', $user->rol_id)
            ->pluck('permiso.nombre');

        // Visible para todos los roles con acceso al panel
        $datos = [
            'visitas_totales' => (int) DB::table('visita')->sum('total'),
            'paginas_top'     => DB::table('visita')->orderByDesc('total')->limit(5)->get(['pagina', 'total']),
        ];

        // ---------- Citas ----------
        if ($permisos->contains('citas.ver')) {
            $citas = Cita::query();
            if ($esEstudiante) {
                $citas->whereHas('estudiante', fn ($q) => $q->where('user_id', $user->id));
            }

            $datos['citas_hoy'] = (clone $citas)->whereDate('fecha', $hoy)->where('estado', 'programada')->count();
            $datos['citas_proximas'] = (clone $citas)->whereDate('fecha', '>=', $hoy)->where('estado', 'programada')->count();
            $datos['citas_por_estado'] = (clone $citas)
                ->selectRaw('estado, count(*) as total')
                ->groupBy('estado')
                ->get();
            $datos['citas_por_area'] = (clone $citas)
                ->join('horario', 'horario.id', '=', 'cita.horario_id')
                ->join('area', 'area.id', '=', 'horario.area_id')
                ->selectRaw('area.nombre as area, count(*) as total')
                ->groupBy('area.nombre')
                ->orderByDesc('total')
                ->limit(8)
                ->get();
        }

        // ---------- Pacientes ----------
        if ($permisos->contains('pacientes.ver')) {
            $pacientes = Paciente::where('activo', true);
            if ($esEstudiante) {
                $pacientes->whereHas('citas.estudiante', fn ($q) => $q->where('user_id', $user->id));
            }

            $datos['pacientes_activos'] = (clone $pacientes)->count();
            $datos['pacientes_por_tipo'] = (clone $pacientes)
                ->selectRaw('tipo, count(*) as total')
                ->groupBy('tipo')
                ->get();
        }

        // ---------- Personal y estructura ----------
        if ($permisos->contains('estudiantes.ver')) {
            $datos['estudiantes_activos'] = Estudiante::where('activo', true)->count();
        }
        if ($permisos->contains('areas.ver')) {
            $datos['docentes_activos'] = Docente::where('activo', true)->count();
            $datos['areas_activas'] = Area::where('activo', true)->count();
        }

        // ---------- Pagos en Caja ----------
        if ($permisos->contains('pagos.ver')) {
            $pagos = Pago::where('estado', 'registrado');

            $datos['pagos_hoy'] = (float) (clone $pagos)->whereDate('fecha_pago', $hoy)->sum('monto');
            $datos['pagos_mes'] = (float) (clone $pagos)
                ->whereYear('fecha_pago', now()->year)
                ->whereMonth('fecha_pago', now()->month)
                ->sum('monto');
            $datos['pagos_anulados'] = Pago::where('estado', 'anulado')->count();

            $porDia = (clone $pagos)
                ->selectRaw("to_char(fecha_pago, 'YYYY-MM-DD') as dia, sum(monto) as total")
                ->where('fecha_pago', '>=', now()->subDays(6)->toDateString())
                ->groupBy('dia')
                ->get()
                ->pluck('total', 'dia');

            $serie = [];
            for ($i = 6; $i >= 0; $i--) {
                $d = now()->subDays($i)->toDateString();
                $serie[] = ['dia' => $d, 'total' => (float) ($porDia[$d] ?? 0)];
            }
            $datos['pagos_por_dia'] = $serie;
        }

        // ---------- Accesos al sistema ----------
        if ($permisos->contains('bitacora.ver')) {
            $inicio = now()->startOfDay();

            $datos['logins_exitosos_hoy'] = DB::table('bitacora_acceso')
                ->where('evento', 'login_exitoso')->where('created_at', '>=', $inicio)->count();
            $datos['logins_fallidos_hoy'] = DB::table('bitacora_acceso')
                ->where('evento', 'login_fallido')->where('created_at', '>=', $inicio)->count();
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