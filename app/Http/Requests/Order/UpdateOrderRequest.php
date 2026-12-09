<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];

        foreach (['order_number', 'customer_name', 'customer_email', 'status'] as $field) {
            if ($this->has($field) && is_string($this->input($field))) {
                $sanitized[$field] = trim(strip_tags($this->input($field)));
            }
        }

        if ($sanitized !== []) {
            $this->merge($sanitized);
        }
    }

    public function rules(): array
    {
        return [
            'order_number'   => ['required', 'string', 'max:255'],
            'customer_name'  => ['required', 'string', 'max:255'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'status'         => ['required', 'string', Rule::in(['pending', 'processing', 'completed', 'cancelled'])],
        ];
    }
}