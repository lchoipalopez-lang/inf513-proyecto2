<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // ---- Roles (provisionales, se ajustan con lo que responda el director)
        $roles = [
            'Administrador' => 'Administra el sistema',
            'Docente'       => 'Supervisa la atención y el consumo de insumos de su área',
            'Interno'       => 'Aplica tratamientos y despacha insumos',
            'Becario'       => 'Controla la admisión de pacientes y distribuye insumos',
            'Paciente'      => 'Consulta su información y sus pagos',
        ];
        foreach ($roles as $nombre => $descripcion) {
            DB::table('rol')->updateOrInsert(
                ['nombre' => $nombre],
                ['descripcion' => $descripcion, 'activo' => true, 'created_at' => $now, 'updated_at' => $now]
            );
        }

        // ---- Permisos: [nombre, módulo, descripción]
        $permisos = [
            ['dashboard.ver',        'dashboard',    'Ver el panel de estadísticas'],
            ['usuarios.gestionar',   'usuarios',     'Crear, editar y desactivar usuarios'],
            ['pacientes.ver',        'pacientes',    'Ver pacientes'],
            ['pacientes.gestionar',  'pacientes',    'Registrar y editar pacientes'],
            ['consultas.ver',        'consultas',    'Ver consultas y odontogramas'],
            ['consultas.gestionar',  'consultas',    'Registrar consultas y llenar el odontograma'],
            ['tratamientos.ver',     'tratamientos', 'Ver planes de tratamiento y recetas'],
            ['tratamientos.gestionar','tratamientos','Crear planes de tratamiento y recetas'],
            ['inventario.ver',       'inventario',   'Ver insumos y kardex'],
            ['inventario.gestionar', 'inventario',   'Registrar movimientos de inventario'],
            ['pagos.ver',            'pagos',        'Ver pagos'],
            ['pagos.registrar',      'pagos',        'Registrar pagos'],
            ['reportes.ver',         'reportes',     'Ver reportes'],
            ['bitacora.ver',         'bitacora',     'Ver la bitácora de accesos'],
        ];
        foreach ($permisos as [$nombre, $modulo, $descripcion]) {
            DB::table('permiso')->updateOrInsert(
                ['nombre' => $nombre],
                ['modulo' => $modulo, 'descripcion' => $descripcion, 'created_at' => $now, 'updated_at' => $now]
            );
        }

        $rolId     = DB::table('rol')->pluck('id', 'nombre');
        $permisoId = DB::table('permiso')->pluck('id', 'nombre');

        // ---- Permisos por rol (provisional)
        $matriz = [
            'Administrador' => array_keys($permisoId->toArray()),
            'Docente'  => ['dashboard.ver', 'pacientes.ver', 'pacientes.gestionar', 'consultas.ver',
                           'consultas.gestionar', 'tratamientos.ver', 'tratamientos.gestionar',
                           'inventario.ver', 'reportes.ver'],
            'Interno'  => ['dashboard.ver', 'pacientes.ver', 'consultas.ver', 'consultas.gestionar',
                           'tratamientos.ver', 'inventario.ver', 'inventario.gestionar'],
            'Becario'  => ['dashboard.ver', 'pacientes.ver', 'pacientes.gestionar',
                           'inventario.ver', 'inventario.gestionar'],
            'Paciente' => ['tratamientos.ver', 'pagos.ver'],
        ];
        DB::table('rol_permiso')->delete();
        foreach ($matriz as $rol => $lista) {
            foreach ($lista as $permiso) {
                DB::table('rol_permiso')->insert([
                    'rol_id'     => $rolId[$rol],
                    'permiso_id' => $permisoId[$permiso],
                ]);
            }
        }

        // ---- Menú: [nombre, ruta, icono, orden, permiso]
        $menus = [
            ['Panel',         '/dashboard',    'home',      1, 'dashboard.ver'],
            ['Usuarios',      '/usuarios',     'users',     2, 'usuarios.gestionar'],
            ['Pacientes',     '/pacientes',    'user',      3, 'pacientes.ver'],
            ['Consultas',     '/consultas',    'stethoscope', 4, 'consultas.ver'],
            ['Tratamientos',  '/tratamientos', 'clipboard', 5, 'tratamientos.ver'],
            ['Inventario',    '/inventario',   'package',   6, 'inventario.ver'],
            ['Pagos',         '/pagos',        'credit-card', 7, 'pagos.ver'],
            ['Reportes',      '/reportes',     'bar-chart', 8, 'reportes.ver'],
            ['Bitácora',      '/bitacora',     'shield',    9, 'bitacora.ver'],
        ];
        foreach ($menus as [$nombre, $ruta, $icono, $orden, $permiso]) {
            DB::table('menu')->updateOrInsert(
                ['nombre' => $nombre],
                ['ruta' => $ruta, 'icono' => $icono, 'orden' => $orden,
                 'permiso_id' => $permisoId[$permiso], 'activo' => true,
                 'created_at' => $now, 'updated_at' => $now]
            );
        }

        // ---- Usuarios de prueba (datos ficticios)
        $usuarios = [
            ['Administrador de Prueba', 'admin@clinica.test',    'Administrador'],
            ['Docente de Prueba',       'docente@clinica.test',  'Docente'],
            ['Interno de Prueba',       'interno@clinica.test',  'Interno'],
            ['Becario de Prueba',       'becario@clinica.test',  'Becario'],
            ['Paciente de Prueba',      'paciente@clinica.test', 'Paciente'],
        ];
        foreach ($usuarios as [$name, $email, $rol]) {
            DB::table('users')->updateOrInsert(
                ['email' => $email],
                ['name' => $name, 'password' => Hash::make('Clinica2026*'),
                 'rol_id' => $rolId[$rol], 'activo' => true,
                 'email_verified_at' => $now, 'created_at' => $now, 'updated_at' => $now]
            );
        }
    }
}