import { useCallback, useEffect, useState } from 'react'
import api from '../api'

const ACCIONES = {
    crear: 'Crear',
    editar: 'Editar',
    activar: 'Activar',
    desactivar: 'Desactivar',
    cambiar_estado: 'Cambio de estado',
    cambiar_clave: 'Cambio de contraseña',
    eliminar: 'Eliminar',
    asignar_estudiantes: 'Asignar estudiantes',
}

const ENTIDADES = {
    users: 'Usuario',
    area: 'Área',
    docente: 'Docente',
    estudiante: 'Estudiante',
    horario: 'Horario',
    paciente: 'Paciente',
    cita: 'Cita',
    pago: 'Pago en caja',
    metodo_pago: 'Método de pago',
    plan_pago: 'Plan de pago',
    cuota: 'Cuota',
    transaccion: 'Transacción',
}

const valor = (v) => {
    if (v === null || v === undefined || v === '') return '—'
    if (typeof v === 'boolean') return v ? 'Sí' : 'No'
    if (Array.isArray(v)) return v.length ? v.join(', ') : '(ninguno)'
    const texto = String(v)
    return texto.length > 80 ? texto.slice(0, 80) + '…' : texto
}

function Cambios({ antes, despues }) {
    const campos = Array.from(new Set([...Object.keys(antes ?? {}), ...Object.keys(despues ?? {})]))
    if (campos.length === 0) return null

    return (
        <details>
            <summary>Ver cambios ({campos.length})</summary>
            <ul className="cambios">
                {campos.map((c) => (
                    <li key={c}>
                        <strong>{c}</strong>:{' '}
                        {antes && <span className="sub">{valor(antes[c])}</span>}
                        {antes && despues && ' → '}
                        {despues && <span>{valor(despues[c])}</span>}
                    </li>
                ))}
            </ul>
        </details>
    )
}

export default function Auditoria() {
    const [filas, setFilas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [filtro, setFiltro] = useState({ accion: '', entidad: '', desde: '', hasta: '', q: '' })
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        setError('')
        try {
            const { data } = await api.get('/auditoria', {
                params: {
                    page: pagina,
                    accion: filtro.accion || undefined,
                    entidad: filtro.entidad || undefined,
                    desde: filtro.desde || undefined,
                    hasta: filtro.hasta || undefined,
                    q: filtro.q.trim() || undefined,
                },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setError(err.response?.data?.message ?? 'No se pudo cargar la auditoría.')
        } finally {
            setCargando(false)
        }
    }, [pagina, filtro])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    const cambiar = (clave, valorNuevo) => {
        setFiltro({ ...filtro, [clave]: valorNuevo })
        setPagina(1)
    }

    return (
        <section>
            <h1>Auditoría de acciones</h1>
            <p className="sub">
                Registro de quién creó, modificó, desactivó o anuló cada dato, con el valor anterior y el nuevo. Las contraseñas nunca se guardan.
            </p>

            {error && (
                <p className="alerta" role="alert">
                    {error}
                </p>
            )}

            <div className="barra-acciones">
                <select aria-label="Filtrar por acción" value={filtro.accion} onChange={(e) => cambiar('accion', e.target.value)}>
                    <option value="">Todas las acciones</option>
                    {Object.entries(ACCIONES).map(([v, n]) => (
                        <option key={v} value={v}>
                            {n}
                        </option>
                    ))}
                </select>
                <select aria-label="Filtrar por módulo" value={filtro.entidad} onChange={(e) => cambiar('entidad', e.target.value)}>
                    <option value="">Todos los módulos</option>
                    {Object.entries(ENTIDADES).map(([v, n]) => (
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
                    placeholder="Buscar por usuario o registro…"
                    value={filtro.q}
                    maxLength={60}
                    aria-label="Buscar en la auditoría"
                    onChange={(e) => cambiar('q', e.target.value)}
                />
            </div>

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha y hora</th>
                            <th>Usuario</th>
                            <th>Acción</th>
                            <th>Módulo</th>
                            <th>Registro</th>
                            <th>IP</th>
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
                                    <td>{r.usuario}</td>
                                    <td>{ACCIONES[r.accion] ?? r.accion}</td>
                                    <td>{ENTIDADES[r.entidad] ?? r.entidad}</td>
                                    <td>
                                        {r.descripcion ?? `#${r.entidad_id}`}
                                        <Cambios antes={r.antes} despues={r.despues} />
                                    </td>
                                    <td>{r.ip ?? '—'}</td>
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