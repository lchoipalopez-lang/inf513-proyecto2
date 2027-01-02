<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PlanPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'paciente_id' => ['required', 'integer', Rule::exists('paciente', 'id')->where('activo', true)],
            'descripcion' => ['required', 'string', 'min:3', 'max:150'],
            'monto_total' => ['required', 'numeric', 'min:1', 'max:99999.99', 'decimal:0,2'],
            'num_cuotas'  => ['required', 'integer', 'between:2,12'],
            'fecha_inicio' => ['required', 'date', 'after_or_equal:today'],
        ];
    }

    public function messages(): array
    {
        return [
            'paciente_id.required'        => 'Seleccione un paciente.',
            'paciente_id.integer'         => 'El paciente seleccionado no es válido.',
            'paciente_id.exists'          => 'El paciente seleccionado no existe o está inactivo.',
            'descripcion.required'        => 'Ingrese la descripción del plan.',
            'descripcion.min'             => 'La descripción debe tener al menos 3 caracteres.',
            'descripcion.max'             => 'La descripción no puede superar los 150 caracteres.',
            'monto_total.required'        => 'Ingrese el monto total.',
            'monto_total.numeric'         => 'El monto total debe ser un número.',
            'monto_total.min'             => 'El monto total debe ser de al menos 1 Bs.',
            'monto_total.max'             => 'El monto total no puede superar 99999.99.',
            'monto_total.decimal'         => 'El monto total puede tener hasta 2 decimales.',
            'num_cuotas.required'         => 'Indique el número de cuotas.',
            'num_cuotas.integer'          => 'El número de cuotas no es válido.',
            'num_cuotas.between'          => 'El número de cuotas debe estar entre 2 y 12.',
            'fecha_inicio.required'       => 'Ingrese la fecha de la primera cuota.',
            'fecha_inicio.date'           => 'Ingrese una fecha válida.',
            'fecha_inicio.after_or_equal' => 'La fecha de la primera cuota no puede ser anterior a hoy.',
        ];
    }
}