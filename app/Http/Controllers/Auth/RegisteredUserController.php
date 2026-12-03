<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\StoreRegisteredUserRequest;
use App\Models\User;
use App\Services\AuthRegistrationService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function __construct(private AuthRegistrationService $authRegistrationService) {}

    /**
     * Show the registration page.
     */
    public function create(): Response
    {
        return Inertia::render('auth/register');
    }

    /**
     * Handle an incoming registration request.
     *
     * @throws ValidationException
     */
    public function store(StoreRegisteredUserRequest $request): RedirectResponse
    {
        $user = $this->authRegistrationService->registerCustomer($request->validated());

        event(new Registered($user));

        Auth::login($user);

        return $this->authRegistrationService->needsProfileCompletion($user)
            ? to_route('profile.complete')
            : to_route('dashboard');
    }
}
