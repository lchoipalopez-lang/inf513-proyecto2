<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Models\Menu;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            $this->registrar($request, 'login_fallido', $user?->id, $request->email, 401);
            return response()->json(['message' => 'El correo o la contraseña son incorrectos.'], 401);
        }

        if (! $user->activo) {
            $this->registrar($request, 'login_fallido', $user->id, $request->email, 403);
            return response()->json(['message' => 'Su cuenta está desactivada. Comuníquese con el administrador.'], 403);
        }

        $token = $user->createToken('clinica')->plainTextToken;
        $this->registrar($request, 'login_exitoso', $user->id, $user->email, 200);

        return response()->json([
            'token'   => $token,
            'usuario' => $this->datosUsuario($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->registrar($request, 'logout', $user->id, $user->email, 200);
        $user->currentAccessToken()->delete();

        return response()->json(['message' => 'Sesión cerrada correctamente.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->datosUsuario($request->user()));
    }

    public function menu(Request $request): JsonResponse
    {
        $user = $request->user();

        $permisoIds = DB::table('rol_permiso')
            ->where('rol_id', $user->rol_id)
            ->pluck('permiso_id');

        $items = Menu::where('activo', true)
            ->whereIn('permiso_id', $permisoIds)
            ->orderBy('orden')
            ->get(['id', 'nombre', 'ruta', 'icono', 'orden']);

        return response()->json($items);
    }

    private function datosUsuario(User $user): array
    {
        $permisos = DB::table('rol_permiso')
            ->join('permiso', 'permiso.id', '=', 'rol_permiso.permiso_id')
            ->where('rol_permiso.rol_id', $user->rol_id)
            ->pluck('permiso.nombre');

        return [
            'id'       => $user->id,
            'nombre'   => $user->name,
            'email'    => $user->email,
            'rol'      => $user->rol?->nombre,
            'permisos' => $permisos,
        ];
    }

    private function registrar(Request $request, string $evento, ?int $userId, ?string $email, int $codigo): void
    {
        DB::table('bitacora_acceso')->insert([
            'user_id'       => $userId,
            'email_intento' => $email,
            'evento'        => $evento,
            'ip'            => $request->ip(),
            'user_agent'    => $request->userAgent(),
            'recurso'       => $request->path(),
            'metodo'        => $request->method(),
            'codigo_http'   => $codigo,
        ]);
    }
}