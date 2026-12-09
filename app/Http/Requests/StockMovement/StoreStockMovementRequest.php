<?php

namespace App\Http\Requests\StockMovement;

use Illuminate\Foundation\Http\FormRequest;

class StoreStockMovementRequest extends FormRequest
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
            'product_id'      => ['required', 'integer', 'exists:products,id'],
            'quantity_change' => ['required', 'integer', 'min:1', 'max:1000000'],
            'size'            => ['nullable', 'string', 'max:50'],
        ];
    }
}