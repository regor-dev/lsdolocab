<?php

namespace App\Http\Requests\SizeCategory;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveSizeCategoryRequest extends FormRequest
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
        if ($this->has('category_name') && is_string($this->input('category_name'))) {
            $this->merge([
                'category_name' => trim(strip_tags($this->input('category_name'))),
            ]);
        }
    }

    public function rules(): array
    {
        $uniqueName = Rule::unique('size_categories', 'category_name');
        if ($this->record !== null) {
            $uniqueName->ignore($this->record->getKey());
        }

        return [
            'category_name' => ['required', 'string', 'max:255', $uniqueName],
        ];
    }
}