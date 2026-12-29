<?php

namespace App\Http\Requests;

use App\Models\Cita;
use App\Models\Horario;
use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CitaRequest extends FormRequest
{
    private const DIAS = [1 => 'lunes', 2 => 'martes', 3 => 'miércoles', 4 => 'jueves', 5 => 'viernes', 6 => 'sábado'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creando = $this->route('cita') === null;

        return [
            'paciente_id'   => ['required', 'integer', Rule::exists('paciente', 'id')->where('activo', true)],
            'horario_id'    => ['required', 'integer', Rule::exists('horario', 'id')->where('activo', true)],
            'estudiante_id' => ['required', 'integer', Rule::exists('estudiante', 'id')->where('activo', true)],
            'fecha'         => array_merge(['required', 'date'], $creando ? ['after_or_equal:today'] : []),
            'hora'          => ['required', 'date_format:H:i'],
            'motivo'        => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'paciente_id.required'   => 'Seleccione un paciente.',
            'paciente_id.integer'    => 'El paciente seleccionado no es válido.',
            'paciente_id.exists'     => 'El paciente seleccionado no existe o está inactivo.',
            'horario_id.required'    => 'Seleccione un horario.',
            'horario_id.integer'     => 'El horario seleccionado no es válido.',
            'horario_id.exists'      => 'El horario seleccionado no existe o está inactivo.',
            'estudiante_id.required' => 'Seleccione un estudiante.',
            'estudiante_id.integer'  => 'El estudiante seleccionado no es válido.',
            'estudiante_id.exists'   => 'El estudiante seleccionado no existe o está inactivo.',
            'fecha.required'         => 'Ingrese la fecha de la cita.',
            'fecha.date'             => 'Ingrese una fecha válida.',
            'fecha.after_or_equal'   => 'La fecha de la cita no puede ser anterior a hoy.',
            'hora.required'          => 'Ingrese la hora de la cita.',
            'hora.date_format'       => 'La hora no es válida.',
            'motivo.max'             => 'El motivo no puede superar los 255 caracteres.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            $horario = Horario::find($this->input('horario_id'));
            $estudianteId = (int) $this->input('estudiante_id');

            if (! $horario->estudiantes()->where('estudiante.id', $estudianteId)->exists()) {
                $v->errors()->add('estudiante_id', 'El estudiante no está asignado a ese horario.');
                return;
            }

            $fecha = Carbon::parse($this->input('fecha'));
            if ($fecha->dayOfWeekIso !== (int) $horario->dia_semana) {
                $v->errors()->add('fecha', 'La fecha no coincide con el día del horario (' . (self::DIAS[$horario->dia_semana] ?? '') . ').');
                return;
            }

            $hora = $this->input('hora');
            $desde = substr($horario->hora_inicio, 0, 5);
            $hasta = substr($horario->hora_fin, 0, 5);
            if ($hora < $desde || $hora >= $hasta) {
                $v->errors()->add('hora', "La hora debe estar dentro del horario (de {$desde} a {$hasta}).");
                return;
            }

            $actual = $this->route('cita');
            $base = Cita::where('estado', 'programada')
                ->whereDate('fecha', $fecha->toDateString())
                ->where('hora', $hora)
                ->when($actual, fn ($q) => $q->where('id', '!=', $actual->id));

            if ((clone $base)->where('estudiante_id', $estudianteId)->exists()) {
                $v->errors()->add('hora', 'El estudiante ya tiene una cita programada a esa fecha y hora.');
                return;
            }

            if ((clone $base)->where('paciente_id', $this->input('paciente_id'))->exists()) {
                $v->errors()->add('hora', 'El paciente ya tiene una cita programada a esa fecha y hora.');
            }
        });
    }
}