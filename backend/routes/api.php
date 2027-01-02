<?php

use App\Http\Controllers\AreaController;
use App\Http\Controllers\AuditoriaController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BitacoraController;
use App\Http\Controllers\BuscadorController;
use App\Http\Controllers\CitaController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocenteController;
use App\Http\Controllers\EstudianteController;
use App\Http\Controllers\HorarioController;
use App\Http\Controllers\PacienteController;
use App\Http\Controllers\PagoController;
use App\Http\Controllers\PagoElectronicoController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\VisitaController;
use Illuminate\Support\Facades\Route;

// ---------- Rutas públicas ----------
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/visitas', [VisitaController::class, 'registrar'])->middleware('throttle:60,1');

// ---------- Rutas protegidas (requieren token) ----------
Route::middleware(['auth:sanctum', 'registrar.acceso'])->group(function () {

    // Sesión y menú
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/menu', [AuthController::class, 'menu']);

    // Búsqueda global
    Route::get('/buscar', [BuscadorController::class, 'buscar'])->middleware('throttle:60,1');

    // Panel de estadísticas
    Route::get('/dashboard', [DashboardController::class, 'index'])->middleware('permiso:dashboard.ver');

    // Bitácora de accesos y auditoría de acciones
    Route::get('/bitacora', [BitacoraController::class, 'index'])->middleware('permiso:bitacora.ver');
    Route::get('/auditoria', [AuditoriaController::class, 'index'])->middleware('permiso:auditoria.ver');

    // Usuarios y roles
    Route::middleware('permiso:usuarios.gestionar')->group(function () {
        Route::get('/roles', [UsuarioController::class, 'roles']);
        Route::get('/usuarios', [UsuarioController::class, 'index']);
        Route::post('/usuarios', [UsuarioController::class, 'store']);
        Route::put('/usuarios/{usuario}', [UsuarioController::class, 'update']);
        Route::patch('/usuarios/{usuario}/estado', [UsuarioController::class, 'cambiarEstado']);
    });

    // Áreas y docentes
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

    // Estudiantes
    Route::middleware('permiso:estudiantes.ver')->group(function () {
        Route::get('/estudiantes', [EstudianteController::class, 'index']);
    });

    Route::middleware('permiso:estudiantes.gestionar')->group(function () {
        Route::post('/estudiantes', [EstudianteController::class, 'store']);
        Route::put('/estudiantes/{estudiante}', [EstudianteController::class, 'update']);
        Route::patch('/estudiantes/{estudiante}/estado', [EstudianteController::class, 'cambiarEstado']);
    });

    // Horarios
    Route::middleware('permiso:horarios.ver')->group(function () {
        Route::get('/horarios', [HorarioController::class, 'index']);
    });

    Route::middleware('permiso:horarios.gestionar')->group(function () {
        Route::get('/horarios/opciones', [HorarioController::class, 'opciones']);
        Route::post('/horarios', [HorarioController::class, 'store']);
        Route::put('/horarios/{horario}', [HorarioController::class, 'update']);
        Route::patch('/horarios/{horario}/estado', [HorarioController::class, 'cambiarEstado']);
        Route::put('/horarios/{horario}/estudiantes', [HorarioController::class, 'asignarEstudiantes']);
    });

    // Pacientes
    Route::middleware('permiso:pacientes.ver')->group(function () {
        Route::get('/pacientes', [PacienteController::class, 'index']);
    });

    Route::middleware('permiso:pacientes.gestionar')->group(function () {
        Route::post('/pacientes', [PacienteController::class, 'store']);
        Route::put('/pacientes/{paciente}', [PacienteController::class, 'update']);
        Route::patch('/pacientes/{paciente}/estado', [PacienteController::class, 'cambiarEstado']);
    });

    // Citas
    Route::middleware('permiso:citas.ver')->group(function () {
        Route::get('/citas', [CitaController::class, 'index']);
    });

    Route::middleware('permiso:citas.gestionar')->group(function () {
        Route::get('/citas/opciones', [CitaController::class, 'opciones']);
        Route::post('/citas', [CitaController::class, 'store']);
        Route::put('/citas/{cita}', [CitaController::class, 'update']);
        Route::patch('/citas/{cita}/estado', [CitaController::class, 'cambiarEstado']);
    });

    // Pagos: consulta
    Route::middleware('permiso:pagos.ver')->group(function () {
        Route::get('/pagos', [PagoController::class, 'index']);
        Route::get('/pagos/opciones', [PagoController::class, 'opciones']);
        Route::get('/metodos-pago', [PagoElectronicoController::class, 'metodos']);
        Route::get('/transacciones', [PagoElectronicoController::class, 'transacciones']);
        Route::get('/planes-pago', [PagoElectronicoController::class, 'planes']);
    });

    // Pagos: registro (Caja real y pagos electrónicos simulados)
    Route::middleware('permiso:pagos.registrar')->group(function () {
        Route::post('/pagos', [PagoController::class, 'store']);
        Route::patch('/pagos/{pago}/anular', [PagoController::class, 'anular']);

        Route::post('/metodos-pago', [PagoElectronicoController::class, 'crearMetodo']);
        Route::patch('/metodos-pago/{metodo}/estado', [PagoElectronicoController::class, 'estadoMetodo']);
        Route::post('/pagos-simulados', [PagoElectronicoController::class, 'pagar']);
        Route::patch('/transacciones/{transaccion}/resolver', [PagoElectronicoController::class, 'resolver']);
        Route::post('/planes-pago', [PagoElectronicoController::class, 'crearPlan']);
        Route::patch('/planes-pago/{plan}/cancelar', [PagoElectronicoController::class, 'cancelarPlan']);
        Route::post('/cuotas/{cuota}/pagar', [PagoElectronicoController::class, 'pagarCuota']);
    });
});