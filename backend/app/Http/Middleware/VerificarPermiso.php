<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class VerificarPermiso
{
    public function handle(Request $request, Closure $next, string $permiso): Response
    {
        $user = $request->user();

        $tiene = $user && $user->activo && DB::table('rol_permiso')
            ->join('permiso', 'permiso.id', '=', 'rol_permiso.permiso_id')
            ->where('rol_permiso.rol_id', $user->rol_id)
            ->where('permiso.nombre', $permiso)
            ->exists();

        if (! $tiene) {
            return response()->json(['message' => 'No tiene permiso para realizar esta acción.'], 403);
        }

        return $next($request);
    }
}