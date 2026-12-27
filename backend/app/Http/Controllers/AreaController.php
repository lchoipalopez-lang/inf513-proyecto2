<?php

namespace App\Http\Controllers;

use App\Http\Requests\AreaRequest;
use App\Models\Area;
use Illuminate\Http\JsonResponse;

class AreaController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Area::withCount(['docentes as docentes_activos' => fn ($q) => $q->where('activo', true)])
                ->orderBy('nombre')
                ->get()
                ->map(fn (Area $a) => $this->formato($a))
        );
    }

    public function store(AreaRequest $request): JsonResponse
    {
        $area = Area::create($request->validated() + ['activo' => true]);

        return response()->json($this->formato($area), 201);
    }

    public function update(AreaRequest $request, Area $area): JsonResponse
    {
        $area->update($request->validated());

        return response()->json($this->formato($area));
    }

    public function cambiarEstado(Area $area): JsonResponse
    {
        if ($area->activo && $area->docentes()->where('activo', true)->exists()) {
            return response()->json(['message' => 'No se puede desactivar un área que tiene docentes activos.'], 422);
        }

        $area->activo = ! $area->activo;
        $area->save();

        return response()->json($this->formato($area));
    }

    private function formato(Area $a): array
    {
        return [
            'id'               => $a->id,
            'nombre'           => $a->nombre,
            'descripcion'      => $a->descripcion,
            'activo'           => (bool) $a->activo,
            'docentes_activos' => (int) ($a->docentes_activos ?? 0),
        ];
    }
}