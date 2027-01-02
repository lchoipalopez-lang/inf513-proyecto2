import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const errorServidor = (err, defecto) => err.response?.data?.message ?? defecto
const primerosErrores = (errors) => Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]]))

function Aviso({ aviso }) {
    if (!aviso.texto) return null
    return (
        <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
            {aviso.texto}
        </p>
    )
}

/* ============================ ÁREAS ============================ */
function SeccionAreas({ puede }) {
    const [filas, setFilas] = useState([])
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [guardando, setGuardando] = useState(false)

    const cargar = useCallback(() => {
        api
            .get('/areas')
            .then(({ data }) => setFilas(data))
            .catch((err) => setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudieron cargar las áreas.') }))
    }, [])

    useEffect(() => {
        cargar()
    }, [cargar])

    const validar = () => {
        const e = {}
        if (!form.nombre.trim()) e.nombre = 'Ingrese el nombre del área.'
        else if (form.nombre.trim().length < 3) e.nombre = 'El nombre debe tener al menos 3 caracteres.'
        if (form.descripcion.length > 255) e.descripcion = 'La descripción no puede superar los 255 caracteres.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = { nombre: form.nombre.trim(), descripcion: form.descripcion.trim() || null }
        setGuardando(true)
        try {
            if (form.id) await api.put(`/areas/${form.id}`, datos)
            else await api.post('/areas', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Área actualizada correctamente.' : 'Área creada correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            if (err.response?.status === 422 && err.response.data.errors) setErrores(primerosErrores(err.response.data.errors))
            else {
                setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudo guardar el área.') })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (a) => {
        if (!window.confirm(`¿Desea ${a.activo ? 'desactivar' : 'activar'} el área ${a.nombre}?`)) return
        try {
            await api.patch(`/areas/${a.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Área ${a.activo ? 'desactivada' : 'activada'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudo cambiar el estado.') })
        }
    }

    return (
        <section>
            <h2>Áreas clínicas</h2>
            <Aviso aviso={aviso} />

            {puede && (
                <div className="barra-acciones">
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ id: null, nombre: '', descripcion: '' })
                            setErrores({})
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Nueva área
                    </button>
                </div>
            )}

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h3>{form.id ? 'Editar área' : 'Nueva área'}</h3>
                    <label htmlFor="a-nombre">Nombre</label>
                    <input id="a-nombre" value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
                    {errores.nombre && <small className="error">{errores.nombre}</small>}

                    <label htmlFor="a-desc">Descripción (opcional)</label>
                    <input id="a-desc" value={form.descripcion} maxLength={255} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
                    {errores.descripcion && <small className="error">{errores.descripcion}</small>}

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
                            <th>Área</th>
                            <th>Descripción</th>
                            <th>Docentes activos</th>
                            <th>Estado</th>
                            {puede && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {filas.length === 0 && (
                            <tr>
                                <td colSpan={puede ? 5 : 4}>Aún no hay áreas registradas.</td>
                            </tr>
                        )}
                        {filas.map((a) => (
                            <tr key={a.id}>
                                <td>{a.nombre}</td>
                                <td>{a.descripcion ?? '—'}</td>
                                <td>{a.docentes_activos}</td>
                                <td>{a.activo ? 'Activa' : 'Inactiva'}</td>
                                {puede && (
                                    <td className="acciones">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm({ id: a.id, nombre: a.nombre, descripcion: a.descripcion ?? '' })
                                                setErrores({})
                                                setAviso({ tipo: '', texto: '' })
                                            }}
                                        >
                                            Editar
                                        </button>
                                        <button type="button" onClick={() => cambiarEstado(a)}>
                                            {a.activo ? 'Desactivar' : 'Activar'}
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

/* =========================== DOCENTES =========================== */
const DOC_VACIO = {
    id: null, nombres: '', apellidos: '', ci: '', telefono: '', area_id: '',
    email: '', password: '', tiene_cuenta: false,
}

function SeccionDocentes({ puede }) {
    const [filas, setFilas] = useState([])
    const [areas, setAreas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [q, setQ] = useState('')
    const [cargando, setCargando] = useState(true)
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [guardando, setGuardando] = useState(false)

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/docentes', { params: { page: pagina, q: q.trim() || undefined } })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudieron cargar los docentes.') })
        } finally {
            setCargando(false)
        }
    }, [pagina, q])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    useEffect(() => {
        api.get('/areas').then(({ data }) => setAreas(data.filter((a) => a.activo))).catch(() => { })
    }, [])

    const validar = () => {
        const e = {}
        const correo = form.email.trim()
        if (!form.nombres.trim()) e.nombres = 'Ingrese los nombres.'
        if (!form.apellidos.trim()) e.apellidos = 'Ingrese los apellidos.'
        if (!form.ci.trim()) e.ci = 'Ingrese el carnet de identidad.'
        else if (!/^[0-9A-Za-z-]+$/.test(form.ci.trim())) e.ci = 'El carnet solo puede tener letras, números y guiones.'
        if (form.telefono && !/^[0-9+\s-]{6,20}$/.test(form.telefono)) e.telefono = 'Ingrese un teléfono válido (solo números, espacios, + o guiones).'
        if (!form.area_id) e.area_id = 'Seleccione un área.'

        if ((!form.id || form.tiene_cuenta) && !correo) e.email = 'Ingrese el correo electrónico de acceso.'
        else if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) e.email = 'Ingrese un correo electrónico válido.'

        const necesitaClave = !form.id || (!form.tiene_cuenta && correo)
        if (necesitaClave && !form.password) e.password = 'Ingrese una contraseña inicial.'
        else if (form.password && form.password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.'
        else if (form.password && !(/[A-Za-z]/.test(form.password) && /\d/.test(form.password)))
            e.password = 'La contraseña debe incluir letras y números.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = {
            nombres: form.nombres.trim(),
            apellidos: form.apellidos.trim(),
            ci: form.ci.trim(),
            telefono: form.telefono.trim() || null,
            area_id: Number(form.area_id),
            email: form.email.trim() || null,
        }
        if (form.password) datos.password = form.password

        setGuardando(true)
        try {
            if (form.id) await api.put(`/docentes/${form.id}`, datos)
            else await api.post('/docentes', datos)
            setAviso({
                tipo: 'ok',
                texto: form.id ? 'Docente actualizado correctamente.' : 'Docente registrado correctamente. Ya puede ingresar con su correo y contraseña.',
            })
            setForm(null)
            cargar()
        } catch (err) {
            if (err.response?.status === 422 && err.response.data.errors) setErrores(primerosErrores(err.response.data.errors))
            else {
                setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudo guardar el docente.') })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (d) => {
        const aviso = d.activo && d.tiene_cuenta ? ' Ya no podrá ingresar al sistema.' : ''
        if (!window.confirm(`¿Desea ${d.activo ? 'desactivar' : 'activar'} a ${d.nombres} ${d.apellidos}?${aviso}`)) return
        try {
            await api.patch(`/docentes/${d.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Docente ${d.activo ? 'desactivado' : 'activado'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: errorServidor(err, 'No se pudo cambiar el estado.') })
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 7 : 6

    return (
        <section>
            <h2>Docentes</h2>
            <Aviso aviso={aviso} />

            <div className="barra-acciones">
                <input
                    type="search"
                    placeholder="Buscar por nombre o carnet…"
                    value={q}
                    maxLength={60}
                    aria-label="Buscar docentes"
                    onChange={(e) => {
                        setQ(e.target.value)
                        setPagina(1)
                    }}
                />
                {puede && (
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ ...DOC_VACIO })
                            setErrores({})
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Nuevo docente
                    </button>
                )}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h3>{form.id ? 'Editar docente' : 'Nuevo docente'}</h3>

                    <label htmlFor="d-nombres">Nombres</label>
                    <input id="d-nombres" value={form.nombres} maxLength={80} onChange={campo('nombres')} />
                    {errores.nombres && <small className="error">{errores.nombres}</small>}

                    <label htmlFor="d-apellidos">Apellidos</label>
                    <input id="d-apellidos" value={form.apellidos} maxLength={80} onChange={campo('apellidos')} />
                    {errores.apellidos && <small className="error">{errores.apellidos}</small>}

                    <label htmlFor="d-ci">Carnet de identidad</label>
                    <input id="d-ci" value={form.ci} maxLength={20} onChange={campo('ci')} />
                    {errores.ci && <small className="error">{errores.ci}</small>}

                    <label htmlFor="d-tel">Teléfono (opcional)</label>
                    <input id="d-tel" value={form.telefono} maxLength={20} onChange={campo('telefono')} />
                    {errores.telefono && <small className="error">{errores.telefono}</small>}

                    <label htmlFor="d-area">Área</label>
                    <select id="d-area" value={form.area_id} onChange={campo('area_id')}>
                        <option value="">Seleccione…</option>
                        {areas.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.area_id && <small className="error">{errores.area_id}</small>}

                    {form.id && !form.tiene_cuenta && (
                        <p className="sub">
                            Este docente aún no tiene acceso al sistema. Para crearle una cuenta, complete el correo y una contraseña inicial.
                        </p>
                    )}

                    <label htmlFor="d-email">Correo electrónico de acceso{form.id && !form.tiene_cuenta ? ' (opcional)' : ''}</label>
                    <input id="d-email" type="email" value={form.email} maxLength={150} onChange={campo('email')} />
                    {errores.email && <small className="error">{errores.email}</small>}

                    <label htmlFor="d-pass">
                        {form.id && form.tiene_cuenta ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
                    </label>
                    <input id="d-pass" type="password" value={form.password} onChange={campo('password')} autoComplete="new-password" />
                    {errores.password && <small className="error">{errores.password}</small>}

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
                            <th>Docente</th>
                            <th>Carnet</th>
                            <th>Teléfono</th>
                            <th>Área</th>
                            <th>Acceso</th>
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
                                <td colSpan={columnas}>No se encontraron docentes.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((d) => (
                                <tr key={d.id}>
                                    <td>
                                        {d.apellidos}, {d.nombres}
                                    </td>
                                    <td>{d.ci}</td>
                                    <td>{d.telefono ?? '—'}</td>
                                    <td>{d.area}</td>
                                    <td>{d.tiene_cuenta ? d.email : 'Sin cuenta'}</td>
                                    <td>{d.activo ? 'Activo' : 'Inactivo'}</td>
                                    {puede && (
                                        <td className="acciones">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm({
                                                        id: d.id,
                                                        nombres: d.nombres,
                                                        apellidos: d.apellidos,
                                                        ci: d.ci,
                                                        telefono: d.telefono ?? '',
                                                        area_id: String(d.area_id),
                                                        email: d.email ?? '',
                                                        password: '',
                                                        tiene_cuenta: d.tiene_cuenta,
                                                    })
                                                    setErrores({})
                                                    setAviso({ tipo: '', texto: '' })
                                                }}
                                            >
                                                Editar
                                            </button>
                                            <button type="button" onClick={() => cambiarEstado(d)}>
                                                {d.activo ? 'Desactivar' : 'Activar'}
                                            </button>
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

/* ============================ PÁGINA ============================ */
export default function Areas() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('areas.gestionar')

    return (
        <div>
            <h1>Áreas y docentes</h1>
            <SeccionAreas puede={puede} />
            <SeccionDocentes puede={puede} />
        </div>
    )
}