<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'paciente_id'    => ['required', 'integer', Rule::exists('paciente', 'id')->where('activo', true)],
            'concepto'       => ['required', 'string', 'min:3', 'max:150'],
            'monto'          => ['required', 'numeric', 'min:0.01', 'max:99999.99', 'decimal:0,2'],
            'factura_numero' => [
                'required', 'string', 'max:30', 'regex:/^[0-9A-Za-z\-\/]+$/',
                Rule::unique('pago', 'factura_numero')->where('estado', 'registrado'),
            ],
            'fecha_pago'     => ['required', 'date', 'before_or_equal:today'],
        ];
    }

    public function messages(): array
    {
        return [
            'paciente_id.required'        => 'Seleccione un paciente.',
            'paciente_id.integer'         => 'El paciente seleccionado no es válido.',
            'paciente_id.exists'          => 'El paciente seleccionado no existe o está inactivo.',
            'concepto.required'           => 'Ingrese el concepto del pago.',
            'concepto.min'                => 'El concepto debe tener al menos 3 caracteres.',
            'concepto.max'                => 'El concepto no puede superar los 150 caracteres.',
            'monto.required'              => 'Ingrese el monto pagado.',
            'monto.numeric'               => 'El monto debe ser un número.',
            'monto.min'                   => 'El monto debe ser mayor a cero.',
            'monto.max'                   => 'El monto no puede superar 99999.99.',
            'monto.decimal'               => 'El monto puede tener hasta 2 decimales.',
            'factura_numero.required'     => 'Ingrese el número de factura o recibo.',
            'factura_numero.max'          => 'El número de factura no puede superar los 30 caracteres.',
            'factura_numero.regex'        => 'El número de factura solo puede tener letras, números, guiones y barras.',
            'factura_numero.unique'       => 'Ya existe un pago registrado con ese número de factura.',
            'fecha_pago.required'         => 'Ingrese la fecha del pago.',
            'fecha_pago.date'             => 'Ingrese una fecha válida.',
            'fecha_pago.before_or_equal'  => 'La fecha del pago no puede ser futura.',
        ];
    }
}