<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VisitaController extends Controller
{
    public function registrar(Request $request): JsonResponse
    {
        $datos = $request->validate(
            [
                'pagina' => ['required', 'string', 'max:150', 'regex:/^\/[A-Za-z0-9\/_-]*$/'],
            ],
            [
                'pagina.required' => 'Debe indicar la página visitada.',
                'pagina.max'      => 'La página no puede superar los 150 caracteres.',
                'pagina.regex'    => 'La página indicada no es válida.',
            ]
        );

        $ahora = now();

        // Si la página no existe se crea con 1; si existe, suma 1 de forma atómica
        DB::table('visita')->upsert(
            [['pagina' => $datos['pagina'], 'total' => 1, 'created_at' => $ahora, 'updated_at' => $ahora]],
            ['pagina'],
            ['total' => DB::raw('"visita"."total" + 1'), 'updated_at' => $ahora]
        );

        $total = DB::table('visita')->where('pagina', $datos['pagina'])->value('total');

        return response()->json(['pagina' => $datos['pagina'], 'total' => $total]);
    }
}