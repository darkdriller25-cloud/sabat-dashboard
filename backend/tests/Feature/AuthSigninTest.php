<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthSigninTest extends TestCase
{
    use RefreshDatabase;

    public function test_signin_returns_invalid_credentials_for_unknown_email(): void
    {
        User::create([
            'name' => 'Existing User',
            'email' => 'existing@example.com',
            'username' => 'existinguser',
            'password' => Hash::make('StrongPass123!'),
            'account_type' => 'sabat_admin',
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/v1/auth/signin', [
            'identifier' => 'missing@example.com',
            'password' => 'StrongPass123!',
        ]);

        $response->assertStatus(401);
        $response->assertJsonPath('message', 'Invalid credentials');
    }

    public function test_signin_with_username_identifier(): void
    {
        User::create([
            'name' => 'Existing User',
            'email' => 'existing@example.com',
            'username' => 'existinguser',
            'password' => Hash::make('StrongPass123!'),
            'account_type' => 'sabat_admin',
            'email_verified_at' => now(),
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/v1/auth/signin', [
            'identifier' => 'existinguser',
            'password' => 'StrongPass123!',
        ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);
        $this->assertArrayHasKey('access_token', $response->json('data'));
    }
}
