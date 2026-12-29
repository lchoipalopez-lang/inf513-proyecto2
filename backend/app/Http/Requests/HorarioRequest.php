<?php

namespace App\Http\Requests;

use App\Models\Docente;
use App\Models\Horario;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HorarioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'gestion'     => ['required', 'string', 'regex:/^[12]\/20[0-9]{2}$/'],
            'area_id'     => ['required', 'integer', Rule::exists('area', 'id')->where('activo', true)],
            'docente_id'  => ['required', 'integer', Rule::exists('docente', 'id')->where('activo', true)],
            'dia_semana'  => ['required', 'integer', 'between:1,6'],
            'hora_inicio' => ['required', 'date_format:H:i'],
            'hora_fin'    => ['required', 'date_format:H:i', 'after:hora_inicio'],
        ];
    }

    public function messages(): array
    {
        return [
            'gestion.required'       => 'Ingrese la gestión.',
            'gestion.regex'          => 'Ingrese la gestión con el formato 1/2027 (período y año).',
            'area_id.required'       => 'Seleccione un área.',
            'area_id.integer'        => 'El área seleccionada no es válida.',
            'area_id.exists'         => 'El área seleccionada no existe o está inactiva.',
            'docente_id.required'    => 'Seleccione un docente.',
            'docente_id.integer'     => 'El docente seleccionado no es válido.',
            'docente_id.exists'      => 'El docente seleccionado no existe o está inactivo.',
            'dia_semana.required'    => 'Seleccione el día de la semana.',
            'dia_semana.between'     => 'El día seleccionado no es válido.',
            'hora_inicio.required'   => 'Ingrese la hora de inicio.',
            'hora_inicio.date_format' => 'La hora de inicio no es válida.',
            'hora_fin.required'      => 'Ingrese la hora de fin.',
            'hora_fin.date_format'   => 'La hora de fin no es válida.',
            'hora_fin.after'         => 'La hora de fin debe ser posterior a la hora de inicio.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            $docente = Docente::find($this->input('docente_id'));
            if ($docente && (int) $docente->area_id !== (int) $this->input('area_id')) {
                $v->errors()->add('docente_id', 'El docente seleccionado no pertenece a esa área.');
                return;
            }

            $actual = $this->route('horario');

            $choque = Horario::where('docente_id', $this->input('docente_id'))
                ->where('gestion', $this->input('gestion'))
                ->where('dia_semana', $this->input('dia_semana'))
                ->where('activo', true)
                ->when($actual, fn ($q) => $q->where('id', '!=', $actual->id))
                ->where('hora_inicio', '<', $this->input('hora_fin'))
                ->where('hora_fin', '>', $this->input('hora_inicio'))
                ->exists();

            if ($choque) {
                $v->errors()->add('hora_inicio', 'El docente ya tiene un horario que se cruza con ese día y hora.');
            }
        });
    }
}