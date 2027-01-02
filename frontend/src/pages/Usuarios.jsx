import { useCallback, useEffect, useState } from 'react'
import api from '../api'

const VACIO = { id: null, name: '', email: '', rol_id: '', password: '' }
const CON_MODULO_PROPIO = ['Docente', 'Estudiante']

export default function Usuarios() {
    const [filas, setFilas] = useState([])
    const [roles, setRoles] = useState([])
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
            const { data } = await api.get('/usuarios', {
                params: { page: pagina, q: q.trim() || undefined },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cargar la lista de usuarios.' })
        } finally {
            setCargando(false)
        }
    }, [pagina, q])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    useEffect(() => {
        api.get('/roles').then(({ data }) => setRoles(data)).catch(() => { })
    }, [])

    const validar = () => {
        const e = {}
        if (!form.name.trim()) e.name = 'Ingrese el nombre completo.'
        else if (form.name.trim().length < 3) e.name = 'El nombre debe tener al menos 3 caracteres.'
        if (!form.email.trim()) e.email = 'Ingrese el correo electrónico.'
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Ingrese un correo electrónico válido.'
        if (!form.rol_id) e.rol_id = 'Seleccione un rol.'
        if (!form.id && !form.password) e.password = 'Ingrese una contraseña.'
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

        const datos = { name: form.name.trim(), email: form.email.trim(), rol_id: Number(form.rol_id) }
        if (form.password) datos.password = form.password

        setGuardando(true)
        try {
            if (form.id) await api.put(`/usuarios/${form.id}`, datos)
            else await api.post('/usuarios', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Usuario actualizado correctamente.' : 'Usuario creado correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo guardar el usuario.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (u) => {
        const accion = u.activo ? 'desactivar' : 'activar'
        if (!window.confirm(`¿Desea ${accion} a ${u.name}?`)) return
        try {
            await api.patch(`/usuarios/${u.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Usuario ${u.activo ? 'desactivado' : 'activado'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cambiar el estado.' })
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })

    return (
        <section>
            <h1>Usuarios</h1>
            <p className="sub">
                Aquí se crean las cuentas de Administrador, Dirección y Caja. Los docentes y los estudiantes se registran en sus
                propios módulos, junto con su cuenta de acceso.
            </p>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <input
                    type="search"
                    placeholder="Buscar por nombre o correo…"
                    value={q}
                    maxLength={60}
                    onChange={(e) => {
                        setQ(e.target.value)
                        setPagina(1)
                    }}
                    aria-label="Buscar usuarios"
                />
                <button
                    type="button"
                    className="primario"
                    onClick={() => {
                        setForm({ ...VACIO })
                        setErrores({})
                        setAviso({ tipo: '', texto: '' })
                    }}
                >
                    + Nuevo usuario
                </button>
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>{form.id ? 'Editar usuario' : 'Nuevo usuario'}</h2>

                    <label htmlFor="u-name">Nombre completo</label>
                    <input id="u-name" value={form.name} onChange={campo('name')} maxLength={100} />
                    {errores.name && <small className="error">{errores.name}</small>}

                    <label htmlFor="u-email">Correo electrónico</label>
                    <input id="u-email" type="email" value={form.email} onChange={campo('email')} maxLength={150} />
                    {errores.email && <small className="error">{errores.email}</small>}

                    <label htmlFor="u-rol">Rol</label>
                    <select id="u-rol" value={form.rol_id} onChange={campo('rol_id')}>
                        <option value="">Seleccione…</option>
                        {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.rol_id && <small className="error">{errores.rol_id}</small>}

                    <label htmlFor="u-pass">{form.id ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label>
                    <input id="u-pass" type="password" value={form.password} onChange={campo('password')} autoComplete="new-password" />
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
                            <th>Nombre</th>
                            <th>Correo</th>
                            <th>Rol</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando && (
                            <tr>
                                <td colSpan="5">Cargando…</td>
                            </tr>
                        )}
                        {!cargando && filas.length === 0 && (
                            <tr>
                                <td colSpan="5">No se encontraron usuarios.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((u) => (
                                <tr key={u.id}>
                                    <td>{u.name}</td>
                                    <td>{u.email}</td>
                                    <td>{u.rol ?? '—'}</td>
                                    <td>{u.activo ? 'Activo' : 'Inactivo'}</td>
                                    <td className="acciones">
                                        {CON_MODULO_PROPIO.includes(u.rol) ? (
                                            <small className="sub">Se administra en {u.rol === 'Docente' ? 'Áreas y docentes' : 'Estudiantes'}</small>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setForm({ id: u.id, name: u.name, email: u.email, rol_id: String(u.rol_id ?? ''), password: '' })
                                                        setErrores({})
                                                        setAviso({ tipo: '', texto: '' })
                                                    }}
                                                >
                                                    Editar
                                                </button>
                                                <button type="button" onClick={() => cambiarEstado(u)}>
                                                    {u.activo ? 'Desactivar' : 'Activar'}
                                                </button>
                                            </>
                                        )}
                                    </td>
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