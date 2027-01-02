<?php

namespace App\Http\Controllers;

use App\Http\Requests\DocenteRequest;
use App\Models\Docente;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DocenteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $consulta = Docente::with(['area', 'usuario'])->orderBy('apellidos')->orderBy('nombres');

        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('nombres', 'ilike', "%{$q}%")
                  ->orWhere('apellidos', 'ilike', "%{$q}%")
                  ->orWhere('ci', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (Docente $d) => $this->formato($d)));
    }

    public function store(DocenteRequest $request): JsonResponse
    {
        $d = $request->validated();

        $docente = DB::transaction(function () use ($d) {
            $user = User::create([
                'name'     => $d['nombres'] . ' ' . $d['apellidos'],
                'email'    => $d['email'],
                'password' => $d['password'],
                'rol_id'   => Rol::where('nombre', 'Docente')->value('id'),
                'activo'   => true,
            ]);

            return Docente::create([
                'user_id'   => $user->id,
                'area_id'   => $d['area_id'],
                'nombres'   => $d['nombres'],
                'apellidos' => $d['apellidos'],
                'ci'        => $d['ci'],
                'telefono'  => $d['telefono'] ?? null,
                'activo'    => true,
            ]);
        });

        return response()->json($this->formato($docente->load(['area', 'usuario'])), 201);
    }

    public function update(DocenteRequest $request, Docente $docente): JsonResponse
    {
        $d = $request->validated();

        DB::transaction(function () use ($d, $docente) {
            $docente->fill([
                'area_id'   => $d['area_id'],
                'nombres'   => $d['nombres'],
                'apellidos' => $d['apellidos'],
                'ci'        => $d['ci'],
                'telefono'  => $d['telefono'] ?? null,
            ]);

            $nombre = $d['nombres'] . ' ' . $d['apellidos'];

            if ($docente->user_id) {
                // Ya tiene cuenta: se actualizan sus datos de acceso
                $user = $docente->usuario;
                $user->name  = $nombre;
                $user->email = $d['email'];
                if (! empty($d['password'])) {
                    $user->password = $d['password'];
                }
                $user->save();
            } elseif (! empty($d['email'])) {
                // No tenía cuenta: se crea ahora
                $user = User::create([
                    'name'     => $nombre,
                    'email'    => $d['email'],
                    'password' => $d['password'],
                    'rol_id'   => Rol::where('nombre', 'Docente')->value('id'),
                    'activo'   => true,
                ]);
                $docente->user_id = $user->id;
            }

            $docente->save();
        });

        return response()->json($this->formato($docente->load(['area', 'usuario'])));
    }

    public function cambiarEstado(Docente $docente): JsonResponse
    {
        DB::transaction(function () use ($docente) {
            $docente->activo = ! $docente->activo;
            $docente->save();

            if ($docente->user_id) {
                $user = $docente->usuario;
                $user->activo = $docente->activo;
                $user->save();

                // Si se desactiva, se cierran sus sesiones abiertas
                if (! $docente->activo) {
                    $user->tokens()->delete();
                }
            }
        });

        return response()->json($this->formato($docente->load(['area', 'usuario'])));
    }

    private function formato(Docente $d): array
    {
        return [
            'id'           => $d->id,
            'nombres'      => $d->nombres,
            'apellidos'    => $d->apellidos,
            'ci'           => $d->ci,
            'telefono'     => $d->telefono,
            'area_id'      => $d->area_id,
            'area'         => $d->area?->nombre,
            'email'        => $d->usuario?->email,
            'tiene_cuenta' => $d->user_id !== null,
            'activo'       => (bool) $d->activo,
        ];
    }
}