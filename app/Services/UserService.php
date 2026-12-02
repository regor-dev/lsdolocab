<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserService
{
    protected function sanitizeUserData(array $data): array
    {
        $sanitized = [];

        if (in_array($data['remove_image'] ?? false, [true, 1, '1'], true)) {
            $sanitized['img'] = null;
        } elseif (array_key_exists('img', $data)) {
            $sanitized['img'] = $data['img'];
        }

        foreach (['name', 'address', 'phone', 'cellphone_number', 'gender', 'billing_name', 'billing_address', 'billing_city', 'billing_postal_code', 'billing_country', 'payment_method', 'payment_reference'] as $field) {
            if (array_key_exists($field, $data)) {
                $sanitized[$field] = is_string($data[$field]) && $data[$field] !== ''
                    ? trim(strip_tags($data[$field]))
                    : ($data[$field] === '' ? null : $data[$field]);
            }
        }

        // The `address` column is a plain string column, not an array cast:
        // keep any structured address as JSON so `users.address` retains it.
        if (array_key_exists('address', $sanitized) && is_array($sanitized['address'])) {
            $sanitized['address'] = json_encode($sanitized['address']);
        }

        if (array_key_exists('email', $data)) {
            $sanitized['email'] = is_string($data['email'])
                ? strtolower(trim($data['email']))
                : $data['email'];
        }

        if (array_key_exists('birth_date', $data)) {
            $sanitized['birth_date'] = ! empty($data['birth_date'])
                ? Carbon::parse($data['birth_date'])->format('Y-m-d')
                : null;
        }

        if (array_key_exists('role_id', $data)) {
            $sanitized['role_id'] = $data['role_id'] !== null
                ? (int) $data['role_id']
                : null;
        }

        if (array_key_exists('password', $data)) {
            $sanitized['password'] = $data['password'];
        }

        return $sanitized;
    }

    /**
     * Return the structured address components (street, barangay, city,
     * province, postal_code) from a profile payload. The address may arrive
     * as a JSON object (string or array) or as separate top-level fields.
     */
    protected function addressParts(array $data): array
    {
        $parts = [];

        $raw = $data['address'] ?? null;
        if (is_array($raw)) {
            $parts = $raw;
        } elseif (is_string($raw) && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                $parts = $decoded;
            }
        }

        $postalCode = $data['postal_code'] ?? $data['zip_code'] ?? null;
        foreach (['street', 'barangay', 'city', 'province', 'postal_code'] as $key) {
            $value = $key === 'postal_code' ? $postalCode : ($data[$key] ?? null);
            if (is_string($value) && $value !== '') {
                $parts[$key] = $value;
            }
        }

        return array_filter($parts, fn ($value): bool => is_string($value) && $value !== '');
    }

    public function getPaginatedUsers(array $filters = []): LengthAwarePaginator
    {
        return User::paginated($filters);
    }

    public function getAllRoles(): Collection
    {
        return Role::allRoles();
    }

    public function getUserWithRoles(User $user): User
    {
        return $user->load('roles');
    }

    public function createUser(array $data): User
    {
        $data = $this->sanitizeUserData($data);

        return DB::transaction(function () use ($data) {
            $age = ! empty($data['birth_date'])
                ? Carbon::parse($data['birth_date'])->age
                : null;

            $user = User::create([
                'name' => $data['name'] ?? null,
                'email' => $data['email'] ?? null,
                'password' => Hash::make($data['password']),
                'birth_date' => $data['birth_date'] ?? null,
                'age' => $age,
                'gender' => $data['gender'] ?? null,
                'address' => $data['address'] ?? null,
                'img' => $data['img'] ?? null,
                'phone' => $data['phone'] ?? null,
                'billing_name' => $data['billing_name'] ?? null,
                'billing_address' => $data['billing_address'] ?? null,
                'billing_city' => $data['billing_city'] ?? null,
                'billing_postal_code' => $data['billing_postal_code'] ?? null,
                'billing_country' => $data['billing_country'] ?? null,
                'payment_method' => $data['payment_method'] ?? null,
                'payment_reference' => $data['payment_reference'] ?? null,
            ]);

            if (! empty($data['role_id'])) {
                $user->syncRoles(Role::findOrFail($data['role_id']));
            }

            return $user;
        });
    }

    public function registerCustomer(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $user = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'gender' => $data['gender'],
            ]);
            $customerRole = Role::firstOrCreate([
                'name' => 'Customer',
                'guard_name' => 'web',
            ]);
            $user->assignRole($customerRole);

            return $user;
        });
    }

    public function needsProfileCompletion(User $user): bool
    {
        return $user->isCustomer() && ! $user->hasCompletedProfile();
    }

    public function completeProfile(User $user, array $data): void
    {
        $birthDate = Carbon::parse($data['birth_date']);

        $sanitized = $this->sanitizeUserData($data);

        // Build the structured address from the JSON `address` payload and/or
        // the separate street/barangay/city/province/postal_code fields so
        // users.address always stores the structured JSON and
        // billing_address is derived cleanly from street and barangay.
        $addressParts = $this->addressParts($data);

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
        $data = $this->sanitizeUserData($data);

        $addressParts = $this->addressParts($data);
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

    public function updatePassword(User $user, string $password): void
    {
        $user->update([
            'password' => Hash::make($password),
        ]);
    }

    public function deleteAccount(User $user): bool
    {
        return DB::transaction(fn () => $user->delete());
    }

    public function updateUser(User $user, array $data): bool
    {
        $data = $this->sanitizeUserData($data);

        return DB::transaction(function () use ($user, $data) {
            $updateData = [];

            foreach (['name', 'email', 'address', 'img', 'phone', 'gender', 'billing_name', 'billing_address', 'billing_city', 'billing_postal_code', 'billing_country', 'payment_method', 'payment_reference'] as $field) {
                if (array_key_exists($field, $data)) {
                    $updateData[$field] = $data[$field];
                }
            }

            if (array_key_exists('birth_date', $data)) {
                $updateData['birth_date'] = $data['birth_date'];
                $updateData['age'] = $data['birth_date']
                    ? Carbon::parse($data['birth_date'])->age
                    : null;
            }

            if (! empty($data['password'])) {
                $updateData['password'] = Hash::make($data['password']);
            }

            $updated = $user->update($updateData);

            if (! empty($data['role_id'])) {
                $user->syncRoles(Role::findOrFail($data['role_id']));
            }

            return $updated;
        });
    }

    public function deleteUser(User $user): bool
    {
        return DB::transaction(function () use ($user) {
            return $user->delete();
        });
    }
}
