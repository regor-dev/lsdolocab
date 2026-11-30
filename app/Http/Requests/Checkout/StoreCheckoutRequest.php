<?php

namespace App\Http\Requests\Checkout;

use App\Services\Location\PhilippineLocationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $billing = $this->input('billing');

        if (is_array($billing)
            && (! is_string($billing['postal_code'] ?? null) || $billing['postal_code'] === '')
            && is_string($billing['city'] ?? null) && $billing['city'] !== '') {
            // Back-fill the postal code from the selected Negros Island city
            // when it is left empty (e.g. "City of Victorias" -> "6119",
            // "Manapla" -> "6120") before the order and customer profile are
            // saved by CheckoutService::placeOrder.
            $resolved = app(PhilippineLocationService::class)->resolveZipCode($billing['city']);
            if ($resolved !== null) {
                $this->merge(['billing.postal_code' => $resolved]);
            }
        }

        // Append the barangay to the street address when both are provided so
        // the full address is stored in billing.address ("<street>, <barangay>")
        // without needing a DB schema change.
        if (is_array($billing)
            && is_string($billing['address'] ?? null) && $billing['address'] !== ''
            && is_string($billing['barangay'] ?? null) && $billing['barangay'] !== '') {
            $this->merge(['billing.address' => $billing['address'] . ', ' . $billing['barangay']]);
        }

        // Default billing.address to the selected city (or street +
        // barangay + city) so address validation does not fail when a
        // customer only picks a city.
        if (is_array($billing)
            && empty($billing['address'] ?? null)
            && is_string($billing['city'] ?? null) && $billing['city'] !== '') {
            $street = (string) ($billing['street'] ?? '');
            $barangay = (string) ($billing['barangay'] ?? '');
            $parts = array_filter([$street, $barangay, $billing['city']], fn ($part) => $part !== '');
            $this->merge(['billing.address' => implode(', ', $parts) ?: $billing['city']]);
        }
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'items.*.size' => ['required', 'string', 'max:20'],
            'billing' => ['sometimes', 'array'],
            'billing.name' => ['required_with:billing', 'string', 'max:255'],
            'billing.phone' => ['required_with:billing', 'string', 'max:30'],
            'billing.address' => ['required_with:billing', 'string', 'max:255'],
            'billing.city' => ['required_with:billing', 'string', 'max:100'],
            'billing.province' => ['nullable', 'string', 'max:100'],
            'billing.barangay' => ['nullable', 'string', 'max:255'],
            'billing.street' => ['nullable', 'string', 'max:255'],
            'billing.postal_code' => ['nullable', 'string', 'max:30'],
            'billing.country' => ['required_with:billing', 'string', 'max:100'],
            'payment_method' => ['nullable', 'string', Rule::in(['gcash', 'cod', 'counter'])],
            'payment_reference' => ['nullable', 'string', 'max:100'],
        ];
    }
}
