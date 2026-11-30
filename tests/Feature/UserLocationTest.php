<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\ActsAsAdmin;
use Tests\TestCase;

class UserLocationTest extends TestCase
{
    use RefreshDatabase;
    use ActsAsAdmin;

    public function test_user_coordinates_are_not_stored_on_users_table(): void
    {
        $this->actingAsAdmin();
        $role = Role::factory()->create();

        $this->post('/admin/user', [
            'name' => 'Mapped User',
            'email' => 'mapped-user@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role_id' => $role->id,
            'address' => 'Manila, Philippines',
            'latitude' => '14.5995',
            'longitude' => '120.9842',
        ])->assertRedirect('/admin/user');

        $user = User::query()->where('email', 'mapped-user@example.com')->firstOrFail();

        // users.latitude / users.longitude were dropped; coordinates now live on saved_addresses.
        $this->assertNull($user->latitude);
        $this->assertNull($user->longitude);
    }
}
