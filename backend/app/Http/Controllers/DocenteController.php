<?php

namespace App\Http\Controllers;

use App\Http\Requests\DocenteRequest;
use App\Models\Docente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DocenteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $consulta = Docente::with('area')->orderBy('apellidos')->orderBy('nombres');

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
        $docente = Docente::create($request->validated() + ['activo' => true]);

        return response()->json($this->formato($docente->load('area')), 201);
    }

    public function update(DocenteRequest $request, Docente $docente): JsonResponse
    {
        $docente->update($request->validated());

        return response()->json($this->formato($docente->load('area')));
    }

    public function cambiarEstado(Docente $docente): JsonResponse
    {
        $docente->activo = ! $docente->activo;
        $docente->save();

        return response()->json($this->formato($docente->load('area')));
    }

    private function formato(Docente $d): array
    {
        return [
            'id'        => $d->id,
            'nombres'   => $d->nombres,
            'apellidos' => $d->apellidos,
            'ci'        => $d->ci,
            'telefono'  => $d->telefono,
            'area_id'   => $d->area_id,
            'area'      => $d->area?->nombre,
            'activo'    => (bool) $d->activo,
        ];
    }
}