<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DocenteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $docente = $this->route('docente');

        return [
            'nombres'   => ['required', 'string', 'min:2', 'max:80'],
            'apellidos' => ['required', 'string', 'min:2', 'max:80'],
            'ci'        => ['required', 'string', 'max:20', 'regex:/^[0-9A-Za-z-]+$/', Rule::unique('docente', 'ci')->ignore($docente?->id)],
            'telefono'  => ['nullable', 'string', 'regex:/^[0-9+\s-]{6,20}$/'],
            'area_id'   => ['required', 'integer', Rule::exists('area', 'id')->where('activo', true)],
        ];
    }

    public function messages(): array
    {
        return [
            'nombres.required'   => 'Ingrese los nombres.',
            'nombres.min'        => 'Los nombres deben tener al menos 2 caracteres.',
            'nombres.max'        => 'Los nombres no pueden superar los 80 caracteres.',
            'apellidos.required' => 'Ingrese los apellidos.',
            'apellidos.min'      => 'Los apellidos deben tener al menos 2 caracteres.',
            'apellidos.max'      => 'Los apellidos no pueden superar los 80 caracteres.',
            'ci.required'        => 'Ingrese el carnet de identidad.',
            'ci.max'             => 'El carnet no puede superar los 20 caracteres.',
            'ci.regex'           => 'El carnet solo puede tener letras, números y guiones.',
            'ci.unique'          => 'Ya existe un docente con ese carnet.',
            'telefono.regex'     => 'Ingrese un teléfono válido (solo números, espacios, + o guiones).',
            'area_id.required'   => 'Seleccione un área.',
            'area_id.integer'    => 'El área seleccionada no es válida.',
            'area_id.exists'     => 'El área seleccionada no existe o está inactiva.',
        ];
    }
}