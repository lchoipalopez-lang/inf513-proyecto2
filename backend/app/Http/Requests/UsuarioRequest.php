<?php

namespace App\Http\Requests;

use App\Models\Rol;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UsuarioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $usuario = $this->route('usuario');
        $creando = $usuario === null;
        $bloqueados = Rol::whereIn('nombre', ['Docente', 'Estudiante'])->pluck('id')->all();

        return [
            'name'     => ['required', 'string', 'min:3', 'max:100'],
            'email'    => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($usuario?->id)],
            'rol_id'   => ['required', 'integer', Rule::exists('rol', 'id')->where('activo', true), Rule::notIn($bloqueados)],
            'password' => [$creando ? 'required' : 'nullable', 'string', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'     => 'Ingrese el nombre completo.',
            'name.min'          => 'El nombre debe tener al menos 3 caracteres.',
            'name.max'          => 'El nombre no puede superar los 100 caracteres.',
            'email.required'    => 'Ingrese el correo electrónico.',
            'email.email'       => 'Ingrese un correo electrónico válido.',
            'email.max'         => 'El correo no puede superar los 150 caracteres.',
            'email.unique'      => 'Ya existe un usuario con ese correo.',
            'rol_id.required'   => 'Seleccione un rol.',
            'rol_id.integer'    => 'El rol seleccionado no es válido.',
            'rol_id.exists'     => 'El rol seleccionado no existe o está inactivo.',
            'rol_id.not_in'     => 'Los docentes y estudiantes se registran en sus propios módulos.',
            'password.required' => 'Ingrese una contraseña.',
            'password.min'      => 'La contraseña debe tener al menos 8 caracteres.',
            'password.letters'  => 'La contraseña debe incluir al menos una letra.',
            'password.numbers'  => 'La contraseña debe incluir al menos un número.',
        ];
    }
}