import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const DIAS = [
    { v: 1, n: 'Lunes' },
    { v: 2, n: 'Martes' },
    { v: 3, n: 'Miércoles' },
    { v: 4, n: 'Jueves' },
    { v: 5, n: 'Viernes' },
    { v: 6, n: 'Sábado' },
]

const VACIO = { id: null, gestion: '1/2027', area_id: '', docente_id: '', dia_semana: '', hora_inicio: '', hora_fin: '' }
const primerosErrores = (errors) => Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]]))

export default function Horarios() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('horarios.gestionar')

    const [filas, setFilas] = useState([])
    const [opciones, setOpciones] = useState({ areas: [], docentes: [], estudiantes: [] })
    const [filtro, setFiltro] = useState({ gestion: '1/2027', area_id: '', dia_semana: '' })
    const [cargando, setCargando] = useState(true)
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)
    const [asignar, setAsignar] = useState(null)
    const [errAsignar, setErrAsignar] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/horarios', {
                params: {
                    gestion: filtro.gestion.trim() || undefined,
                    area_id: filtro.area_id || undefined,
                    dia_semana: filtro.dia_semana || undefined,
                },
            })
            setFilas(data)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudieron cargar los horarios.' })
        } finally {
            setCargando(false)
        }
    }, [filtro])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    useEffect(() => {
        if (puede) api.get('/horarios/opciones').then(({ data }) => setOpciones(data)).catch(() => { })
    }, [puede])

    const docentesDelArea = useMemo(
        () => (form ? opciones.docentes.filter((d) => String(d.area_id) === String(form.area_id)) : []),
        [form, opciones.docentes],
    )

    const validar = () => {
        const e = {}
        if (!/^[12]\/20\d{2}$/.test(form.gestion.trim())) e.gestion = 'Ingrese la gestión con el formato 1/2027 (período y año).'
        if (!form.area_id) e.area_id = 'Seleccione un área.'
        if (!form.docente_id) e.docente_id = 'Seleccione un docente.'
        if (!form.dia_semana) e.dia_semana = 'Seleccione el día de la semana.'
        if (!form.hora_inicio) e.hora_inicio = 'Ingrese la hora de inicio.'
        if (!form.hora_fin) e.hora_fin = 'Ingrese la hora de fin.'
        else if (form.hora_inicio && form.hora_fin <= form.hora_inicio) e.hora_fin = 'La hora de fin debe ser posterior a la hora de inicio.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = {
            gestion: form.gestion.trim(),
            area_id: Number(form.area_id),
            docente_id: Number(form.docente_id),
            dia_semana: Number(form.dia_semana),
            hora_inicio: form.hora_inicio,
            hora_fin: form.hora_fin,
        }

        setGuardando(true)
        try {
            if (form.id) await api.put(`/horarios/${form.id}`, datos)
            else await api.post('/horarios', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Horario actualizado correctamente.' : 'Horario creado correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) setErrores(primerosErrores(r.data.errors))
            else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo guardar el horario.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (h) => {
        if (!window.confirm(`¿Desea ${h.activo ? 'desactivar' : 'activar'} este horario?`)) return
        try {
            await api.patch(`/horarios/${h.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Horario ${h.activo ? 'desactivado' : 'activado'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cambiar el estado.' })
        }
    }

    const abrirAsignar = (h) => {
        setAsignar({
            id: h.id,
            titulo: `${h.dia} ${h.hora_inicio}–${h.hora_fin} · ${h.area} · ${h.docente}`,
            ids: h.estudiantes.map((e) => e.id),
            texto: '',
        })
        setErrAsignar('')
        setForm(null)
        setAviso({ tipo: '', texto: '' })
    }

    const alternar = (id) =>
        setAsignar((a) => ({ ...a, ids: a.ids.includes(id) ? a.ids.filter((x) => x !== id) : [...a.ids, id] }))

    const guardarAsignacion = async () => {
        setErrAsignar('')
        try {
            await api.put(`/horarios/${asignar.id}/estudiantes`, { estudiante_ids: asignar.ids })
            setAviso({ tipo: 'ok', texto: 'Estudiantes asignados correctamente.' })
            setAsignar(null)
            cargar()
        } catch (err) {
            const errs = err.response?.data?.errors
            setErrAsignar(errs ? Object.values(errs)[0][0] : err.response?.data?.message ?? 'No se pudo guardar la asignación.')
        }
    }

    const estudiantesFiltrados = asignar
        ? opciones.estudiantes.filter((e) => `${e.nombre} ${e.registro}`.toLowerCase().includes(asignar.texto.toLowerCase()))
        : []

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 7 : 6

    return (
        <section>
            <h1>{puede ? 'Horarios' : 'Mis horarios'}</h1>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <label>
                    Gestión{' '}
                    <input
                        value={filtro.gestion}
                        maxLength={10}
                        style={{ width: '6rem' }}
                        onChange={(e) => setFiltro({ ...filtro, gestion: e.target.value })}
                    />
                </label>
                <select
                    aria-label="Filtrar por área"
                    value={filtro.area_id}
                    onChange={(e) => setFiltro({ ...filtro, area_id: e.target.value })}
                >
                    <option value="">Todas las áreas</option>
                    {(puede ? opciones.areas : []).map((a) => (
                        <option key={a.id} value={a.id}>
                            {a.nombre}
                        </option>
                    ))}
                </select>
                <select
                    aria-label="Filtrar por día"
                    value={filtro.dia_semana}
                    onChange={(e) => setFiltro({ ...filtro, dia_semana: e.target.value })}
                >
                    <option value="">Todos los días</option>
                    {DIAS.map((d) => (
                        <option key={d.v} value={d.v}>
                            {d.n}
                        </option>
                    ))}
                </select>
                {puede && (
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ ...VACIO, gestion: filtro.gestion || VACIO.gestion })
                            setErrores({})
                            setAsignar(null)
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Nuevo horario
                    </button>
                )}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>{form.id ? 'Editar horario' : 'Nuevo horario'}</h2>

                    <label htmlFor="h-gestion">Gestión (ej: 1/2027)</label>
                    <input id="h-gestion" value={form.gestion} maxLength={10} onChange={campo('gestion')} />
                    {errores.gestion && <small className="error">{errores.gestion}</small>}

                    <label htmlFor="h-area">Área</label>
                    <select id="h-area" value={form.area_id} onChange={(e) => setForm({ ...form, area_id: e.target.value, docente_id: '' })}>
                        <option value="">Seleccione…</option>
                        {opciones.areas.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.area_id && <small className="error">{errores.area_id}</small>}

                    <label htmlFor="h-docente">Docente</label>
                    <select id="h-docente" value={form.docente_id} onChange={campo('docente_id')} disabled={!form.area_id}>
                        <option value="">{form.area_id ? 'Seleccione…' : 'Primero elija el área'}</option>
                        {docentesDelArea.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.docente_id && <small className="error">{errores.docente_id}</small>}

                    <label htmlFor="h-dia">Día</label>
                    <select id="h-dia" value={form.dia_semana} onChange={campo('dia_semana')}>
                        <option value="">Seleccione…</option>
                        {DIAS.map((d) => (
                            <option key={d.v} value={d.v}>
                                {d.n}
                            </option>
                        ))}
                    </select>
                    {errores.dia_semana && <small className="error">{errores.dia_semana}</small>}

                    <label htmlFor="h-inicio">Hora de inicio</label>
                    <input id="h-inicio" type="time" value={form.hora_inicio} onChange={campo('hora_inicio')} />
                    {errores.hora_inicio && <small className="error">{errores.hora_inicio}</small>}

                    <label htmlFor="h-fin">Hora de fin</label>
                    <input id="h-fin" type="time" value={form.hora_fin} onChange={campo('hora_fin')} />
                    {errores.hora_fin && <small className="error">{errores.hora_fin}</small>}

                    <div className="barra-acciones">
                        <button type="submit" className="primario" disabled={guardando}>
                            {guardando ? 'Guardando…' : 'Guardar'}
                        </button>
                        <button type="button" onClick={() => setForm(null)}>
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {asignar && (
                <div className="tarjeta formulario">
                    <h2>Asignar estudiantes</h2>
                    <p className="sub">{asignar.titulo}</p>

                    <input
                        type="search"
                        placeholder="Buscar estudiante…"
                        aria-label="Buscar estudiante"
                        value={asignar.texto}
                        onChange={(e) => setAsignar({ ...asignar, texto: e.target.value })}
                    />

                    <div className="checks">
                        {estudiantesFiltrados.length === 0 && <p className="sub">No hay estudiantes activos para mostrar.</p>}
                        {estudiantesFiltrados.map((e) => (
                            <label key={e.id}>
                                <input type="checkbox" checked={asignar.ids.includes(e.id)} onChange={() => alternar(e.id)} />
                                {e.nombre} <span className="sub">({e.registro})</span>
                            </label>
                        ))}
                    </div>
                    <p className="sub">Seleccionados: {asignar.ids.length}</p>
                    {errAsignar && <small className="error">{errAsignar}</small>}

                    <div className="barra-acciones">
                        <button type="button" className="primario" onClick={guardarAsignacion}>
                            Guardar asignación
                        </button>
                        <button type="button" onClick={() => setAsignar(null)}>
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Día</th>
                            <th>Horario</th>
                            <th>Área</th>
                            <th>Docente</th>
                            <th>Estudiantes</th>
                            <th>Estado</th>
                            {puede && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {cargando && (
                            <tr>
                                <td colSpan={columnas}>Cargando…</td>
                            </tr>
                        )}
                        {!cargando && filas.length === 0 && (
                            <tr>
                                <td colSpan={columnas}>No hay horarios para los filtros seleccionados.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((h) => (
                                <tr key={h.id}>
                                    <td>{h.dia}</td>
                                    <td>
                                        {h.hora_inicio} – {h.hora_fin}
                                    </td>
                                    <td>{h.area}</td>
                                    <td>{h.docente}</td>
                                    <td>{h.estudiantes.length === 0 ? '—' : h.estudiantes.map((e) => e.nombre).join('; ')}</td>
                                    <td>{h.activo ? 'Activo' : 'Inactivo'}</td>
                                    {puede && (
                                        <td className="acciones">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm({
                                                        id: h.id,
                                                        gestion: h.gestion,
                                                        area_id: String(h.area_id),
                                                        docente_id: String(h.docente_id),
                                                        dia_semana: String(h.dia_semana),
                                                        hora_inicio: h.hora_inicio,
                                                        hora_fin: h.hora_fin,
                                                    })
                                                    setErrores({})
                                                    setAsignar(null)
                                                    setAviso({ tipo: '', texto: '' })
                                                }}
                                            >
                                                Editar
                                            </button>
                                            <button type="button" onClick={() => abrirAsignar(h)}>
                                                Estudiantes
                                            </button>
                                            <button type="button" onClick={() => cambiarEstado(h)}>
                                                {h.activo ? 'Desactivar' : 'Activar'}
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}