<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ProfileSnowStyleTest extends TestCase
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

    public function test_profile_uses_off_as_default_style(): void
    {
        Profile::create(['name' => 'Test User']);

        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_style' => 'off']);
    }

    public function test_profile_uses_off_when_no_profile_exists(): void
    {
        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_style' => 'off']);
    }

    public function test_admin_can_save_each_snow_style(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User']);

        foreach (['classic', 'christmas', 'off'] as $style) {
            $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
                'name' => 'Test User',
                'snow_style' => $style,
            ])->assertStatus(200)->assertJson(['snow_style' => $style]);

            $this->assertDatabaseHas('profile', ['snow_style' => $style]);
        }

        $this->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJson(['snow_style' => 'off']);
    }

    public function test_invalid_snow_style_is_rejected(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User', 'snow_style' => 'classic']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_style' => 'nieve',
        ])->assertStatus(422)->assertJsonValidationErrors('snow_style');

        $this->assertDatabaseHas('profile', ['snow_style' => 'classic']);
    }

    public function test_omitting_snow_style_keeps_the_current_value(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User', 'snow_style' => 'christmas']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Nombre actualizado',
        ])->assertStatus(200)->assertJson(['snow_style' => 'christmas']);

        $this->assertDatabaseHas('profile', [
            'name' => 'Nombre actualizado',
            'snow_style' => 'christmas',
        ]);
    }

    public function test_guest_cannot_update_snow_style(): void
    {
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_style' => 'christmas',
        ])->assertStatus(401);
    }

    public function test_reader_cannot_update_snow_style(): void
    {
        $reader = $this->userWithRole('reader');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($reader)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_style' => 'christmas',
        ])->assertStatus(403);

        $this->assertDatabaseHas('profile', ['snow_style' => 'off']);
    }

    public function test_editor_can_update_snow_style(): void
    {
        $editor = $this->userWithRole('editor');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($editor)->putJson('/api/profile', [
            'name' => 'Test User',
            'snow_style' => 'christmas',
        ])->assertStatus(200);

        $this->assertDatabaseHas('profile', ['snow_style' => 'christmas']);
    }

    public function test_snow_style_does_not_break_existing_profile_fields(): void
    {
        $admin = $this->userWithRole('admin');
        Profile::create(['name' => 'Test User']);

        $this->fromFrontend()->actingAs($admin)->putJson('/api/profile', [
            'name' => 'Nuevo Nombre',
            'title' => 'Desarrollador',
            'bio' => 'Biografía de prueba',
            'snow_style' => 'christmas',
        ])->assertStatus(200);

        $this->assertDatabaseHas('profile', [
            'name' => 'Nuevo Nombre',
            'title' => 'Desarrollador',
            'bio' => 'Biografía de prueba',
            'snow_style' => 'christmas',
        ]);
    }

    public function test_schema_replaces_snow_enabled_with_snow_style(): void
    {
        $this->assertTrue(Schema::hasColumn('profile', 'snow_style'));
        $this->assertFalse(Schema::hasColumn('profile', 'snow_enabled'));
    }
}
