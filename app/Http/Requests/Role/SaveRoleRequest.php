<?php

namespace App\Http\Requests\Role;

use App\Models\Role;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveRoleRequest extends FormRequest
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
        if ($this->has('role_name') && is_string($this->input('role_name'))) {
            $this->merge([
                'role_name' => trim(strip_tags($this->input('role_name'))),
            ]);
        }
    }

    public function rules(): array
    {
        $uniqueName = Rule::unique('roles', 'name');
        if ($this->record !== null) {
            $uniqueName->ignore($this->record->getKey());
        }

        $rules = [
            'role_name'     => ['required', 'string', 'max:255', $uniqueName],
            'permissions'   => ['sometimes', 'array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ];

        /** @var Role|null $role */
        $role = $this->record;
        if ($role !== null && in_array($role->name, Role::NAMES, true)) {
            $rules['role_name'][] = Rule::in(Role::NAMES);
        }

        return $rules;
    }
}