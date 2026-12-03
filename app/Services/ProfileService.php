<?php

namespace App\Services;

use App\Models\User;
use Carbon\Carbon;

class ProfileService
{
    public function __construct(
        protected UserService $userService,
    ) {}

    public function completeProfile(User $user, array $data): void
    {
        $birthDate = Carbon::parse($data['birth_date']);

        $sanitized = $this->userService->sanitizeUserData($data);

        $addressParts = $this->userService->addressParts($data);

        $street = (string) ($addressParts['street'] ?? '');
        $barangay = (string) ($addressParts['barangay'] ?? '');
        $city = $addressParts['city'] ?? null;
        $country = $addressParts['country'] ?? 'Philippines';

        $billingAddress = null;
        if ($street !== '' && $barangay !== '') {
            $billingAddress = trim($street.', '.$barangay);
        } elseif ($street !== '') {
            $billingAddress = $street;
        } elseif ($barangay !== '') {
            $billingAddress = $barangay;
        } elseif ($sanitized['billing_address'] ?? null) {
            $billingAddress = $sanitized['billing_address'];
        } elseif (is_string($data['address'] ?? null) && $data['address'] !== '') {
            $billingAddress = $data['address'];
        }

        $addressForStorage = null;
        if (! empty($addressParts)) {
            $addressForStorage = json_encode($addressParts);
        } elseif (is_string($data['address'] ?? null) && $data['address'] !== '') {
            $addressForStorage = $data['address'];
        }

        $user->forceFill([
            'birth_date' => $birthDate->toDateString(),
            'age' => $birthDate->age,
            'gender' => $sanitized['gender'] ?? $user->gender,
            'address' => $addressForStorage,
            'cellphone_number' => $sanitized['cellphone_number'] ?? null,
            'billing_name' => $sanitized['billing_name'] ?? $user->name,
            'billing_address' => $sanitized['billing_address'] ?? $billingAddress,
            'billing_city' => $sanitized['billing_city'] ?? $city,
            'billing_postal_code' => $sanitized['billing_postal_code'] ?? $sanitized['postal_code'] ?? null,
            'billing_country' => $sanitized['billing_country'] ?? $country,
            'phone' => $sanitized['cellphone_number'] ?? null,
        ])->save();
    }

    public function updateProfileSettings(User $user, array $data): void
    {
        $data = $this->userService->sanitizeUserData($data);

        $addressParts = $this->userService->addressParts($data);
        if (! empty($addressParts)) {
            $data['address'] = json_encode($addressParts);
        }

        $street = (string) ($addressParts['street'] ?? '');
        $barangay = (string) ($addressParts['barangay'] ?? '');
        if (! array_key_exists('billing_address', $data) && ($street !== '' || $barangay !== '')) {
            $data['billing_address'] = $street !== '' && $barangay !== ''
                ? trim($street.', '.$barangay)
                : ($street !== '' ? $street : $barangay);
        }

        $user->fill($data);

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();
    }
}
