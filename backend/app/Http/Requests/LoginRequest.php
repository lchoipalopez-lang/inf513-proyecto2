<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email'    => ['required', 'email', 'max:150'],
            'password' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.required'    => 'Ingrese su correo electrónico.',
            'email.email'       => 'Ingrese un correo electrónico válido.',
            'email.max'         => 'El correo no puede superar los 150 caracteres.',
            'password.required' => 'Ingrese su contraseña.',
        ];
    }
}
