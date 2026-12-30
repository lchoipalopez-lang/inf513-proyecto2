import { useCallback, useEffect, useState } from 'react'
import api from '../api'

const EVENTOS = {
    login_exitoso: 'Inicio de sesión',
    login_fallido: 'Intento fallido',
    logout: 'Cierre de sesión',
    acceso_recurso: 'Acceso a recurso',
    acceso_denegado: 'Acceso denegado',
}

export default function Bitacora() {
    const [filas, setFilas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [filtro, setFiltro] = useState({ evento: '', desde: '', hasta: '', q: '' })
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        setError('')
        try {
            const { data } = await api.get('/bitacora', {
                params: {
                    page: pagina,
                    evento: filtro.evento || undefined,
                    desde: filtro.desde || undefined,
                    hasta: filtro.hasta || undefined,
                    q: filtro.q.trim() || undefined,
                },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setError(err.response?.data?.message ?? 'No se pudo cargar la bitácora.')
        } finally {
            setCargando(false)
        }
    }, [pagina, filtro])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    const cambiar = (clave, valor) => {
        setFiltro({ ...filtro, [clave]: valor })
        setPagina(1)
    }

    return (
        <section>
            <h1>Bitácora de accesos</h1>
            <p className="sub">Registro de inicios de sesión, intentos fallidos, direcciones IP y recursos consultados.</p>

            {error && (
                <p className="alerta" role="alert">
                    {error}
                </p>
            )}

            <div className="barra-acciones">
                <select aria-label="Filtrar por evento" value={filtro.evento} onChange={(e) => cambiar('evento', e.target.value)}>
                    <option value="">Todos los eventos</option>
                    {Object.entries(EVENTOS).map(([v, n]) => (
                        <option key={v} value={v}>
                            {n}
                        </option>
                    ))}
                </select>
                <label>
                    Desde <input type="date" value={filtro.desde} onChange={(e) => cambiar('desde', e.target.value)} />
                </label>
                <label>
                    Hasta <input type="date" value={filtro.hasta} onChange={(e) => cambiar('hasta', e.target.value)} />
                </label>
                <input
                    type="search"
                    placeholder="Buscar por usuario, IP o recurso…"
                    value={filtro.q}
                    maxLength={60}
                    aria-label="Buscar en la bitácora"
                    onChange={(e) => cambiar('q', e.target.value)}
                />
            </div>

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha y hora</th>
                            <th>Evento</th>
                            <th>Usuario</th>
                            <th>IP</th>
                            <th>Recurso</th>
                            <th>Código</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando && (
                            <tr>
                                <td colSpan="6">Cargando…</td>
                            </tr>
                        )}
                        {!cargando && filas.length === 0 && (
                            <tr>
                                <td colSpan="6">No hay registros para los filtros seleccionados.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((r) => (
                                <tr key={r.id}>
                                    <td>{r.fecha_hora}</td>
                                    <td>{EVENTOS[r.evento] ?? r.evento}</td>
                                    <td>{r.usuario ?? '—'}</td>
                                    <td>{r.ip}</td>
                                    <td>
                                        {r.metodo} {r.recurso}
                                    </td>
                                    <td>{r.codigo_http}</td>
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>

            <div className="paginacion">
                <button type="button" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
                    ← Anterior
                </button>
                <span>
                    Página {pagina} de {ultima}
                </span>
                <button type="button" disabled={pagina >= ultima} onClick={() => setPagina(pagina + 1)}>
                    Siguiente →
                </button>
            </div>
        </section>
    )
}