import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const VACIO = {
    id: null, registro: '', nombres: '', apellidos: '', ci: '',
    telefono: '', condicion: 'regular', email: '', password: '',
}

export default function Estudiantes() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('estudiantes.gestionar')

    const [filas, setFilas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [q, setQ] = useState('')
    const [cargando, setCargando] = useState(true)
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/estudiantes', { params: { page: pagina, q: q.trim() || undefined } })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cargar la lista de estudiantes.' })
        } finally {
            setCargando(false)
        }
    }, [pagina, q])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    const validar = () => {
        const e = {}
        if (!form.registro.trim()) e.registro = 'Ingrese el registro universitario.'
        else if (!/^[0-9A-Za-z-]+$/.test(form.registro.trim())) e.registro = 'El registro solo puede tener letras, números y guiones.'
        if (!form.nombres.trim()) e.nombres = 'Ingrese los nombres.'
        if (!form.apellidos.trim()) e.apellidos = 'Ingrese los apellidos.'
        if (!form.ci.trim()) e.ci = 'Ingrese el carnet de identidad.'
        else if (!/^[0-9A-Za-z-]+$/.test(form.ci.trim())) e.ci = 'El carnet solo puede tener letras, números y guiones.'
        if (form.telefono && !/^[0-9+\s-]{6,20}$/.test(form.telefono)) e.telefono = 'Ingrese un teléfono válido (solo números, espacios, + o guiones).'
        if (!form.email.trim()) e.email = 'Ingrese el correo electrónico de acceso.'
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Ingrese un correo electrónico válido.'
        if (!form.id && !form.password) e.password = 'Ingrese una contraseña inicial.'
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
            registro: form.registro.trim(),
            nombres: form.nombres.trim(),
            apellidos: form.apellidos.trim(),
            ci: form.ci.trim(),
            telefono: form.telefono.trim() || null,
            condicion: form.condicion,
            email: form.email.trim(),
        }
        if (form.password) datos.password = form.password

        setGuardando(true)
        try {
            if (form.id) await api.put(`/estudiantes/${form.id}`, datos)
            else await api.post('/estudiantes', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Estudiante actualizado correctamente.' : 'Estudiante registrado correctamente. Ya puede ingresar con su correo y contraseña.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo guardar el estudiante.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (s) => {
        if (!window.confirm(`¿Desea ${s.activo ? 'desactivar' : 'activar'} a ${s.nombres} ${s.apellidos}? ${s.activo ? 'Ya no podrá ingresar al sistema.' : ''}`)) return
        try {
            await api.patch(`/estudiantes/${s.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Estudiante ${s.activo ? 'desactivado' : 'activado'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cambiar el estado.' })
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 6 : 5

    return (
        <section>
            <h1>Estudiantes</h1>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <input
                    type="search"
                    placeholder="Buscar por nombre, registro o carnet…"
                    value={q}
                    maxLength={60}
                    aria-label="Buscar estudiantes"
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
                            setForm({ ...VACIO })
                            setErrores({})
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Nuevo estudiante
                    </button>
                )}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>{form.id ? 'Editar estudiante' : 'Nuevo estudiante'}</h2>

                    <label htmlFor="e-registro">Registro universitario</label>
                    <input id="e-registro" value={form.registro} maxLength={20} onChange={campo('registro')} />
                    {errores.registro && <small className="error">{errores.registro}</small>}

                    <label htmlFor="e-nombres">Nombres</label>
                    <input id="e-nombres" value={form.nombres} maxLength={80} onChange={campo('nombres')} />
                    {errores.nombres && <small className="error">{errores.nombres}</small>}

                    <label htmlFor="e-apellidos">Apellidos</label>
                    <input id="e-apellidos" value={form.apellidos} maxLength={80} onChange={campo('apellidos')} />
                    {errores.apellidos && <small className="error">{errores.apellidos}</small>}

                    <label htmlFor="e-ci">Carnet de identidad</label>
                    <input id="e-ci" value={form.ci} maxLength={20} onChange={campo('ci')} />
                    {errores.ci && <small className="error">{errores.ci}</small>}

                    <label htmlFor="e-tel">Teléfono (opcional)</label>
                    <input id="e-tel" value={form.telefono} maxLength={20} onChange={campo('telefono')} />
                    {errores.telefono && <small className="error">{errores.telefono}</small>}

                    <label htmlFor="e-condicion">Condición</label>
                    <select id="e-condicion" value={form.condicion} onChange={campo('condicion')}>
                        <option value="regular">Regular</option>
                        <option value="interno">Interno (egreso)</option>
                    </select>
                    {errores.condicion && <small className="error">{errores.condicion}</small>}

                    <label htmlFor="e-email">Correo electrónico de acceso</label>
                    <input id="e-email" type="email" value={form.email} maxLength={150} onChange={campo('email')} />
                    {errores.email && <small className="error">{errores.email}</small>}

                    <label htmlFor="e-pass">{form.id ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}</label>
                    <input id="e-pass" type="password" value={form.password} onChange={campo('password')} autoComplete="new-password" />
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
                            <th>Estudiante</th>
                            <th>Registro</th>
                            <th>Condición</th>
                            <th>Correo</th>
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
                                <td colSpan={columnas}>No se encontraron estudiantes.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((s) => (
                                <tr key={s.id}>
                                    <td>
                                        {s.apellidos}, {s.nombres}
                                    </td>
                                    <td>{s.registro}</td>
                                    <td>{s.condicion === 'interno' ? 'Interno' : 'Regular'}</td>
                                    <td>{s.email}</td>
                                    <td>{s.activo ? 'Activo' : 'Inactivo'}</td>
                                    {puede && (
                                        <td className="acciones">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm({
                                                        id: s.id,
                                                        registro: s.registro,
                                                        nombres: s.nombres,
                                                        apellidos: s.apellidos,
                                                        ci: s.ci,
                                                        telefono: s.telefono ?? '',
                                                        condicion: s.condicion,
                                                        email: s.email ?? '',
                                                        password: '',
                                                    })
                                                    setErrores({})
                                                    setAviso({ tipo: '', texto: '' })
                                                }}
                                            >
                                                Editar
                                            </button>
                                            <button type="button" onClick={() => cambiarEstado(s)}>
                                                {s.activo ? 'Desactivar' : 'Activar'}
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