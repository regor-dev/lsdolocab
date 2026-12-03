<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthRegistrationService
{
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
        return $user->isCustomer() && !$user->hasCompletedProfile();
    }
}
