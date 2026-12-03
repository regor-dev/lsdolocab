<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\CompleteProfileRequest;
use App\Services\AuthRegistrationService;
use App\Services\ProfileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileCompletionController extends Controller
{
    public function __construct(
        private AuthRegistrationService $authRegistrationService,
        private ProfileService $profileService,
    ) {}

    public function edit(Request $request): Response|RedirectResponse
    {
        if (! $this->authRegistrationService->needsProfileCompletion($request->user())) {
            return to_route('dashboard');
        }

        return Inertia::render('auth/complete-profile', [
            'sessionData' => $request->session()->get('profile.complete.data', []),
        ]);
    }

    public function preview(CompleteProfileRequest $request): Response|RedirectResponse
    {
        if ($request->isMethod('POST')) {
            $validated = $request->validated();
            $request->session()->put('profile.complete.data', $validated);
        }

        return Inertia::render('auth/preview-profile', [
            'data' => $request->session()->get('profile.complete.data'),
        ]);
    }

    public function update(CompleteProfileRequest $request): RedirectResponse
    {
        $data = $request->session()->get('profile.complete.data');

        if ($data) {
            // Preview flow: session data was already validated via the preview request
            if (empty($data['billing_city'] ?? null) && ! empty($data['city'] ?? null)) {
                $data['billing_city'] = $data['city'];
            }
            $this->profileService->completeProfile($request->user(), $data);
            $request->session()->forget('profile.complete.data');
            return to_route('shop')->with('success', 'Your profile is complete.');
        }

        // Direct flow: validated via CompleteProfileRequest
        $validated = $request->validated();

        // Mirror the selected Negros Island city onto billing_city so the city
        // is persisted in its own column alongside the structured address JSON.
        if (empty($validated['billing_city'] ?? null) && ! empty($validated['city'] ?? null)) {
            $validated['billing_city'] = $validated['city'];
        }

        $this->profileService->completeProfile($request->user(), $validated);
        return to_route('shop')->with('success', 'Your profile is complete.');
    }
}
