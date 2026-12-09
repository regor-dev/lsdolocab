<?php

namespace App\Http\Requests\Stock;

use Illuminate\Foundation\Http\FormRequest;

class StoreStockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('size') && is_string($this->input('size'))) {
            $this->merge([
                'size' => trim(strip_tags($this->input('size'))),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'product_id'    => ['required', 'exists:products,id'],
            'quantity'      => ['required', 'integer', 'min:0'],
            'size'          => ['nullable', 'string', 'max:50'],
            'size_stocks'   => ['nullable', 'array'],
            'size_stocks.*' => ['integer', 'min:0'],
        ];
    }
}