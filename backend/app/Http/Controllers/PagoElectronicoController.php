<?php

namespace App\Http\Controllers;

use App\Http\Requests\MetodoPagoRequest;
use App\Http\Requests\PagoSimuladoRequest;
use App\Http\Requests\PlanPagoRequest;
use App\Models\Cuota;
use App\Models\MetodoPago;
use App\Models\PlanPago;
use App\Models\Transaccion;
use App\Services\PasarelaSimulada;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class PagoElectronicoController extends Controller
{
    public function __construct(private PasarelaSimulada $pasarela)
    {
    }

    /* ======================= Métodos de pago ======================= */

    public function metodos(Request $request): JsonResponse
    {
        $request->validate(
            ['paciente_id' => ['required', 'integer', 'exists:paciente,id']],
            [
                'paciente_id.required' => 'Seleccione un paciente.',
                'paciente_id.integer'  => 'El paciente seleccionado no es válido.',
                'paciente_id.exists'   => 'El paciente seleccionado no existe.',
            ]
        );

        return response()->json(
            MetodoPago::where('paciente_id', $request->query('paciente_id'))
                ->orderByDesc('activo')->orderBy('id')->get()
                ->map(fn (MetodoPago $m) => $this->formatoMetodo($m))
        );
    }

    public function crearMetodo(MetodoPagoRequest $request): JsonResponse
    {
        $d = $request->validated();
        $tarjeta = $d['tipo'] === 'tarjeta';

        // Nunca se guarda el número completo ni el CVV: solo la marca y los últimos 4 dígitos
        $metodo = MetodoPago::create([
            'paciente_id' => $d['paciente_id'],
            'tipo'        => $d['tipo'],
            'alias'       => $d['alias'],
            'marca'       => $tarjeta ? $this->marca($d['numero']) : null,
            'ultimos4'    => $tarjeta ? substr($d['numero'], -4) : null,
            'vence_mes'   => $tarjeta ? (int) $d['vence_mes'] : null,
            'vence_anio'  => $tarjeta ? (int) $d['vence_anio'] : null,
            'activo'      => true,
        ]);

        return response()->json($this->formatoMetodo($metodo), 201);
    }

    public function estadoMetodo(MetodoPago $metodo): JsonResponse
    {
        $metodo->activo = ! $metodo->activo;
        $metodo->save();

        return response()->json($this->formatoMetodo($metodo));
    }

    /* ======================= Pago único ======================= */

    public function pagar(PagoSimuladoRequest $request): JsonResponse
    {
        $d = $request->validated();
        $metodo = MetodoPago::findOrFail($d['metodo_pago_id']);

        $t = $this->cobrar(
            $metodo, (int) $d['paciente_id'], $d['concepto'], (float) $d['monto'],
            $d['cvv'] ?? null, null, $request->user()->id
        );

        return response()->json($this->formatoTransaccion($t->load(['paciente', 'metodo'])), 201);
    }

    public function resolver(Request $request, Transaccion $transaccion): JsonResponse
    {
        $d = $request->validate(
            ['accion' => ['required', Rule::in(['confirmar', 'rechazar'])]],
            ['accion.required' => 'Indique la acción a realizar.', 'accion.in' => 'La acción indicada no es válida.']
        );

        if ($transaccion->estado !== 'pendiente') {
            return response()->json(['message' => 'Solo se puede resolver un pago pendiente.'], 422);
        }

        DB::transaction(function () use ($transaccion, $d) {
            if ($d['accion'] === 'confirmar') {
                $transaccion->estado = 'aprobada';
                $transaccion->save();
                $this->aplicarACuota($transaccion);
            } else {
                $transaccion->estado = 'rechazada';
                $transaccion->motivo = 'El pago QR no fue confirmado.';
                $transaccion->save();
            }
        });

        return response()->json($this->formatoTransaccion($transaccion->load(['paciente', 'metodo'])));
    }

    public function transacciones(Request $request): JsonResponse
    {
        $consulta = Transaccion::with(['paciente', 'metodo'])->orderByDesc('id');

        if ($request->filled('paciente_id')) {
            $consulta->where('paciente_id', (int) $request->query('paciente_id'));
        }
        if (in_array($request->query('estado'), ['aprobada', 'rechazada', 'pendiente'], true)) {
            $consulta->where('estado', $request->query('estado'));
        }
        if ($request->filled('desde')) {
            $consulta->whereDate('created_at', '>=', $request->query('desde'));
        }
        if ($request->filled('hasta')) {
            $consulta->whereDate('created_at', '<=', $request->query('hasta'));
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('referencia', 'ilike', "%{$q}%")
                  ->orWhereHas('paciente', function ($p) use ($q) {
                      $p->where('nombres', 'ilike', "%{$q}%")
                        ->orWhere('apellidos', 'ilike', "%{$q}%")
                        ->orWhere('ci', 'ilike', "%{$q}%");
                  });
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (Transaccion $t) => $this->formatoTransaccion($t)));
    }

    /* ======================= Planes de pago ======================= */

    public function planes(Request $request): JsonResponse
    {
        $consulta = PlanPago::with(['paciente', 'cuotas'])->orderByDesc('id');

        if ($request->filled('paciente_id')) {
            $consulta->where('paciente_id', (int) $request->query('paciente_id'));
        }
        if (in_array($request->query('estado'), ['activo', 'completado', 'cancelado'], true)) {
            $consulta->where('estado', $request->query('estado'));
        }

        return response()->json($consulta->paginate(5)->through(fn (PlanPago $p) => $this->formatoPlan($p)));
    }

    public function crearPlan(PlanPagoRequest $request): JsonResponse
    {
        $d = $request->validated();

        $plan = DB::transaction(function () use ($d, $request) {
            $plan = PlanPago::create([
                'paciente_id'  => $d['paciente_id'],
                'descripcion'  => $d['descripcion'],
                'monto_total'  => $d['monto_total'],
                'num_cuotas'   => $d['num_cuotas'],
                'fecha_inicio' => $d['fecha_inicio'],
                'estado'       => 'activo',
                'creado_por'   => $request->user()->id,
            ]);

            // Se reparte en centavos para que la suma de las cuotas sea exacta
            $n = (int) $d['num_cuotas'];
            $centavos = (int) round(((float) $d['monto_total']) * 100);
            $base = intdiv($centavos, $n);
            $inicio = Carbon::parse($d['fecha_inicio']);

            for ($i = 1; $i <= $n; $i++) {
                $c = $i === $n ? $centavos - $base * ($n - 1) : $base;
                Cuota::create([
                    'plan_pago_id'      => $plan->id,
                    'numero'            => $i,
                    'fecha_vencimiento' => $inicio->copy()->addMonthsNoOverflow($i - 1)->toDateString(),
                    'monto'             => $c / 100,
                    'estado'            => 'pendiente',
                ]);
            }

            return $plan;
        });

        return response()->json($this->formatoPlan($plan->load(['paciente', 'cuotas'])), 201);
    }

    public function pagarCuota(Request $request, Cuota $cuota): JsonResponse
    {
        $plan = $cuota->plan()->with(['cuotas', 'paciente'])->first();

        if ($plan->estado !== 'activo') {
            return response()->json(['message' => 'El plan de pagos no está activo.'], 422);
        }
        if ($cuota->estado !== 'pendiente') {
            return response()->json(['message' => 'Esta cuota ya fue pagada o cancelada.'], 422);
        }
        $anterior = $plan->cuotas->where('estado', 'pendiente')->where('numero', '<', $cuota->numero)->first();
        if ($anterior) {
            return response()->json(['message' => "Debe pagar primero la cuota {$anterior->numero}."], 422);
        }
        if (Transaccion::where('cuota_id', $cuota->id)->where('estado', 'pendiente')->exists()) {
            return response()->json(['message' => 'Esta cuota ya tiene un pago QR pendiente de confirmación.'], 422);
        }

        $d = $request->validate(
            [
                'metodo_pago_id' => ['required', 'integer', Rule::exists('metodo_pago', 'id')->where('activo', true)],
                'cvv'            => ['nullable', 'digits_between:3,4'],
            ],
            [
                'metodo_pago_id.required' => 'Seleccione un método de pago.',
                'metodo_pago_id.integer'  => 'El método de pago no es válido.',
                'metodo_pago_id.exists'   => 'El método de pago no existe o está inactivo.',
                'cvv.digits_between'      => 'El código de seguridad debe tener 3 o 4 dígitos.',
            ]
        );

        $metodo = MetodoPago::findOrFail($d['metodo_pago_id']);

        if ((int) $metodo->paciente_id !== (int) $plan->paciente_id) {
            throw ValidationException::withMessages(['metodo_pago_id' => ['El método de pago no pertenece al paciente del plan.']]);
        }
        if ($metodo->tipo === 'tarjeta' && empty($d['cvv'])) {
            throw ValidationException::withMessages(['cvv' => ['Ingrese el código de seguridad (CVV).']]);
        }

        $concepto = Str::limit("Cuota {$cuota->numero}/{$plan->num_cuotas} · {$plan->descripcion}", 150, '');

        $t = $this->cobrar(
            $metodo, (int) $plan->paciente_id, $concepto, (float) $cuota->monto,
            $d['cvv'] ?? null, $cuota->id, $request->user()->id
        );

        return response()->json([
            'transaccion' => $this->formatoTransaccion($t->load(['paciente', 'metodo'])),
            'plan'        => $this->formatoPlan($plan->fresh(['paciente', 'cuotas'])),
        ], 201);
    }

    public function cancelarPlan(PlanPago $plan): JsonResponse
    {
        if ($plan->estado !== 'activo') {
            return response()->json(['message' => 'Solo se puede cancelar un plan activo.'], 422);
        }

        $cuotaIds = $plan->cuotas()->pluck('id');
        if (Transaccion::whereIn('cuota_id', $cuotaIds)->where('estado', 'pendiente')->exists()) {
            return response()->json(['message' => 'El plan tiene un pago QR pendiente de confirmación.'], 422);
        }

        DB::transaction(function () use ($plan) {
            $plan->cuotas()->where('estado', 'pendiente')->update(['estado' => 'cancelada']);
            $plan->estado = 'cancelado';
            $plan->save();
        });

        return response()->json($this->formatoPlan($plan->fresh(['paciente', 'cuotas'])));
    }

    /* ======================= Privados ======================= */

    private function cobrar(MetodoPago $metodo, int $pacienteId, string $concepto, float $monto, ?string $cvv, ?int $cuotaId, int $userId): Transaccion
    {
        $r = $this->pasarela->cobrar($metodo, $monto, $cvv);

        $t = Transaccion::create([
            'paciente_id'    => $pacienteId,
            'metodo_pago_id' => $metodo->id,
            'cuota_id'       => $cuotaId,
            'concepto'       => $concepto,
            'monto'          => $monto,
            'estado'         => $r['estado'],
            'motivo'         => $r['motivo'],
            'referencia'     => $this->pasarela->referencia(),
            'creado_por'     => $userId,
        ]);

        if ($t->estado === 'aprobada') {
            $this->aplicarACuota($t);
        }

        return $t;
    }

    private function aplicarACuota(Transaccion $t): void
    {
        if (! $t->cuota_id) {
            return;
        }

        $cuota = Cuota::find($t->cuota_id);
        if (! $cuota || $cuota->estado !== 'pendiente') {
            return;
        }

        $cuota->update(['estado' => 'pagada', 'pagada_en' => now()]);

        $plan = $cuota->plan;
        if (! $plan->cuotas()->where('estado', 'pendiente')->exists()) {
            $plan->update(['estado' => 'completado']);
        }
    }

    private function marca(string $numero): string
    {
        return match (true) {
            str_starts_with($numero, '4')                          => 'Visa',
            (bool) preg_match('/^(5[1-5]|2[2-7])/', $numero)       => 'Mastercard',
            (bool) preg_match('/^3[47]/', $numero)                 => 'American Express',
            default                                                => 'Otra',
        };
    }

    private function formatoMetodo(MetodoPago $m): array
    {
        $esTarjeta = $m->tipo === 'tarjeta';

        return [
            'id'          => $m->id,
            'tipo'        => $m->tipo,
            'alias'       => $m->alias,
            'marca'       => $m->marca,
            'ultimos4'    => $m->ultimos4,
            'vence'       => $esTarjeta ? sprintf('%02d/%d', $m->vence_mes, $m->vence_anio) : null,
            'descripcion' => $esTarjeta ? "{$m->marca} •••• {$m->ultimos4}" : "QR · {$m->alias}",
            'activo'      => (bool) $m->activo,
        ];
    }

    private function formatoTransaccion(Transaccion $t): array
    {
        return [
            'id'          => $t->id,
            'fecha_hora'  => $t->created_at->format('d/m/Y H:i'),
            'referencia'  => $t->referencia,
            'paciente'    => $t->paciente ? $t->paciente->apellidos . ', ' . $t->paciente->nombres : null,
            'paciente_ci' => $t->paciente?->ci,
            'concepto'    => $t->concepto,
            'monto'       => (float) $t->monto,
            'estado'      => $t->estado,
            'motivo'      => $t->motivo,
            'metodo'      => $t->metodo ? $this->formatoMetodo($t->metodo)['descripcion'] : '—',
            'tipo_metodo' => $t->metodo?->tipo,
        ];
    }

    private function formatoPlan(PlanPago $p): array
    {
        $hoy = now()->toDateString();

        return [
            'id'          => $p->id,
            'paciente_id' => $p->paciente_id,
            'paciente'    => $p->paciente ? $p->paciente->apellidos . ', ' . $p->paciente->nombres : null,
            'paciente_ci' => $p->paciente?->ci,
            'descripcion' => $p->descripcion,
            'monto_total' => (float) $p->monto_total,
            'num_cuotas'  => (int) $p->num_cuotas,
            'fecha_inicio' => $p->fecha_inicio->format('Y-m-d'),
            'estado'      => $p->estado,
            'pagado'      => round((float) $p->cuotas->where('estado', 'pagada')->sum('monto'), 2),
            'saldo'       => round((float) $p->cuotas->where('estado', 'pendiente')->sum('monto'), 2),
            'cuotas'      => $p->cuotas->map(fn (Cuota $c) => [
                'id'                => $c->id,
                'numero'            => $c->numero,
                'fecha_vencimiento' => $c->fecha_vencimiento->format('Y-m-d'),
                'monto'             => (float) $c->monto,
                'estado'            => ($c->estado === 'pendiente' && $c->fecha_vencimiento->format('Y-m-d') < $hoy) ? 'vencida' : $c->estado,
            ])->values(),
        ];
    }
}