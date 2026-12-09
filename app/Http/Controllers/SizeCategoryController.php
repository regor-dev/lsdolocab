<?php

namespace App\Http\Controllers;

use App\Http\Requests\SizeCategory\SaveSizeCategoryRequest;
use App\Models\SizeCategory;
use Illuminate\Database\Eloquent\Model;

class SizeCategoryController extends CrudResourceController
{
    protected function modelClass(): string
    {
        return SizeCategory::class;
    }

    protected function resourceKey(): string
    {
        return 'sizecategory';
    }

    protected function resourceTitle(): string
    {
        return 'Size categories';
    }

    protected function hiddenUiRedirect(): ?string
    {
        return route('product.index');
    }

    protected function fields(): array
    {
        return [['name' => 'category_name', 'label' => 'Category name', 'type' => 'text', 'required' => true]];
    }

    protected function validationRules(?Model $record): array
    {
        return (new SaveSizeCategoryRequest($record))->rules();
    }

    protected function searchableColumns(): array
    {
        return ['category_name'];
    }
}