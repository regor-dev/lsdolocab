<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\DeleteAccountRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Services\UserService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function __construct(private UserService $userService) {}

    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'user' => $request->user(),
            'customerProfile' => $request->user()->toCustomerProfile(),
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Show the editable profile form.
     */
    public function editForm(Request $request): Response
    {
        return Inertia::render('settings/edit-profile', [
            'user' => $request->user(),
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
        ]);
    }

    /**
     * Update the user's profile settings.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $data = $request->session()->get('profile.settings.data');

        if ($data) {
            // Preview flow: session data was already validated via the preview request
            $this->userService->updateProfileSettings($request->user(), $data);
            $request->session()->forget('profile.settings.data');
            return to_route('profile.edit')->with('success', 'Profile updated successfully.');
        }

        // Direct flow: validated via ProfileUpdateRequest
        $validated = $request->validated();

        // Keep phone and cellphone_number in sync: whichever is provided is
        // mirrored onto the other so both fields reflect the latest value.
        if (array_key_exists('phone', $validated) && ! array_key_exists('cellphone_number', $validated)) {
            $validated['cellphone_number'] = $validated['phone'];
        } elseif (array_key_exists('cellphone_number', $validated) && ! array_key_exists('phone', $validated)) {
            $validated['phone'] = $validated['cellphone_number'];
        }

        // Compose the full name from first_name / middle_initial / last_name
        // when both name parts are submitted, and keep billing_name aligned:
        // a blank billing name, or one that still matches the previous name,
        // follows the new name.
        if ($request->filled('first_name') && $request->filled('last_name')) {
            $firstName = $request->input('first_name');
            $middleInitial = $request->input('middle_initial');
            $lastName = $request->input('last_name');
            $fullName = trim($firstName . ($middleInitial ? ' ' . rtrim($middleInitial, '.') . '.' : '') . ' ' . $lastName);
            $validated['name'] = $fullName;
            $previousName = $request->user()->name;
            if (empty($validated['billing_name'] ?? null) || $validated['billing_name'] === $previousName) {
                $validated['billing_name'] = $fullName;
            }
        }

        // Merge any submitted delivery-address fields (street, barangay, city,
        // postal_code, country) into the existing users.address JSON so a
        // partial address update persists instead of replacing the stored
        // address, and compose billing_address from street / barangay.
        if (array_key_exists('street', $validated)
            || array_key_exists('barangay', $validated)
            || array_key_exists('city', $validated)
            || array_key_exists('postal_code', $validated)
            || array_key_exists('country', $validated)) {
            $street = $validated['street'] ?? null;
            $barangay = $validated['barangay'] ?? null;
            $city = $validated['city'] ?? null;
            $postalCode = $validated['postal_code'] ?? null;
            $country = $validated['country'] ?? null;

            $parts = array_filter([$street, $barangay], fn ($part) => is_string($part) && $part !== '');
            if ($parts !== []) {
                $validated['billing_address'] = implode(', ', $parts);
            }

            $decodedAddress = [];
            $addressRaw = $validated['address'] ?? $request->user()->address;
            if (is_string($addressRaw) && $addressRaw !== '') {
                $decoded = json_decode($addressRaw, true);
                if (is_array($decoded)) {
                    $decodedAddress = $decoded;
                }
            }
            foreach (['street' => $street, 'barangay' => $barangay, 'city' => $city, 'postal_code' => $postalCode, 'country' => $country] as $key => $value) {
                if ($value !== null) {
                    $decodedAddress[$key] = $value === '' ? null : (string) $value;
                }
            }
            $decodedAddress = array_filter($decodedAddress, fn ($value) => is_string($value) && $value !== '');
            $validated['address'] = $decodedAddress !== [] ? json_encode($decodedAddress) : null;
        }

        // Fall back to the primary profile fields when billing fields are
        // left empty while name / address are set. A structured address JSON
        // is not copied verbatim into billing_address.
        if (empty($validated['billing_name'] ?? null) && ! empty($validated['name'] ?? null)) {
            $validated['billing_name'] = $validated['name'];
        }
        if (empty($validated['billing_address'] ?? null)
            && is_string($addressText = $validated['address'] ?? null)
            && $addressText !== ''
            && ! is_array(json_decode($addressText, true))) {
            $validated['billing_address'] = $addressText;
        }

        // Mirror top-level delivery fields onto the billing_* columns when the
        // billing variant was not submitted directly, so a partial
        // delivery-address update lands in both users.address JSON and the
        // billing_* columns.
        if (! array_key_exists('billing_city', $validated)
            && array_key_exists('city', $validated)
            && $validated['city'] !== null) {
            $validated['billing_city'] = $validated['city'] === '' ? null : trim((string) $validated['city']);
        }
        if (! array_key_exists('billing_postal_code', $validated)
            && array_key_exists('postal_code', $validated)
            && $validated['postal_code'] !== null) {
            $validated['billing_postal_code'] = $validated['postal_code'] === '' ? null : trim((string) $validated['postal_code']);
        }
        if (! array_key_exists('billing_country', $validated)
            && array_key_exists('country', $validated)
            && $validated['country'] !== null) {
            $validated['billing_country'] = $validated['country'] === '' ? null : trim((string) $validated['country']);
        }

        $this->userService->updateProfileSettings($request->user(), $validated);

        return to_route('profile.edit')->with('success', 'Profile updated successfully.');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(DeleteAccountRequest $request): RedirectResponse
    {
        $user = $request->user();

        Auth::logout();

        $this->userService->deleteAccount($user);

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
