<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class DocenteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $docente = $this->route('docente');
        $creando = $docente === null;
        $tieneCuenta = $docente?->user_id !== null;

        $emailObligatorio = $creando || $tieneCuenta;
        $claveObligatoria = $creando || (! $tieneCuenta && $this->filled('email'));

        return [
            'nombres'   => ['required', 'string', 'min:2', 'max:80'],
            'apellidos' => ['required', 'string', 'min:2', 'max:80'],
            'ci'        => ['required', 'string', 'max:20', 'regex:/^[0-9A-Za-z-]+$/', Rule::unique('docente', 'ci')->ignore($docente?->id)],
            'telefono'  => ['nullable', 'string', 'regex:/^[0-9+\s-]{6,20}$/'],
            'area_id'   => ['required', 'integer', Rule::exists('area', 'id')->where('activo', true)],
            'email'     => [$emailObligatorio ? 'required' : 'nullable', 'email', 'max:150', Rule::unique('users', 'email')->ignore($docente?->user_id)],
            'password'  => [$claveObligatoria ? 'required' : 'nullable', 'string', Password::min(8)->letters()->numbers()],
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
            'email.required'     => 'Ingrese el correo electrónico de acceso.',
            'email.email'        => 'Ingrese un correo electrónico válido.',
            'email.max'          => 'El correo no puede superar los 150 caracteres.',
            'email.unique'       => 'Ya existe un usuario con ese correo.',
            'password.required'  => 'Ingrese una contraseña inicial.',
            'password.min'       => 'La contraseña debe tener al menos 8 caracteres.',
            'password.letters'   => 'La contraseña debe incluir al menos una letra.',
            'password.numbers'   => 'La contraseña debe incluir al menos un número.',
        ];
    }
}