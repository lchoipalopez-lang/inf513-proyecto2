<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class RegistrarAcceso
{
    // Rutas que se llaman en cada carga de pantalla y solo meten ruido
    private array $omitir = ['api/me', 'api/menu', 'api/logout'];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Se usa el patrón de la ruta (api/usuarios/{usuario}) para agrupar bien los conteos
        $recurso = $request->route()?->uri() ?? $request->path();

        if (! in_array($recurso, $this->omitir, true)) {
            $codigo = $response->getStatusCode();

            DB::table('bitacora_acceso')->insert([
                'user_id'     => $request->user()?->id,
                'evento'      => $codigo === 403 ? 'acceso_denegado' : 'acceso_recurso',
                'ip'          => $request->ip(),
                'user_agent'  => $request->userAgent(),
                'recurso'     => $recurso,
                'metodo'      => $request->method(),
                'codigo_http' => $codigo,
            ]);
        }

        return $response;
    }
}