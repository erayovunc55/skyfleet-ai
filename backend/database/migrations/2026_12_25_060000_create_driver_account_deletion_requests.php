<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('driver_account_deletion_requests', function (Blueprint $table): void {
            $table->uuid('reference')->primary();
            // Deliberately no cascading FK: the minimal audit record survives account deletion.
            $table->unsignedBigInteger('user_id')->nullable()->unique();
            $table->unsignedBigInteger('supplier_id')->nullable();
            $table->string('source', 24);
            $table->string('status', 16)->default('pending')->index();
            $table->timestamp('due_at');
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        // Do not remove real requests by rolling back a release.
        if (\Illuminate\Support\Facades\DB::table('driver_account_deletion_requests')->exists()) {
            throw new \RuntimeException('Resolve and securely migrate deletion requests before rollback.');
        }
        Schema::dropIfExists('driver_account_deletion_requests');
    }
};
