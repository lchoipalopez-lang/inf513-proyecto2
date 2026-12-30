<?php

namespace App\Http\Controllers;

use App\Http\Requests\PagoRequest;
use App\Models\Paciente;
use App\Models\Pago;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PagoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $base = Pago::query();

        if ($request->filled('desde')) {
            $base->whereDate('fecha_pago', '>=', $request->query('desde'));
        }
        if ($request->filled('hasta')) {
            $base->whereDate('fecha_pago', '<=', $request->query('hasta'));
        }
        if (in_array($request->query('estado'), ['registrado', 'anulado'], true)) {
            $base->where('estado', $request->query('estado'));
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $base->where(function ($w) use ($q) {
                $w->where('factura_numero', 'ilike', "%{$q}%")
                  ->orWhereHas('paciente', function ($p) use ($q) {
                      $p->where('nombres', 'ilike', "%{$q}%")
                        ->orWhere('apellidos', 'ilike', "%{$q}%")
                        ->orWhere('ci', 'ilike', "%{$q}%");
                  });
            });
        }

        $total = (clone $base)->where('estado', 'registrado')->sum('monto');

        $pagina = (clone $base)
            ->with(['paciente', 'registrador'])
            ->orderByDesc('fecha_pago')
            ->orderByDesc('id')
            ->paginate(10)
            ->through(fn (Pago $p) => $this->formato($p));

        $respuesta = $pagina->toArray();
        $respuesta['total_registrado'] = round((float) $total, 2);

        return response()->json($respuesta);
    }

    public function opciones(): JsonResponse
    {
        return response()->json([
            'pacientes' => Paciente::where('activo', true)->orderBy('apellidos')->orderBy('nombres')->limit(300)
                ->get(['id', 'nombres', 'apellidos', 'ci'])
                ->map(fn ($p) => ['id' => $p->id, 'nombre' => $p->apellidos . ', ' . $p->nombres, 'ci' => $p->ci]),
        ]);
    }

    public function store(PagoRequest $request): JsonResponse
    {
        $pago = Pago::create($request->validated() + [
            'origen'         => 'caja',
            'estado'         => 'registrado',
            'registrado_por' => $request->user()->id,
        ]);

        return response()->json($this->formato($pago->load(['paciente', 'registrador'])), 201);
    }

    public function anular(Request $request, Pago $pago): JsonResponse
    {
        $datos = $request->validate(
            ['motivo' => ['required', 'string', 'min:5', 'max:255']],
            [
                'motivo.required' => 'Escriba el motivo de la anulación.',
                'motivo.min'      => 'El motivo debe tener al menos 5 caracteres.',
                'motivo.max'      => 'El motivo no puede superar los 255 caracteres.',
            ]
        );

        if ($pago->estado !== 'registrado') {
            return response()->json(['message' => 'Este pago ya está anulado.'], 422);
        }

        $pago->update([
            'estado'           => 'anulado',
            'motivo_anulacion' => $datos['motivo'],
            'anulado_por'      => $request->user()->id,
        ]);

        return response()->json($this->formato($pago->load(['paciente', 'registrador'])));
    }

    private function formato(Pago $p): array
    {
        return [
            'id'               => $p->id,
            'fecha_pago'       => $p->fecha_pago->format('Y-m-d'),
            'paciente'         => $p->paciente ? $p->paciente->apellidos . ', ' . $p->paciente->nombres : null,
            'paciente_ci'      => $p->paciente?->ci,
            'concepto'         => $p->concepto,
            'monto'            => (float) $p->monto,
            'factura_numero'   => $p->factura_numero,
            'origen'           => $p->origen,
            'estado'           => $p->estado,
            'motivo_anulacion' => $p->motivo_anulacion,
            'registrado_por'   => $p->registrador?->name,
        ];
    }
}