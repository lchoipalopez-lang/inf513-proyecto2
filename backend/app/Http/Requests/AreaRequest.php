<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AreaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $area = $this->route('area');

        return [
            'nombre'      => ['required', 'string', 'min:3', 'max:80', Rule::unique('area', 'nombre')->ignore($area?->id)],
            'descripcion' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'nombre.required'    => 'Ingrese el nombre del área.',
            'nombre.min'         => 'El nombre debe tener al menos 3 caracteres.',
            'nombre.max'         => 'El nombre no puede superar los 80 caracteres.',
            'nombre.unique'      => 'Ya existe un área con ese nombre.',
            'descripcion.max'    => 'La descripción no puede superar los 255 caracteres.',
        ];
    }
}