<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProfileSnowTest extends TestCase
{
    use RefreshDatabase;

    private function fromFrontend()
    {
        return $this->withHeader('Referer', 'http://localhost:5173');
    }

    private function userWithRole(string $role): User
    {
        return User::create([
            'name' => ucfirst($role),
            'email' => $role.'@example.com',
            'password' => Hash::make('password'),
            'role' => $role,
        ]);
    }

    public function test_profile_returns_snow_disabled_by_default(): void
    {
        Profile::create(['name' => 'Test User']);

        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_enabled' => false]);
    }

    public function test_profile_returns_snow_disabled_when_no_profile_exists(): void
    {
        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_enabled' => false]);
    }

    public function test_admin_can_enable_snow_and_read_it_back(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => true,
        ])->assertStatus(200)->assertJson(['snow_enabled' => true]);

        $this->assertDatabaseHas('profile', ['snow_enabled' => 1]);

        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_enabled' => true]);
    }

    public function test_admin_can_disable_snow_again(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User', 'snow_enabled' => true]);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => false,
        ])->assertStatus(200)->assertJson(['snow_enabled' => false]);

        $this->assertDatabaseHas('profile', ['snow_enabled' => 0]);
    }

    public function test_snow_must_be_boolean(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => 'sí',
        ])->assertStatus(422)->assertJsonValidationErrors('snow_enabled');

        $this->assertDatabaseHas('profile', ['snow_enabled' => 0]);
    }

    public function test_omitting_snow_keeps_the_current_value(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User', 'snow_enabled' => true]);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Nombre actualizado',
        ])->assertStatus(200)->assertJson(['snow_enabled' => true]);

        $this->assertDatabaseHas('profile', [
            'name' => 'Nombre actualizado',
            'snow_enabled' => 1,
        ]);
    }

    public function test_guest_cannot_update_snow(): void
    {
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => true,
        ])->assertStatus(401);
    }

    public function test_reader_cannot_update_snow(): void
    {
        $reader = $this->userWithRole('reader');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($reader)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => true,
        ])->assertStatus(403);

        $this->assertDatabaseHas('profile', ['snow_enabled' => 0]);
    }

    public function test_editor_can_update_snow(): void
    {
        $editor = $this->userWithRole('editor');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($editor)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_enabled' => true,
        ])->assertStatus(200);

        $this->assertDatabaseHas('profile', ['snow_enabled' => 1]);
    }

    public function test_snow_does_not_break_existing_profile_fields(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Nuevo Nombre',
            'title' => 'Desarrollador',
            'bio' => 'Biografía de prueba',
            'snow_enabled' => true,
        ])->assertStatus(200);

        $this->assertDatabaseHas('profile', [
            'name' => 'Nuevo Nombre',
            'title' => 'Desarrollador',
            'bio' => 'Biografía de prueba',
            'snow_enabled' => 1,
        ]);
    }
}
