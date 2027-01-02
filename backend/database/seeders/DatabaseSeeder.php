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

        // ---- Roles (provisionales, según el cuestionario al director)
        $roles = [
            'Administrador' => 'Administra el sistema',
            'Dirección'     => 'Dirección de la carrera: supervisa la clínica y consulta reportes',
            'Docente'       => 'Supervisa la atención de su área y el uso de insumos',
            'Estudiante'    => 'Atiende pacientes bajo supervisión y solicita insumos',
            'Caja'          => 'Registra los pagos realizados en la Caja de la UAGRM',
        ];
        foreach ($roles as $nombre => $descripcion) {
            DB::table('rol')->updateOrInsert(
                ['nombre' => $nombre],
                ['descripcion' => $descripcion, 'activo' => true, 'created_at' => $now, 'updated_at' => $now]
            );
        }

        // ---- Permisos: [nombre, módulo, descripción]
        $permisos = [
            ['dashboard.ver',          'dashboard',    'Ver el panel de estadísticas'],
            ['usuarios.gestionar',     'usuarios',     'Crear, editar y desactivar usuarios'],
            ['areas.ver',              'areas',        'Ver áreas clínicas y docentes'],
            ['areas.gestionar',        'areas',        'Administrar áreas clínicas y docentes'],
            ['estudiantes.ver',        'estudiantes',  'Ver estudiantes'],
            ['estudiantes.gestionar',  'estudiantes',  'Registrar estudiantes y sus cuentas de acceso'],
            ['horarios.ver',           'horarios',     'Ver horarios de atención'],
            ['horarios.gestionar',     'horarios',     'Programar horarios de atención'],
            ['pacientes.ver',          'pacientes',    'Ver pacientes'],
            ['pacientes.gestionar',    'pacientes',    'Registrar y editar pacientes'],
            ['citas.ver',              'citas',        'Ver citas'],
            ['citas.gestionar',        'citas',        'Programar y gestionar citas'],
            ['consultas.ver',          'consultas',    'Ver consultas e historias clínicas'],
            ['consultas.gestionar',    'consultas',    'Registrar consultas y llenar el odontograma'],
            ['tratamientos.ver',       'tratamientos', 'Ver planes de tratamiento y recetas'],
            ['tratamientos.gestionar', 'tratamientos', 'Crear planes de tratamiento y recetas'],
            ['inventario.ver',         'inventario',   'Ver insumos y kardex'],
            ['inventario.gestionar',   'inventario',   'Registrar compras, ajustes y movimientos'],
            ['inventario.solicitar',   'inventario',   'Solicitar insumos'],
            ['inventario.aprobar',     'inventario',   'Aprobar solicitudes de insumos'],
            ['pagos.ver',              'pagos',        'Ver pagos'],
            ['pagos.registrar',        'pagos',        'Registrar pagos'],
            ['reportes.ver',           'reportes',     'Ver reportes'],
            ['bitacora.ver',           'bitacora',     'Ver la bitácora de accesos'],
            ['auditoria.ver',          'auditoria',    'Ver la auditoría de acciones'],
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
            'Dirección' => [
                'dashboard.ver', 'areas.ver', 'areas.gestionar', 'estudiantes.ver', 'estudiantes.gestionar',
                'horarios.ver', 'horarios.gestionar', 'pacientes.ver', 'citas.ver', 'consultas.ver',
                'tratamientos.ver', 'inventario.ver', 'pagos.ver', 'reportes.ver', 'bitacora.ver',
                'auditoria.ver',
            ],
            'Docente' => [
                'dashboard.ver', 'areas.ver', 'estudiantes.ver', 'horarios.ver',
                'pacientes.ver', 'pacientes.gestionar', 'citas.ver', 'citas.gestionar',
                'consultas.ver', 'consultas.gestionar', 'tratamientos.ver', 'tratamientos.gestionar',
                'inventario.ver', 'inventario.aprobar', 'reportes.ver',
            ],
            'Estudiante' => [
                'dashboard.ver', 'horarios.ver', 'pacientes.ver', 'citas.ver', 'consultas.ver',
                'consultas.gestionar', 'tratamientos.ver', 'inventario.ver', 'inventario.solicitar',
            ],
            'Caja' => [
                'dashboard.ver', 'pacientes.ver', 'pagos.ver', 'pagos.registrar',
            ],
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
            ['Panel',            '/dashboard',    'home',        1,  'dashboard.ver'],
            ['Usuarios',         '/usuarios',     'users',       2,  'usuarios.gestionar'],
            ['Áreas y docentes', '/areas',        'building',    3,  'areas.ver'],
            ['Estudiantes',      '/estudiantes',  'graduation',  4,  'estudiantes.ver'],
            ['Horarios',         '/horarios',     'calendar',    5,  'horarios.ver'],
            ['Pacientes',        '/pacientes',    'user',        6,  'pacientes.ver'],
            ['Citas',            '/citas',        'appointment', 7,  'citas.ver'],
            ['Consultas',        '/consultas',    'stethoscope', 8,  'consultas.ver'],
            ['Tratamientos',     '/tratamientos', 'clipboard',   9,  'tratamientos.ver'],
            ['Inventario',       '/inventario',   'package',     10, 'inventario.ver'],
            ['Pagos',            '/pagos',        'credit-card', 11, 'pagos.ver'],
            ['Reportes',         '/reportes',     'bar-chart',   12, 'reportes.ver'],
            ['Bitácora',         '/bitacora',     'shield',      13, 'bitacora.ver'],
            ['Auditoría',        '/auditoria',    'history',     14, 'auditoria.ver'],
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
            ['Administrador de Prueba', 'admin@clinica.test',      'Administrador'],
            ['Dirección de Prueba',     'direccion@clinica.test',  'Dirección'],
            ['Docente de Prueba',       'docente@clinica.test',    'Docente'],
            ['Estudiante de Prueba',    'estudiante@clinica.test', 'Estudiante'],
            ['Caja de Prueba',          'caja@clinica.test',       'Caja'],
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