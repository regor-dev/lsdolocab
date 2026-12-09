<?php

namespace App\Http\Requests\StockMovement;

use Illuminate\Foundation\Http\FormRequest;

class SaveStockMovementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'product_id'      => ['required', 'integer', 'exists:products,id'],
            'movement_id'     => ['required', 'integer', 'exists:movement_types,id'],
            'quantity_change' => ['required', 'integer', 'min:1', 'max:1000000'],
        ];
    }
}