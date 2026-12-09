<?php

namespace App\Http\Requests\Order;

use Illuminate\Foundation\Http\FormRequest;

class OrderIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];

        if ($this->has('search') && is_string($this->input('search'))) {
            $sanitized['search'] = trim(strip_tags($this->input('search')));
        }

        if ($this->has('status') && is_string($this->input('status'))) {
            $sanitized['status'] = trim(strip_tags($this->input('status')));
        }

        if ($sanitized !== []) {
            $this->merge($sanitized);
        }
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'max:20'],
        ];
    }
}