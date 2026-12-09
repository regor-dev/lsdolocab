<?php

namespace App\Http\Requests\Stock;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateStockRequest extends FormRequest
{
    public const ALLOWED_SHOE_SIZES = [
        'US 5', 'US 5.5', 'US 6', 'US 6.5', 'US 7', 'US 7.5', 'US 8', 'US 8.5',
        'US 9', 'US 9.5', 'US 10', 'US 10.5', 'US 11', 'US 11.5', 'US 12',
        'US 12.5', 'US 13', 'US 14', 'US 15',
    ];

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
            'quantity'      => ['nullable', 'integer', 'min:0'],
            'size'          => ['nullable', 'string', 'max:50'],
            'size_stocks'   => ['nullable', 'array'],
            'size_stocks.*' => ['integer', 'min:0'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $sizeStocks = $this->input('size_stocks');
            if (! is_array($sizeStocks) || $sizeStocks === []) {
                return;
            }

            $normalized = [];
            foreach ($sizeStocks as $rawSize => $qty) {
                $norm = self::normalizeSizeKey((string) $rawSize);
                if (! in_array($norm, self::ALLOWED_SHOE_SIZES, true) || isset($normalized[$norm])) {
                    $validator->errors()->add(
                        'size_stocks',
                        'Invalid or duplicate shoe size. Allowed sizes are US 5 through US 15.'
                    );

                    return;
                }
                $normalized[$norm] = (int) $qty;
            }
        });
    }

    public static function normalizeSizeKey(string $size): string
    {
        $trimmed = trim($size);
        $normalized = preg_replace('/^(US\s*)+/i', 'US ', $trimmed);
        $normalized = preg_replace('/^US\s+/', 'US ', (string) $normalized);

        if (! str_starts_with((string) $normalized, 'US ') && ctype_digit(str_replace('.', '', (string) $normalized))) {
            $normalized = 'US ' . $normalized;
        }

        return (string) $normalized;
    }
}