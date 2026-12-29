<?php

namespace App\Http\Controllers;

use App\Http\Requests\CitaRequest;
use App\Models\Cita;
use App\Models\Horario;
use App\Models\Paciente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CitaController extends Controller
{
    private const DIAS = [1 => 'Lunes', 2 => 'Martes', 3 => 'Miércoles', 4 => 'Jueves', 5 => 'Viernes', 6 => 'Sábado'];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $consulta = Cita::with(['paciente', 'horario.area', 'horario.docente', 'estudiante'])
            ->orderByDesc('fecha')
            ->orderBy('hora');

        // El estudiante solo ve sus propias citas
        if ($user->rol?->nombre === 'Estudiante') {
            $consulta->whereHas('estudiante', fn ($q) => $q->where('user_id', $user->id));
        }

        if ($request->filled('fecha')) {
            $consulta->whereDate('fecha', $request->query('fecha'));
        }
        if (in_array($request->query('estado'), ['programada', 'atendida', 'cancelada', 'no_asistio'], true)) {
            $consulta->where('estado', $request->query('estado'));
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->whereHas('paciente', function ($w) use ($q) {
                $w->where('nombres', 'ilike', "%{$q}%")
                  ->orWhere('apellidos', 'ilike', "%{$q}%")
                  ->orWhere('ci', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (Cita $c) => $this->formato($c)));
    }

    public function opciones(): JsonResponse
    {
        return response()->json([
            'pacientes' => Paciente::where('activo', true)->orderBy('apellidos')->orderBy('nombres')->limit(300)
                ->get(['id', 'nombres', 'apellidos', 'ci'])
                ->map(fn ($p) => ['id' => $p->id, 'nombre' => $p->apellidos . ', ' . $p->nombres, 'ci' => $p->ci]),
            'horarios' => Horario::with(['area', 'docente', 'estudiantes'])->where('activo', true)
                ->orderBy('dia_semana')->orderBy('hora_inicio')->get()
                ->map(fn (Horario $h) => [
                    'id'          => $h->id,
                    'etiqueta'    => self::DIAS[$h->dia_semana] . ' ' . substr($h->hora_inicio, 0, 5) . '–' . substr($h->hora_fin, 0, 5)
                                     . ' · ' . $h->area?->nombre . ' · ' . $h->docente?->apellidos . ' (' . $h->gestion . ')',
                    'dia_semana'  => (int) $h->dia_semana,
                    'dia'         => self::DIAS[$h->dia_semana],
                    'hora_inicio' => substr($h->hora_inicio, 0, 5),
                    'hora_fin'    => substr($h->hora_fin, 0, 5),
                    'estudiantes' => $h->estudiantes
                        ->map(fn ($e) => ['id' => $e->id, 'nombre' => $e->apellidos . ', ' . $e->nombres])->values(),
                ]),
        ]);
    }

    public function store(CitaRequest $request): JsonResponse
    {
        $cita = Cita::create($request->validated() + [
            'estado'     => 'programada',
            'creado_por' => $request->user()->id,
        ]);

        return response()->json($this->formato($this->cargar($cita)), 201);
    }

    public function update(CitaRequest $request, Cita $cita): JsonResponse
    {
        if ($cita->estado !== 'programada') {
            return response()->json(['message' => 'Solo se pueden editar citas programadas.'], 422);
        }

        $cita->update($request->validated());

        return response()->json($this->formato($this->cargar($cita)));
    }

    public function cambiarEstado(Request $request, Cita $cita): JsonResponse
    {
        $datos = $request->validate(
            ['estado' => ['required', 'in:atendida,cancelada,no_asistio']],
            [
                'estado.required' => 'Indique el nuevo estado de la cita.',
                'estado.in'       => 'El estado indicado no es válido.',
            ]
        );

        if ($cita->estado !== 'programada') {
            return response()->json(['message' => 'Solo se puede cambiar el estado de una cita programada.'], 422);
        }

        $cita->estado = $datos['estado'];
        $cita->save();

        return response()->json($this->formato($this->cargar($cita)));
    }

    private function cargar(Cita $c): Cita
    {
        return $c->load(['paciente', 'horario.area', 'horario.docente', 'estudiante']);
    }

    private function formato(Cita $c): array
    {
        return [
            'id'            => $c->id,
            'fecha'         => $c->fecha->format('Y-m-d'),
            'hora'          => substr($c->hora, 0, 5),
            'estado'        => $c->estado,
            'motivo'        => $c->motivo,
            'paciente_id'   => $c->paciente_id,
            'paciente'      => $c->paciente ? $c->paciente->apellidos . ', ' . $c->paciente->nombres : null,
            'paciente_ci'   => $c->paciente?->ci,
            'horario_id'    => $c->horario_id,
            'area'          => $c->horario?->area?->nombre,
            'docente'       => $c->horario?->docente ? $c->horario->docente->apellidos . ', ' . $c->horario->docente->nombres : null,
            'estudiante_id' => $c->estudiante_id,
            'estudiante'    => $c->estudiante ? $c->estudiante->apellidos . ', ' . $c->estudiante->nombres : null,
        ];
    }
}