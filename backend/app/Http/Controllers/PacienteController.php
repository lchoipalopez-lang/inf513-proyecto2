<?php

namespace App\Http\Controllers;

use App\Http\Requests\PacienteRequest;
use App\Models\Paciente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PacienteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $consulta = Paciente::orderBy('apellidos')->orderBy('nombres');
        // El estudiante solo ve los pacientes con los que tiene citas
        $user = $request->user();
        if ($user->rol?->nombre === 'Estudiante') {
            $consulta->whereHas('citas.estudiante', fn ($q) => $q->where('user_id', $user->id));
        }

        if (in_array($request->query('tipo'), ['externo', 'universitario'], true)) {
            $consulta->where('tipo', $request->query('tipo'));
        }

        if ($q = trim((string) $request->query('q', ''))) {
            $q = str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], mb_substr($q, 0, 60));
            $consulta->where(function ($w) use ($q) {
                $w->where('nombres', 'ilike', "%{$q}%")
                  ->orWhere('apellidos', 'ilike', "%{$q}%")
                  ->orWhere('ci', 'ilike', "%{$q}%");
            });
        }

        return response()->json($consulta->paginate(10)->through(fn (Paciente $p) => $this->formato($p)));
    }

    public function store(PacienteRequest $request): JsonResponse
    {
        $paciente = Paciente::create($request->validated() + ['activo' => true]);

        return response()->json($this->formato($paciente), 201);
    }

    public function update(PacienteRequest $request, Paciente $paciente): JsonResponse
    {
        $paciente->update($request->validated());

        return response()->json($this->formato($paciente));
    }

    public function cambiarEstado(Paciente $paciente): JsonResponse
    {
        $paciente->activo = ! $paciente->activo;
        $paciente->save();

        return response()->json($this->formato($paciente));
    }

    private function formato(Paciente $p): array
    {
        return [
            'id'               => $p->id,
            'tipo'             => $p->tipo,
            'nombres'          => $p->nombres,
            'apellidos'        => $p->apellidos,
            'ci'               => $p->ci,
            'fecha_nacimiento' => $p->fecha_nacimiento?->format('Y-m-d'),
            'edad'             => $p->fecha_nacimiento?->age,
            'sexo'             => $p->sexo,
            'telefono'         => $p->telefono,
            'direccion'        => $p->direccion,
            'email'            => $p->email,
            'activo'           => (bool) $p->activo,
        ];
    }
}