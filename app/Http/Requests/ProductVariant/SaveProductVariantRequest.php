<?php

namespace App\Http\Requests\ProductVariant;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveProductVariantRequest extends FormRequest
{
    public function __construct(
        private ?Model $record = null,
    ) {
        parent::__construct();
    }

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];

        foreach (['color', 'size', 'sku'] as $field) {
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
        $uniqueSku = Rule::unique('product_variants', 'sku');
        if ($this->record !== null) {
            $uniqueSku->ignore($this->record->getKey());
        }

        return [
            'category_id' => ['required', 'integer', 'exists:size_categories,id'],
            'color'       => ['required', 'string', 'max:100'],
            'size'        => ['required', 'string', 'max:50'],
            'sku'         => ['required', 'string', 'max:100', $uniqueSku],
            'price'       => ['required', 'numeric', 'min:0', 'decimal:0,2'],
        ];
    }
}