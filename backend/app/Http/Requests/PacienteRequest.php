<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PacienteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $paciente = $this->route('paciente');

        return [
            'tipo'             => ['required', Rule::in(['externo', 'universitario'])],
            'nombres'          => ['required', 'string', 'min:2', 'max:80'],
            'apellidos'        => ['required', 'string', 'min:2', 'max:80'],
            'ci'               => ['required', 'string', 'max:20', 'regex:/^[0-9A-Za-z-]+$/', Rule::unique('paciente', 'ci')->ignore($paciente?->id)],
            'fecha_nacimiento' => ['nullable', 'date', 'before_or_equal:today'],
            'sexo'             => ['nullable', Rule::in(['M', 'F'])],
            'telefono'         => ['nullable', 'string', 'regex:/^[0-9+\s-]{6,20}$/'],
            'direccion'        => ['nullable', 'string', 'max:255'],
            'email'            => ['nullable', 'email', 'max:150'],
        ];
    }

    public function messages(): array
    {
        return [
            'tipo.required'                  => 'Seleccione el tipo de paciente.',
            'tipo.in'                        => 'El tipo de paciente no es válido.',
            'nombres.required'               => 'Ingrese los nombres.',
            'nombres.min'                    => 'Los nombres deben tener al menos 2 caracteres.',
            'nombres.max'                    => 'Los nombres no pueden superar los 80 caracteres.',
            'apellidos.required'             => 'Ingrese los apellidos.',
            'apellidos.min'                  => 'Los apellidos deben tener al menos 2 caracteres.',
            'apellidos.max'                  => 'Los apellidos no pueden superar los 80 caracteres.',
            'ci.required'                    => 'Ingrese el carnet de identidad.',
            'ci.max'                         => 'El carnet no puede superar los 20 caracteres.',
            'ci.regex'                       => 'El carnet solo puede tener letras, números y guiones.',
            'ci.unique'                      => 'Ya existe un paciente con ese carnet.',
            'fecha_nacimiento.date'          => 'Ingrese una fecha de nacimiento válida.',
            'fecha_nacimiento.before_or_equal' => 'La fecha de nacimiento no puede ser futura.',
            'sexo.in'                        => 'El sexo seleccionado no es válido.',
            'telefono.regex'                 => 'Ingrese un teléfono válido (solo números, espacios, + o guiones).',
            'direccion.max'                  => 'La dirección no puede superar los 255 caracteres.',
            'email.email'                    => 'Ingrese un correo electrónico válido.',
            'email.max'                      => 'El correo no puede superar los 150 caracteres.',
        ];
    }
}