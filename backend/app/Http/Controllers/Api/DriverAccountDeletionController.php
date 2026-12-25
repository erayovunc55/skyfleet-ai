<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

final class DriverAccountDeletionController extends Controller
{
    public function driver(Request $request): JsonResponse
    {
        abort_unless($request->user()?->role === 'driver', 403);
        $data = $request->validate([
            'password' => ['required', 'string', 'max:1024'],
            'confirm' => ['required', 'accepted'],
        ]);

        return DB::transaction(function () use ($request, $data) {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            abort_unless($user->role === 'driver' && $user->is_active, 403);
            if (!Hash::check($data['password'], $user->getAuthPassword())) {
                return $this->invalidCredentials();
            }

            return $this->record($user, $user->supplier_id, 'driver');
        }, 3);
    }

    // Applicants may not yet have an active account/token. Verify existing application
    // credentials, not merely a supplied ID. This never logs the applicant in.
    public function applicant(Request $request): JsonResponse
    {
        $data = $request->validate([
            'application_id' => ['required', 'integer', 'min:1'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'max:1024'],
            'confirm' => ['required', 'accepted'],
        ]);

        return DB::transaction(function () use ($data) {
            $email = mb_strtolower(trim($data['email']));
            $supplier = Supplier::query()->find($data['application_id']);
            $user = User::query()->where('supplier_id', $data['application_id'])
                ->where('role', 'supplier')->where('email', $email)->lockForUpdate()->first();

            if (!$supplier || !$user || mb_strtolower((string) $supplier->email) !== $email
                || !Hash::check($data['password'], $user->getAuthPassword())) {
                return $this->invalidCredentials();
            }

            // Only the verified applicant's own account and personal application data.
            // Supplier-wide removal is NOT authorized by this endpoint.
            return $this->record($user, $supplier->id, 'applicant');
        }, 3);
    }

    private function invalidCredentials(): JsonResponse
    {
        return response()->json(['code' => 'invalid_credentials'], 422);
    }

    private function record(User $user, ?int $supplierId, string $source): JsonResponse
    {
        // Both entry points lock the requesting user. The unique index also protects
        // retries and concurrent requests. No client can choose the target driver.
        $table = DB::table('driver_account_deletion_requests');
        $row = $table->where('user_id', $user->id)->first();
        if (!$row) {
            $now = now();
            $reference = (string) Str::uuid();
            DB::table('driver_account_deletion_requests')->insert([
                'reference' => $reference,
                'user_id' => $user->id,
                'supplier_id' => $supplierId,
                'source' => $source,
                'status' => 'pending',
                'due_at' => $now->copy()->addDays(30),
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $row = DB::table('driver_account_deletion_requests')->where('reference', $reference)->first();
        }

        return response()->json([
            'reference' => $row->reference,
            'status' => $row->status,
            'due_at' => $row->due_at,
        ], 202);
    }
}
