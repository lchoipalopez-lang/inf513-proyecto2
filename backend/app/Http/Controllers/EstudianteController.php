<?php

namespace App\Http\Controllers;

use App\Http\Requests\EstudianteRequest;
use App\Models\Estudiante;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EstudianteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $consulta = Estudiante::with('usuario')->orderBy('apellidos')->orderBy('nombres');

        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('nombres', 'ilike', "%{$q}%")
                  ->orWhere('apellidos', 'ilike', "%{$q}%")
                  ->orWhere('registro', 'ilike', "%{$q}%")
                  ->orWhere('ci', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (Estudiante $e) => $this->formato($e)));
    }

    public function store(EstudianteRequest $request): JsonResponse
    {
        $d = $request->validated();

        $estudiante = DB::transaction(function () use ($d) {
            $user = User::create([
                'name'     => $d['nombres'] . ' ' . $d['apellidos'],
                'email'    => $d['email'],
                'password' => $d['password'],
                'rol_id'   => Rol::where('nombre', 'Estudiante')->value('id'),
                'activo'   => true,
            ]);

            return Estudiante::create([
                'user_id'   => $user->id,
                'registro'  => $d['registro'],
                'nombres'   => $d['nombres'],
                'apellidos' => $d['apellidos'],
                'ci'        => $d['ci'],
                'telefono'  => $d['telefono'] ?? null,
                'condicion' => $d['condicion'],
                'activo'    => true,
            ]);
        });

        return response()->json($this->formato($estudiante->load('usuario')), 201);
    }

    public function update(EstudianteRequest $request, Estudiante $estudiante): JsonResponse
    {
        $d = $request->validated();

        DB::transaction(function () use ($d, $estudiante) {
            $estudiante->update([
                'registro'  => $d['registro'],
                'nombres'   => $d['nombres'],
                'apellidos' => $d['apellidos'],
                'ci'        => $d['ci'],
                'telefono'  => $d['telefono'] ?? null,
                'condicion' => $d['condicion'],
            ]);

            $user = $estudiante->usuario;
            $user->name  = $d['nombres'] . ' ' . $d['apellidos'];
            $user->email = $d['email'];
            if (! empty($d['password'])) {
                $user->password = $d['password'];
            }
            $user->save();
        });

        return response()->json($this->formato($estudiante->load('usuario')));
    }

    public function cambiarEstado(Estudiante $estudiante): JsonResponse
    {
        DB::transaction(function () use ($estudiante) {
            $estudiante->activo = ! $estudiante->activo;
            $estudiante->save();

            $user = $estudiante->usuario;
            $user->activo = $estudiante->activo;
            $user->save();

            // Si se desactiva, se cierran sus sesiones abiertas
            if (! $estudiante->activo) {
                $user->tokens()->delete();
            }
        });

        return response()->json($this->formato($estudiante->load('usuario')));
    }

    private function formato(Estudiante $e): array
    {
        return [
            'id'        => $e->id,
            'registro'  => $e->registro,
            'nombres'   => $e->nombres,
            'apellidos' => $e->apellidos,
            'ci'        => $e->ci,
            'telefono'  => $e->telefono,
            'condicion' => $e->condicion,
            'email'     => $e->usuario?->email,
            'activo'    => (bool) $e->activo,
        ];
    }
}