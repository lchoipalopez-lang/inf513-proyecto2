<?php

namespace App\Http\Controllers;

use App\Http\Requests\HorarioRequest;
use App\Models\Area;
use App\Models\Docente;
use App\Models\Estudiante;
use App\Models\Horario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use App\Services\Auditoria;

class HorarioController extends Controller
{
    private const DIAS = [1 => 'Lunes', 2 => 'Martes', 3 => 'Miércoles', 4 => 'Jueves', 5 => 'Viernes', 6 => 'Sábado'];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $consulta = Horario::with(['area', 'docente', 'estudiantes'])
            ->orderBy('dia_semana')
            ->orderBy('hora_inicio');

        if ($g = trim((string) $request->query('gestion', ''))) {
            $consulta->where('gestion', $g);
        }
        if ($request->filled('area_id')) {
            $consulta->where('area_id', (int) $request->query('area_id'));
        }
        if ($request->filled('dia_semana')) {
            $consulta->where('dia_semana', (int) $request->query('dia_semana'));
        }

        // El estudiante solo ve los bloques en los que está asignado
        if ($user->rol?->nombre === 'Estudiante') {
            $consulta->whereHas('estudiantes', fn ($q) => $q->where('estudiante.user_id', $user->id));
        }

        return response()->json($consulta->get()->map(fn (Horario $h) => $this->formato($h)));
    }

    public function opciones(): JsonResponse
    {
        return response()->json([
            'areas' => Area::where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            'docentes' => Docente::where('activo', true)->orderBy('apellidos')->orderBy('nombres')
                ->get(['id', 'area_id', 'nombres', 'apellidos'])
                ->map(fn ($d) => ['id' => $d->id, 'area_id' => $d->area_id, 'nombre' => $d->apellidos . ', ' . $d->nombres]),
            'estudiantes' => Estudiante::where('activo', true)->orderBy('apellidos')->orderBy('nombres')
                ->get(['id', 'registro', 'nombres', 'apellidos'])
                ->map(fn ($e) => ['id' => $e->id, 'nombre' => $e->apellidos . ', ' . $e->nombres, 'registro' => $e->registro]),
        ]);
    }

    public function store(HorarioRequest $request): JsonResponse
    {
        $horario = Horario::create($request->validated() + ['activo' => true]);

        return response()->json($this->formato($horario->load(['area', 'docente', 'estudiantes'])), 201);
    }

    public function update(HorarioRequest $request, Horario $horario): JsonResponse
    {
        $horario->update($request->validated());

        return response()->json($this->formato($horario->load(['area', 'docente', 'estudiantes'])));
    }

    public function cambiarEstado(Horario $horario): JsonResponse
    {
        if (! $horario->activo && $this->hayChoqueDocente($horario)) {
            return response()->json(['message' => 'No se puede activar: el docente ya tiene un horario que se cruza con este.'], 422);
        }

        $horario->activo = ! $horario->activo;
        $horario->save();

        return response()->json($this->formato($horario->load(['area', 'docente', 'estudiantes'])));
    }

    public function asignarEstudiantes(Request $request, Horario $horario): JsonResponse
    {
        $datos = $request->validate(
            [
                'estudiante_ids'   => ['present', 'array', 'max:30'],
                'estudiante_ids.*' => ['integer', 'distinct', Rule::exists('estudiante', 'id')->where('activo', true)],
            ],
            [
                'estudiante_ids.present'     => 'Indique los estudiantes del horario.',
                'estudiante_ids.max'         => 'Un horario no puede tener más de 30 estudiantes.',
                'estudiante_ids.*.integer'   => 'Uno de los estudiantes no es válido.',
                'estudiante_ids.*.distinct'  => 'Hay un estudiante repetido en la lista.',
                'estudiante_ids.*.exists'    => 'Uno de los estudiantes no existe o está inactivo.',
            ]
        );

        foreach ($datos['estudiante_ids'] as $id) {
            $choque = Horario::where('id', '!=', $horario->id)
                ->where('activo', true)
                ->where('gestion', $horario->gestion)
                ->where('dia_semana', $horario->dia_semana)
                ->where('hora_inicio', '<', $horario->hora_fin)
                ->where('hora_fin', '>', $horario->hora_inicio)
                ->whereHas('estudiantes', fn ($q) => $q->where('estudiante.id', $id))
                ->exists();

            if ($choque) {
                $e = Estudiante::find($id);
                $mensaje = "{$e->apellidos}, {$e->nombres} ya tiene otro horario que se cruza con este.";

                return response()->json(['message' => $mensaje, 'errors' => ['estudiante_ids' => [$mensaje]]], 422);
            }
        }

        $antes = $horario->estudiantes()->pluck('estudiante.id')->all();
        $horario->estudiantes()->sync($datos['estudiante_ids']);
        Auditoria::registrar('asignar_estudiantes', $horario, ['estudiante_ids' => $antes], ['estudiante_ids' => array_map('intval', $datos['estudiante_ids'])]);

        return response()->json($this->formato($horario->load(['area', 'docente', 'estudiantes'])));
    }

    private function hayChoqueDocente(Horario $h): bool
    {
        return Horario::where('id', '!=', $h->id)
            ->where('activo', true)
            ->where('docente_id', $h->docente_id)
            ->where('gestion', $h->gestion)
            ->where('dia_semana', $h->dia_semana)
            ->where('hora_inicio', '<', $h->hora_fin)
            ->where('hora_fin', '>', $h->hora_inicio)
            ->exists();
    }

    private function formato(Horario $h): array
    {
        return [
            'id'          => $h->id,
            'gestion'     => $h->gestion,
            'area_id'     => $h->area_id,
            'area'        => $h->area?->nombre,
            'docente_id'  => $h->docente_id,
            'docente'     => $h->docente ? $h->docente->apellidos . ', ' . $h->docente->nombres : null,
            'dia_semana'  => $h->dia_semana,
            'dia'         => self::DIAS[$h->dia_semana] ?? '',
            'hora_inicio' => substr($h->hora_inicio, 0, 5),
            'hora_fin'    => substr($h->hora_fin, 0, 5),
            'activo'      => (bool) $h->activo,
            'estudiantes' => $h->estudiantes
                ->map(fn ($e) => ['id' => $e->id, 'nombre' => $e->apellidos . ', ' . $e->nombres])
                ->values(),
        ];
    }
}