import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const ESTADOS = {
    programada: 'Programada',
    atendida: 'Atendida',
    cancelada: 'Cancelada',
    no_asistio: 'No asistió',
}

const VACIO = { id: null, paciente_id: '', horario_id: '', estudiante_id: '', fecha: '', hora: '', motivo: '' }

const hoy = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const diaIso = (fecha) => {
    const n = new Date(`${fecha}T00:00:00`).getDay()
    return n === 0 ? 7 : n
}
const verFecha = (f) => f.split('-').reverse().join('/')

export default function Citas() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('citas.gestionar')
    const esEstudiante = usuario.rol === 'Estudiante'

    const [filas, setFilas] = useState([])
    const [opciones, setOpciones] = useState({ pacientes: [], horarios: [] })
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [filtro, setFiltro] = useState({ fecha: '', estado: '', q: '' })
    const [cargando, setCargando] = useState(true)
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)
    const [buscaPaciente, setBuscaPaciente] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/citas', {
                params: {
                    page: pagina,
                    fecha: filtro.fecha || undefined,
                    estado: filtro.estado || undefined,
                    q: filtro.q.trim() || undefined,
                },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudieron cargar las citas.' })
        } finally {
            setCargando(false)
        }
    }, [pagina, filtro])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    useEffect(() => {
        if (puede) api.get('/citas/opciones').then(({ data }) => setOpciones(data)).catch(() => { })
    }, [puede])

    const horario = useMemo(
        () => (form ? opciones.horarios.find((h) => String(h.id) === String(form.horario_id)) : null),
        [form, opciones.horarios],
    )

    const pacientesVisibles = opciones.pacientes.filter((p) =>
        `${p.nombre} ${p.ci}`.toLowerCase().includes(buscaPaciente.toLowerCase()),
    )

    const validar = () => {
        const e = {}
        if (!form.paciente_id) e.paciente_id = 'Seleccione un paciente.'
        if (!form.horario_id) e.horario_id = 'Seleccione un horario.'
        if (!form.estudiante_id) e.estudiante_id = 'Seleccione un estudiante.'
        if (!form.fecha) e.fecha = 'Ingrese la fecha de la cita.'
        else if (!form.id && form.fecha < hoy()) e.fecha = 'La fecha de la cita no puede ser anterior a hoy.'
        else if (horario && diaIso(form.fecha) !== horario.dia_semana)
            e.fecha = `La fecha no coincide con el día del horario (${horario.dia.toLowerCase()}).`
        if (!form.hora) e.hora = 'Ingrese la hora de la cita.'
        else if (horario && (form.hora < horario.hora_inicio || form.hora >= horario.hora_fin))
            e.hora = `La hora debe estar dentro del horario (de ${horario.hora_inicio} a ${horario.hora_fin}).`
        if (form.motivo.length > 255) e.motivo = 'El motivo no puede superar los 255 caracteres.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = {
            paciente_id: Number(form.paciente_id),
            horario_id: Number(form.horario_id),
            estudiante_id: Number(form.estudiante_id),
            fecha: form.fecha,
            hora: form.hora,
            motivo: form.motivo.trim() || null,
        }

        setGuardando(true)
        try {
            if (form.id) await api.put(`/citas/${form.id}`, datos)
            else await api.post('/citas', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Cita actualizada correctamente.' : 'Cita programada correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo guardar la cita.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (c, estado, texto) => {
        if (!window.confirm(`¿Desea marcar esta cita como "${texto}"?`)) return
        try {
            await api.patch(`/citas/${c.id}/estado`, { estado })
            setAviso({ tipo: 'ok', texto: `Cita marcada como "${texto}".` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cambiar el estado.' })
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 7 : 6

    return (
        <section>
            <h1>{esEstudiante ? 'Mis citas' : 'Citas'}</h1>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <label>
                    Fecha{' '}
                    <input
                        type="date"
                        value={filtro.fecha}
                        onChange={(e) => {
                            setFiltro({ ...filtro, fecha: e.target.value })
                            setPagina(1)
                        }}
                    />
                </label>
                <select
                    aria-label="Filtrar por estado"
                    value={filtro.estado}
                    onChange={(e) => {
                        setFiltro({ ...filtro, estado: e.target.value })
                        setPagina(1)
                    }}
                >
                    <option value="">Todos los estados</option>
                    {Object.entries(ESTADOS).map(([v, n]) => (
                        <option key={v} value={v}>
                            {n}
                        </option>
                    ))}
                </select>
                <input
                    type="search"
                    placeholder="Buscar paciente por nombre o carnet…"
                    value={filtro.q}
                    maxLength={60}
                    aria-label="Buscar citas por paciente"
                    onChange={(e) => {
                        setFiltro({ ...filtro, q: e.target.value })
                        setPagina(1)
                    }}
                />
                {puede && (
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ ...VACIO })
                            setErrores({})
                            setBuscaPaciente('')
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Nueva cita
                    </button>
                )}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>{form.id ? 'Editar cita' : 'Nueva cita'}</h2>

                    <label htmlFor="c-buscar">Paciente</label>
                    <input
                        id="c-buscar"
                        type="search"
                        placeholder="Filtrar por nombre o carnet…"
                        value={buscaPaciente}
                        onChange={(e) => setBuscaPaciente(e.target.value)}
                    />
                    <select aria-label="Paciente" value={form.paciente_id} onChange={campo('paciente_id')}>
                        <option value="">Seleccione…</option>
                        {pacientesVisibles.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.nombre} (CI {p.ci})
                            </option>
                        ))}
                    </select>
                    {errores.paciente_id && <small className="error">{errores.paciente_id}</small>}

                    <label htmlFor="c-horario">Horario</label>
                    <select
                        id="c-horario"
                        value={form.horario_id}
                        onChange={(e) => setForm({ ...form, horario_id: e.target.value, estudiante_id: '' })}
                    >
                        <option value="">Seleccione…</option>
                        {opciones.horarios.map((h) => (
                            <option key={h.id} value={h.id}>
                                {h.etiqueta}
                            </option>
                        ))}
                    </select>
                    {errores.horario_id && <small className="error">{errores.horario_id}</small>}

                    <label htmlFor="c-estudiante">Estudiante</label>
                    <select id="c-estudiante" value={form.estudiante_id} onChange={campo('estudiante_id')} disabled={!horario}>
                        <option value="">{horario ? 'Seleccione…' : 'Primero elija el horario'}</option>
                        {horario?.estudiantes.map((e) => (
                            <option key={e.id} value={e.id}>
                                {e.nombre}
                            </option>
                        ))}
                    </select>
                    {horario && horario.estudiantes.length === 0 && (
                        <small className="error">Este horario aún no tiene estudiantes asignados.</small>
                    )}
                    {errores.estudiante_id && <small className="error">{errores.estudiante_id}</small>}

                    <label htmlFor="c-fecha">Fecha</label>
                    <input id="c-fecha" type="date" min={form.id ? undefined : hoy()} value={form.fecha} onChange={campo('fecha')} />
                    {errores.fecha && <small className="error">{errores.fecha}</small>}

                    <label htmlFor="c-hora">Hora</label>
                    <input id="c-hora" type="time" value={form.hora} onChange={campo('hora')} />
                    {errores.hora && <small className="error">{errores.hora}</small>}

                    <label htmlFor="c-motivo">Motivo (opcional)</label>
                    <input id="c-motivo" value={form.motivo} maxLength={255} onChange={campo('motivo')} />
                    {errores.motivo && <small className="error">{errores.motivo}</small>}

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

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Paciente</th>
                            <th>Área / Docente</th>
                            <th>Estudiante</th>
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
                                <td colSpan={columnas}>No se encontraron citas.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((c) => (
                                <tr key={c.id}>
                                    <td>{verFecha(c.fecha)}</td>
                                    <td>{c.hora}</td>
                                    <td>
                                        {c.paciente}
                                        <br />
                                        <small className="sub">CI {c.paciente_ci}</small>
                                    </td>
                                    <td>
                                        {c.area}
                                        <br />
                                        <small className="sub">{c.docente}</small>
                                    </td>
                                    <td>{c.estudiante}</td>
                                    <td>{ESTADOS[c.estado]}</td>
                                    {puede && (
                                        <td className="acciones">
                                            {c.estado === 'programada' && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setForm({
                                                                id: c.id,
                                                                paciente_id: String(c.paciente_id),
                                                                horario_id: String(c.horario_id),
                                                                estudiante_id: String(c.estudiante_id),
                                                                fecha: c.fecha,
                                                                hora: c.hora,
                                                                motivo: c.motivo ?? '',
                                                            })
                                                            setErrores({})
                                                            setBuscaPaciente('')
                                                            setAviso({ tipo: '', texto: '' })
                                                        }}
                                                    >
                                                        Editar
                                                    </button>
                                                    <button type="button" onClick={() => cambiarEstado(c, 'atendida', 'Atendida')}>
                                                        Atendida
                                                    </button>
                                                    <button type="button" onClick={() => cambiarEstado(c, 'no_asistio', 'No asistió')}>
                                                        No asistió
                                                    </button>
                                                    <button type="button" onClick={() => cambiarEstado(c, 'cancelada', 'Cancelada')}>
                                                        Cancelar
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    )}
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