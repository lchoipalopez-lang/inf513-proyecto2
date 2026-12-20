import { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import Barras from '../components/Barras'

const formatoDia = (d) => d.slice(8, 10) + '/' + d.slice(5, 7)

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
                    <div className="metricas">
                        <Metrica titulo="Visitas totales al sitio" valor={d.visitas_totales} />
                        {d.usuarios_activos !== undefined && <Metrica titulo="Usuarios activos" valor={d.usuarios_activos} />}
                        {d.logins_exitosos_hoy !== undefined && (
                            <Metrica titulo="Inicios de sesión hoy" valor={d.logins_exitosos_hoy} />
                        )}
                        {d.logins_fallidos_hoy !== undefined && (
                            <Metrica titulo="Intentos fallidos hoy" valor={d.logins_fallidos_hoy} alerta />
                        )}
                        {d.accesos_denegados !== undefined && (
                            <Metrica titulo="Accesos denegados (total)" valor={d.accesos_denegados} alerta />
                        )}
                    </div>

                    <div className="graficos">
                        <div className="tarjeta">
                            <h2>Páginas más visitadas</h2>
                            <Barras datos={d.paginas_top.map((p) => ({ etiqueta: p.pagina, valor: Number(p.total) }))} />
                        </div>

                        {d.accesos_por_dia && (
                            <>
                                <div className="tarjeta">
                                    <h2>Inicios de sesión (7 días)</h2>
                                    <Barras
                                        datos={d.accesos_por_dia.map((x) => ({ etiqueta: formatoDia(x.dia), valor: x.exitosos }))}
                                    />
                                </div>
                                <div className="tarjeta">
                                    <h2>Intentos fallidos (7 días)</h2>
                                    <Barras
                                        color="error"
                                        datos={d.accesos_por_dia.map((x) => ({ etiqueta: formatoDia(x.dia), valor: x.fallidos }))}
                                    />
                                </div>
                            </>
                        )}

                        {d.recursos_top && (
                            <div className="tarjeta">
                                <h2>Recursos más accedidos</h2>
                                <Barras
                                    datos={d.recursos_top.map((r) => ({ etiqueta: r.recurso, valor: Number(r.total) }))}
                                    vacio="Aún no hay accesos registrados."
                                />
                            </div>
                        )}

                        {d.usuarios_por_rol && (
                            <div className="tarjeta">
                                <h2>Usuarios por rol</h2>
                                <Barras datos={d.usuarios_por_rol.map((r) => ({ etiqueta: r.rol, valor: Number(r.total) }))} />
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    )
}