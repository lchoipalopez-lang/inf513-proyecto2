<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MetodoPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('numero')) {
            $this->merge(['numero' => preg_replace('/[\s-]+/', '', (string) $this->input('numero'))]);
        }
    }

    public static function luhn(string $numero): bool
    {
        $suma = 0;
        $alterna = false;
        for ($i = strlen($numero) - 1; $i >= 0; $i--) {
            $d = (int) $numero[$i];
            if ($alterna) {
                $d *= 2;
                if ($d > 9) {
                    $d -= 9;
                }
            }
            $suma += $d;
            $alterna = ! $alterna;
        }

        return $suma % 10 === 0;
    }

    public function rules(): array
    {
        $tarjeta = Rule::requiredIf(fn () => $this->input('tipo') === 'tarjeta');

        return [
            'paciente_id' => ['required', 'integer', Rule::exists('paciente', 'id')->where('activo', true)],
            'tipo'        => ['required', Rule::in(['tarjeta', 'qr'])],
            'alias'       => ['required', 'string', 'min:3', 'max:60'],
            'numero'      => [
                $tarjeta, 'nullable', 'digits_between:13,19',
                function ($atributo, $valor, $fallar) {
                    if ($valor && ! self::luhn((string) $valor)) {
                        $fallar('El número de tarjeta no es válido.');
                    }
                },
            ],
            'vence_mes'   => [$tarjeta, 'nullable', 'integer', 'between:1,12'],
            'vence_anio'  => [$tarjeta, 'nullable', 'integer', 'min:' . now()->year, 'max:' . (now()->year + 15)],
        ];
    }

    public function messages(): array
    {
        return [
            'paciente_id.required'   => 'Seleccione un paciente.',
            'paciente_id.integer'    => 'El paciente seleccionado no es válido.',
            'paciente_id.exists'     => 'El paciente seleccionado no existe o está inactivo.',
            'tipo.required'          => 'Seleccione el tipo de método de pago.',
            'tipo.in'                => 'El tipo de método de pago no es válido.',
            'alias.required'         => 'Ingrese el titular o la descripción del método.',
            'alias.min'              => 'El titular o la descripción debe tener al menos 3 caracteres.',
            'alias.max'              => 'El titular o la descripción no puede superar los 60 caracteres.',
            'numero.required'        => 'Ingrese el número de la tarjeta.',
            'numero.digits_between'  => 'El número de tarjeta debe tener entre 13 y 19 dígitos.',
            'vence_mes.required'     => 'Seleccione el mes de vencimiento.',
            'vence_mes.integer'      => 'El mes de vencimiento no es válido.',
            'vence_mes.between'      => 'El mes de vencimiento no es válido.',
            'vence_anio.required'    => 'Seleccione el año de vencimiento.',
            'vence_anio.integer'     => 'El año de vencimiento no es válido.',
            'vence_anio.min'         => 'La tarjeta está vencida.',
            'vence_anio.max'         => 'El año de vencimiento no es válido.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            if ($v->errors()->isNotEmpty() || $this->input('tipo') !== 'tarjeta') {
                return;
            }
            if ((int) $this->input('vence_anio') === now()->year && (int) $this->input('vence_mes') < now()->month) {
                $v->errors()->add('vence_mes', 'La tarjeta está vencida.');
            }
        });
    }
}
