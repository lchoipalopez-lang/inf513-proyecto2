<?php

namespace App\Http\Controllers;

use App\Models\Menu;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Paciente;

class BuscadorController extends Controller
{
    public function buscar(Request $request): JsonResponse
    {
        $datos = $request->validate(
            ['q' => ['required', 'string', 'min:2', 'max:60']],
            [
                'q.required' => 'Escriba qué desea buscar.',
                'q.min'      => 'Escriba al menos 2 caracteres.',
                'q.max'      => 'La búsqueda no puede superar los 60 caracteres.',
            ]
        );

        // Se escapan los comodines de LIKE para buscar el texto tal cual
        $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], $datos['q']);
        $patron = '%' . $q . '%';

        $user = $request->user();

        $permisoIds = DB::table('rol_permiso')->where('rol_id', $user->rol_id)->pluck('permiso_id');
        $permisos = DB::table('permiso')->whereIn('id', $permisoIds)->pluck('nombre');

        $resultados = Menu::where('activo', true)
            ->whereIn('permiso_id', $permisoIds)
            ->where('nombre', 'ilike', $patron)
            ->orderBy('orden')
            ->limit(8)
            ->get(['nombre', 'ruta'])
            ->map(fn ($m) => [
                'tipo'    => 'Módulo',
                'titulo'  => $m->nombre,
                'detalle' => null,
                'ruta'    => $m->ruta,
            ]);

        if ($permisos->contains('usuarios.gestionar')) {
            $usuarios = User::where('name', 'ilike', $patron)
                ->orWhere('email', 'ilike', $patron)
                ->limit(5)
                ->get(['name', 'email'])
                ->map(fn ($u) => [
                    'tipo'    => 'Usuario',
                    'titulo'  => $u->name,
                    'detalle' => $u->email,
                    'ruta'    => '/usuarios',
                ]);

            $resultados = $resultados->concat($usuarios);
        }
                        if ($permisos->contains('pacientes.ver')) {
            $pacientes = Paciente::where(function ($w) use ($patron) {
                    $w->where('nombres', 'ilike', $patron)
                      ->orWhere('apellidos', 'ilike', $patron)
                      ->orWhere('ci', 'ilike', $patron);
                })
                ->when(
                    $user->rol?->nombre === 'Estudiante',
                    fn ($q) => $q->whereHas('citas.estudiante', fn ($e) => $e->where('user_id', $user->id))
                )
                ->limit(5)
                ->get(['nombres', 'apellidos', 'ci'])
                ->map(fn ($p) => [
                    'tipo'    => 'Paciente',
                    'titulo'  => $p->apellidos . ', ' . $p->nombres,
                    'detalle' => 'CI ' . $p->ci,
                    'ruta'    => '/pacientes',
                ]);

            $resultados = $resultados->concat($pacientes);
        }
    }
}