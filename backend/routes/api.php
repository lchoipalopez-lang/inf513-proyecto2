<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BuscadorController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\VisitaController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\AreaController;
use App\Http\Controllers\DocenteController;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/visitas', [VisitaController::class, 'registrar'])->middleware('throttle:60,1');

Route::middleware(['auth:sanctum', 'registrar.acceso'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/menu', [AuthController::class, 'menu']);
    Route::get('/buscar', [BuscadorController::class, 'buscar'])->middleware('throttle:60,1');
    Route::get('/dashboard', [DashboardController::class, 'index'])->middleware('permiso:dashboard.ver');

        Route::middleware('permiso:areas.ver')->group(function () {
        Route::get('/areas', [AreaController::class, 'index']);
        Route::get('/docentes', [DocenteController::class, 'index']);
    });

    Route::middleware('permiso:areas.gestionar')->group(function () {
        Route::post('/areas', [AreaController::class, 'store']);
        Route::put('/areas/{area}', [AreaController::class, 'update']);
        Route::patch('/areas/{area}/estado', [AreaController::class, 'cambiarEstado']);
        Route::post('/docentes', [DocenteController::class, 'store']);
        Route::put('/docentes/{docente}', [DocenteController::class, 'update']);
        Route::patch('/docentes/{docente}/estado', [DocenteController::class, 'cambiarEstado']);
    });


    // Gestión de usuarios: solo roles con el permiso usuarios.gestionar
    Route::middleware('permiso:usuarios.gestionar')->group(function () {
        Route::get('/roles', [UsuarioController::class, 'roles']);
        Route::get('/usuarios', [UsuarioController::class, 'index']);
        Route::post('/usuarios', [UsuarioController::class, 'store']);
        Route::put('/usuarios/{usuario}', [UsuarioController::class, 'update']);
        Route::patch('/usuarios/{usuario}/estado', [UsuarioController::class, 'cambiarEstado']);
    });
});