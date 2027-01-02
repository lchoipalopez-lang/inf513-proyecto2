import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import Barras from '../components/Barras'

const formatoDia = (d) => d.slice(8, 10) + '/' + d.slice(5, 7)
const bs = (n) => `Bs ${Number(n).toFixed(2)}`

const ESTADOS_CITA = { programada: 'Programadas', atendida: 'Atendidas', cancelada: 'Canceladas', no_asistio: 'No asistió' }
const TIPOS_PACIENTE = { externo: 'Externos', universitario: 'Universitarios' }

function Metrica({ titulo, valor, alerta }) {
    return (
        <div className={`tarjeta metrica${alerta ? ' metrica-alerta' : ''}`}>
            <span className="sub">{titulo}</span>
            <strong>{valor}</strong>
        </div>
    )
}

export default function Dashboard() {
    const { usuario } = useAuth()
    const [d, setD] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        api
            .get('/dashboard')
            .then(({ data }) => setD(data))
            .catch((err) => setError(err.response?.data?.message ?? 'No se pudieron cargar las estadísticas.'))
    }, [])

    const hay = (clave) => d && d[clave] !== undefined

    return (
        <section>
            <h1>Panel</h1>
            <p>
                Bienvenido(a), <strong>{usuario.nombre}</strong> · Rol: <strong>{usuario.rol}</strong>
            </p>

            {error && (
                <p className="alerta" role="alert">
                    {error}
                </p>
            )}
            {!d && !error && <p className="cargando">Cargando estadísticas…</p>}

            {d && (
                <>
                    {/* ================= NEGOCIO ================= */}
                    <h2>Resumen de la clínica</h2>

                    <div className="metricas">
                        {hay('citas_hoy') && <Metrica titulo="Citas programadas para hoy" valor={d.citas_hoy} />}
                        {hay('citas_proximas') && <Metrica titulo="Citas próximas (programadas)" valor={d.citas_proximas} />}
                        {hay('pacientes_activos') && <Metrica titulo="Pacientes activos" valor={d.pacientes_activos} />}
                        {hay('estudiantes_activos') && <Metrica titulo="Estudiantes activos" valor={d.estudiantes_activos} />}
                        {hay('docentes_activos') && <Metrica titulo="Docentes activos" valor={d.docentes_activos} />}
                        {hay('areas_activas') && <Metrica titulo="Áreas clínicas activas" valor={d.areas_activas} />}
                        {hay('pagos_hoy') && <Metrica titulo="Pagos registrados hoy" valor={bs(d.pagos_hoy)} />}
                        {hay('pagos_mes') && <Metrica titulo="Pagos registrados este mes" valor={bs(d.pagos_mes)} />}
                        {hay('pagos_anulados') && <Metrica titulo="Pagos anulados (total)" valor={d.pagos_anulados} alerta />}
                    </div>

                    <div className="graficos">
                        {hay('citas_por_estado') && (
                            <div className="tarjeta">
                                <h3>Citas por estado</h3>
                                <Barras
                                    vacio="Aún no hay citas registradas."
                                    datos={d.citas_por_estado.map((c) => ({
                                        etiqueta: ESTADOS_CITA[c.estado] ?? c.estado,
                                        valor: Number(c.total),
                                    }))}
                                />
                            </div>
                        )}

                        {hay('citas_por_area') && (
                            <div className="tarjeta">
                                <h3>Citas por área clínica</h3>
                                <Barras
                                    vacio="Aún no hay citas registradas."
                                    datos={d.citas_por_area.map((c) => ({ etiqueta: c.area, valor: Number(c.total) }))}
                                />
                            </div>
                        )}

                        {hay('pacientes_por_tipo') && (
                            <div className="tarjeta">
                                <h3>Pacientes por tipo</h3>
                                <Barras
                                    vacio="Aún no hay pacientes registrados."
                                    datos={d.pacientes_por_tipo.map((p) => ({
                                        etiqueta: TIPOS_PACIENTE[p.tipo] ?? p.tipo,
                                        valor: Number(p.total),
                                    }))}
                                />
                            </div>
                        )}

                        {hay('pagos_por_dia') && (
                            <div className="tarjeta">
                                <h3>Pagos registrados (7 días)</h3>
                                <Barras
                                    color="primario"
                                    formato={bs}
                                    datos={d.pagos_por_dia.map((p) => ({ etiqueta: formatoDia(p.dia), valor: p.total }))}
                                />
                            </div>
                        )}
                    </div>

                    {/* ================= ACCESOS ================= */}
                    <h2 style={{ marginTop: '1.5rem' }}>Accesos al sistema</h2>

                    <div className="metricas">
                        <Metrica titulo="Visitas totales al sitio" valor={d.visitas_totales} />
                        {hay('usuarios_activos') && <Metrica titulo="Usuarios activos" valor={d.usuarios_activos} />}
                        {hay('logins_exitosos_hoy') && <Metrica titulo="Inicios de sesión hoy" valor={d.logins_exitosos_hoy} />}
                        {hay('logins_fallidos_hoy') && <Metrica titulo="Intentos fallidos hoy" valor={d.logins_fallidos_hoy} alerta />}
                        {hay('accesos_denegados') && <Metrica titulo="Accesos denegados (total)" valor={d.accesos_denegados} alerta />}
                    </div>

                    <div className="graficos">
                        <div className="tarjeta">
                            <h3>Páginas más visitadas</h3>
                            <Barras datos={d.paginas_top.map((p) => ({ etiqueta: p.pagina, valor: Number(p.total) }))} />
                        </div>

                        {d.accesos_por_dia && (
                            <>
                                <div className="tarjeta">
                                    <h3>Inicios de sesión (7 días)</h3>
                                    <Barras datos={d.accesos_por_dia.map((x) => ({ etiqueta: formatoDia(x.dia), valor: x.exitosos }))} />
                                </div>
                                <div className="tarjeta">
                                    <h3>Intentos fallidos (7 días)</h3>
                                    <Barras
                                        color="error"
                                        datos={d.accesos_por_dia.map((x) => ({ etiqueta: formatoDia(x.dia), valor: x.fallidos }))}
                                    />
                                </div>
                            </>
                        )}

                        {d.recursos_top && (
                            <div className="tarjeta">
                                <h3>Recursos más accedidos</h3>
                                <Barras
                                    vacio="Aún no hay accesos registrados."
                                    datos={d.recursos_top.map((r) => ({ etiqueta: r.recurso, valor: Number(r.total) }))}
                                />
                            </div>
                        )}

                        {d.usuarios_por_rol && (
                            <div className="tarjeta">
                                <h3>Usuarios por rol</h3>
                                <Barras datos={d.usuarios_por_rol.map((r) => ({ etiqueta: r.rol, valor: Number(r.total) }))} />
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    )
}