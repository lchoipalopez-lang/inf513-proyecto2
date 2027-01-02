<?php

namespace App\Http\Requests;

use App\Models\MetodoPago;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PagoSimuladoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $id = (string) $this->input('metodo_pago_id');
        $metodo = ctype_digit($id) ? MetodoPago::find((int) $id) : null;

        return [
            'paciente_id'    => ['required', 'integer', Rule::exists('paciente', 'id')->where('activo', true)],
            'metodo_pago_id' => ['required', 'integer', Rule::exists('metodo_pago', 'id')->where('activo', true)],
            'concepto'       => ['required', 'string', 'min:3', 'max:150'],
            'monto'          => ['required', 'numeric', 'min:0.01', 'max:99999.99', 'decimal:0,2'],
            'cvv'            => [$metodo?->tipo === 'tarjeta' ? 'required' : 'nullable', 'digits_between:3,4'],
        ];
    }

    public function messages(): array
    {
        return [
            'paciente_id.required'    => 'Seleccione un paciente.',
            'paciente_id.integer'     => 'El paciente seleccionado no es válido.',
            'paciente_id.exists'      => 'El paciente seleccionado no existe o está inactivo.',
            'metodo_pago_id.required' => 'Seleccione un método de pago.',
            'metodo_pago_id.integer'  => 'El método de pago no es válido.',
            'metodo_pago_id.exists'   => 'El método de pago no existe o está inactivo.',
            'concepto.required'       => 'Ingrese el concepto del pago.',
            'concepto.min'            => 'El concepto debe tener al menos 3 caracteres.',
            'concepto.max'            => 'El concepto no puede superar los 150 caracteres.',
            'monto.required'          => 'Ingrese el monto a pagar.',
            'monto.numeric'           => 'El monto debe ser un número.',
            'monto.min'               => 'El monto debe ser mayor a cero.',
            'monto.max'               => 'El monto no puede superar 99999.99.',
            'monto.decimal'           => 'El monto puede tener hasta 2 decimales.',
            'cvv.required'            => 'Ingrese el código de seguridad (CVV).',
            'cvv.digits_between'      => 'El código de seguridad debe tener 3 o 4 dígitos.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $metodo = MetodoPago::find($this->input('metodo_pago_id'));
            if ((int) $metodo->paciente_id !== (int) $this->input('paciente_id')) {
                $v->errors()->add('metodo_pago_id', 'El método de pago no pertenece a ese paciente.');
            }
        });
    }
}