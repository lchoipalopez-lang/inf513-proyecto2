<?php

namespace App\Http\Controllers;

use App\Http\Requests\UsuarioRequest;
use App\Models\Rol;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UsuarioController extends Controller
{
    private const CON_MODULO_PROPIO = ['Docente', 'Estudiante'];

    public function roles(): JsonResponse
    {
        return response()->json(
            Rol::where('activo', true)
                ->whereNotIn('nombre', self::CON_MODULO_PROPIO)
                ->orderBy('id')
                ->get(['id', 'nombre'])
        );
    }

    public function index(Request $request): JsonResponse
    {
        $consulta = User::with('rol')->orderBy('name');

        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('name', 'ilike', "%{$q}%")->orWhere('email', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (User $u) => $this->formato($u)));
    }

    public function store(UsuarioRequest $request): JsonResponse
    {
        $d = $request->validated();

        $usuario = User::create([
            'name'     => $d['name'],
            'email'    => $d['email'],
            'rol_id'   => $d['rol_id'],
            'password' => $d['password'],
            'activo'   => true,
        ]);

        return response()->json($this->formato($usuario->load('rol')), 201);
    }

    public function update(UsuarioRequest $request, User $usuario): JsonResponse
    {
        if (in_array($usuario->rol?->nombre, self::CON_MODULO_PROPIO, true)) {
            return response()->json(['message' => 'Este usuario se administra en el módulo de Docentes o de Estudiantes.'], 422);
        }

        $d = $request->validated();

        // Evita que el administrador se quite su propio acceso por error
        if ($usuario->id === $request->user()->id && (int) $d['rol_id'] !== (int) $usuario->rol_id) {
            return response()->json(['message' => 'No puede cambiar su propio rol.'], 422);
        }

        $usuario->fill([
            'name'   => $d['name'],
            'email'  => $d['email'],
            'rol_id' => $d['rol_id'],
        ]);

        if (! empty($d['password'])) {
            $usuario->password = $d['password'];
        }

        $usuario->save();

        return response()->json($this->formato($usuario->load('rol')));
    }

    public function cambiarEstado(Request $request, User $usuario): JsonResponse
    {
        if (in_array($usuario->rol?->nombre, self::CON_MODULO_PROPIO, true)) {
            return response()->json(['message' => 'Este usuario se administra en el módulo de Docentes o de Estudiantes.'], 422);
        }

        if ($usuario->id === $request->user()->id) {
            return response()->json(['message' => 'No puede desactivar su propia cuenta.'], 422);
        }

        $usuario->activo = ! $usuario->activo;
        $usuario->save();

        // Si se desactiva, se cierran sus sesiones abiertas
        if (! $usuario->activo) {
            $usuario->tokens()->delete();
        }

        return response()->json($this->formato($usuario->load('rol')));
    }

    private function formato(User $u): array
    {
        return [
            'id'     => $u->id,
            'name'   => $u->name,
            'email'  => $u->email,
            'rol_id' => $u->rol_id,
            'rol'    => $u->rol?->nombre,
            'activo' => (bool) $u->activo,
        ];
    }
}
