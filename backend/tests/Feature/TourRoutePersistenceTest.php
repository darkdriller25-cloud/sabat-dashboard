<?php

namespace Tests\Feature;

use App\Models\Agency;
use App\Models\Tour;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class TourRoutePersistenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_tour_route_live_state_is_persisted(): void
    {
        $agency = Agency::create([
            'name' => 'Test Agency',
            'email' => 'agency@example.com',
            'phone' => '123456789',
            'address' => 'Test Street',
            'city' => 'Test City',
            'country' => 'Test Country',
            'contact_person' => 'Test Contact',
            'subscription_status' => 'active',
        ]);

        $user = User::create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => Hash::make('password123'),
            'agency_id' => $agency->id,
            'account_type' => 'sabat_admin',
            'status' => 'active',
        ]);

        $tour = Tour::create([
            'agency_id' => $agency->id,
            'created_by' => $user->id,
            'name' => 'Test Tour',
            'location' => 'Paris',
            'destination_country' => 'London',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDay()->toDateString(),
            'budget' => 1000,
            'status' => 'active',
        ]);

        $payload = [
            'routes' => [[
                'id' => 'route-1',
                'name' => 'Primary route',
                'assignedEmployeeIds' => [1],
                'connections' => [],
                'stops' => [[
                    'id' => 'origin',
                    'type' => 'origin',
                    'label' => 'Paris',
                    'location' => 'Paris',
                    'lat' => 48.8566,
                    'lng' => 2.3522,
                ], [
                    'id' => 'destination',
                    'type' => 'destination',
                    'label' => 'London',
                    'location' => 'London',
                    'lat' => 51.5074,
                    'lng' => -0.1278,
                ]],
                'status' => 'live',
                'currentStopId' => 'origin',
                'etaMinutes' => 45,
                'progressPercent' => 25,
                'startedAt' => now()->toISOString(),
                'completedAt' => null,
                'timeline' => [[
                    'id' => 'entry-1',
                    'type' => 'started',
                    'message' => 'Route started',
                    'timestamp' => now()->toISOString(),
                    'stopLabel' => 'Paris',
                ]],
            ]],
        ];

        $response = $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/tours/' . $tour->id, $payload);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);

        $tour->refresh();
        $this->assertSame('live', $tour->routes[0]['status']);
        $this->assertSame('origin', $tour->routes[0]['currentStopId']);
        $this->assertSame(45, $tour->routes[0]['etaMinutes']);
        $this->assertSame(25, $tour->routes[0]['progressPercent']);
    }
}
