<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Supplier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DriverAccountDeletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_driver_self_only_confirmation_and_retries(): void
    {
        $driver = User::factory()->create(['role' => 'driver', 'is_active' => true, 'password' => Hash::make('Valid123!')]);
        $other = User::factory()->create(['role' => 'driver', 'is_active' => true]);

        $this->postJson('/driver/account-deletion', ['password' => 'Valid123!', 'confirm' => true])->assertUnauthorized();
        Sanctum::actingAs($driver);
        $this->postJson('/driver/account-deletion', ['password' => 'Wrong123!', 'confirm' => true])->assertUnprocessable();
        $this->postJson('/driver/account-deletion', ['password' => 'Valid123!', 'confirm' => false])->assertUnprocessable();
        $this->assertDatabaseCount('driver_account_deletion_requests', 0);

        $request = ['password' => 'Valid123!', 'confirm' => true, 'user_id' => $other->id, 'supplier_id' => 999];
        $reference = $this->postJson('/driver/account-deletion', $request)
            ->assertStatus(202)->assertJsonPath('status', 'pending')->json('reference');
        $this->postJson('/driver/account-deletion', $request)->assertStatus(202)->assertJsonPath('reference', $reference);
        $this->assertDatabaseCount('driver_account_deletion_requests', 1);
        $this->assertDatabaseHas('driver_account_deletion_requests', ['user_id' => $driver->id, 'supplier_id' => null]);
        $this->assertDatabaseHas('users', ['id' => $other->id, 'is_active' => true]);
        $this->assertDatabaseHas('users', ['id' => $driver->id, 'is_active' => true]);
        $this->artisan('skyfleet:driver-account-deletion', [
            'action' => 'complete', 'reference' => $reference,
            '--personal-data-erased' => true, '--confirmation-sent' => true,
        ])->assertFailed();
        // Synthetic isolated database only. Closure must record actual deletion,
        // clear identifying links and reject an already-closed case.
        DB::table('users')->where('id', $driver->id)->delete();
        $this->artisan('skyfleet:driver-account-deletion', [
            'action' => 'complete', 'reference' => $reference,
            '--personal-data-erased' => true, '--confirmation-sent' => true,
        ])->assertSuccessful();
        $this->assertDatabaseHas('driver_account_deletion_requests', [
            'reference' => $reference, 'user_id' => null, 'supplier_id' => null, 'status' => 'completed',
        ]);
    }

    public function test_other_roles_cannot_use_driver_endpoint(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin);
        $this->postJson('/driver/account-deletion', ['password' => 'password', 'confirm' => true])->assertForbidden();
        $this->assertDatabaseCount('driver_account_deletion_requests', 0);
    }

    public function test_applicant_requires_exact_verified_credentials_and_preserves_shared_supplier(): void
    {
        $supplier = Supplier::create(['company_name' => 'Synthetic', 'email' => 'applicant@example.test',
            'slug' => 'synthetic-'.Str::random(8), 'country_code' => 'TR', 'timezone' => 'UTC',
            'status' => 'pending', 'is_active' => false]);
        $applicant = User::factory()->create(['role' => 'supplier', 'supplier_id' => $supplier->id,
            'email' => 'applicant@example.test', 'is_active' => false, 'password' => Hash::make('Valid123!')]);
        $another = User::factory()->create(['role' => 'driver', 'supplier_id' => $supplier->id, 'is_active' => true]);
        $data = ['application_id' => $supplier->id, 'email' => $applicant->email, 'password' => 'Wrong123!', 'confirm' => true];
        $path = '/public/driver-application-account-deletion';
        $this->postJson($path, $data)->assertUnprocessable();
        $data['password'] = 'Valid123!';
        $this->postJson($path, array_merge($data, ['email' => $another->email]))->assertUnprocessable();
        $this->assertDatabaseCount('driver_account_deletion_requests', 0);
        $reference = $this->postJson($path, $data)->assertStatus(202)->json('reference');
        $this->postJson($path, $data)->assertStatus(202)->assertJsonPath('reference', $reference);
        $this->assertDatabaseCount('driver_account_deletion_requests', 1);
        $this->assertDatabaseHas('driver_account_deletion_requests', ['user_id' => $applicant->id, 'supplier_id' => $supplier->id]);
        $this->assertDatabaseHas('users', ['id' => $another->id, 'is_active' => true]);
        $this->assertDatabaseHas('suppliers', ['id' => $supplier->id]);
        $this->assertSame('pending', DB::table('driver_account_deletion_requests')->where('reference', $reference)->value('status'));
    }
}
