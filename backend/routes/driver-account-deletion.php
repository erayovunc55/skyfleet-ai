<?php

use App\Http\Controllers\Api\DriverAccountDeletionController;
use Illuminate\Support\Facades\Route;

// Loaded from routes/api.php (root API paths, as for driver/dashboard).
Route::post('driver/account-deletion', [DriverAccountDeletionController::class, 'driver'])
    ->middleware(['auth:sanctum', 'throttle:5,1']);
Route::post('public/driver-application-account-deletion', [DriverAccountDeletionController::class, 'applicant'])
    ->middleware('throttle:5,1');
