<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\VisitaController;
use App\Http\Controllers\BuscadorController;

// Máximo 10 intentos de login por minuto desde la misma IP
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/visitas', [VisitaController::class, 'registrar'])->middleware('throttle:60,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/buscar', [BuscadorController::class, 'buscar'])->middleware('throttle:60,1');
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/menu', [AuthController::class, 'menu']);
});