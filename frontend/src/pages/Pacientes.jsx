import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const VACIO = {
    id: null, tipo: '', nombres: '', apellidos: '', ci: '',
    fecha_nacimiento: '', sexo: '', telefono: '', direccion: '', email: '',
}

const hoy = () => new Date().toISOString().slice(0, 10)

export default function Pacientes() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('pacientes.gestionar')

    const [filas, setFilas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [q, setQ] = useState('')
    const [tipo, setTipo] = useState('')
    const [cargando, setCargando] = useState(true)
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/pacientes', {
                params: { page: pagina, q: q.trim() || undefined, tipo: tipo || undefined },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cargar la lista de pacientes.' })
        } finally {
            setCargando(false)
        }
    }, [pagina, q, tipo])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    const validar = () => {
        const e = {}
        if (!form.tipo) e.tipo = 'Seleccione el tipo de paciente.'
        if (!form.nombres.trim()) e.nombres = 'Ingrese los nombres.'
        if (!form.apellidos.trim()) e.apellidos = 'Ingrese los apellidos.'
        if (!form.ci.trim()) e.ci = 'Ingrese el carnet de identidad.'
        else if (!/^[0-9A-Za-z-]+$/.test(form.ci.trim())) e.ci = 'El carnet solo puede tener letras, números y guiones.'
        if (form.fecha_nacimiento && form.fecha_nacimiento > hoy()) e.fecha_nacimiento = 'La fecha de nacimiento no puede ser futura.'
        if (form.telefono && !/^[0-9+\s-]{6,20}$/.test(form.telefono)) e.telefono = 'Ingrese un teléfono válido (solo números, espacios, + o guiones).'
        if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Ingrese un correo electrónico válido.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = {
            tipo: form.tipo,
            nombres: form.nombres.trim(),
            apellidos: form.apellidos.trim(),
            ci: form.ci.trim(),
            fecha_nacimiento: form.fecha_nacimiento || null,
            sexo: form.sexo || null,
            telefono: form.telefono.trim() || null,
            direccion: form.direccion.trim() || null,
            email: form.email.trim() || null,
        }

        setGuardando(true)
        try {
            if (form.id) await api.put(`/pacientes/${form.id}`, datos)
            else await api.post('/pacientes', datos)
            setAviso({ tipo: 'ok', texto: form.id ? 'Paciente actualizado correctamente.' : 'Paciente registrado correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo guardar el paciente.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (p) => {
        if (!window.confirm(`¿Desea ${p.activo ? 'desactivar' : 'activar'} a ${p.nombres} ${p.apellidos}?`)) return
        try {
            await api.patch(`/pacientes/${p.id}/estado`)
            setAviso({ tipo: 'ok', texto: `Paciente ${p.activo ? 'desactivado' : 'activado'} correctamente.` })
            cargar()
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudo cambiar el estado.' })
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 7 : 6

    return (
        <section>
            <h1>Pacientes</h1>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <input
                    type="search"
                    placeholder="Buscar por nombre o carnet…"
                    value={q}
                    maxLength={60}
                    aria-label="Buscar pacientes"
                    onChange={(e) => {
                        setQ(e.target.value)
                        setPagina(1)
                    }}
                />
                <select
                    value={tipo}
                    aria-label="Filtrar por tipo de paciente"
                    onChange={(e) => {
                        setTipo(e.target.value)
                        setPagina(1)
                    }}
                >
                    <option value="">Todos los tipos</option>
                    <option value="externo">Externos</option>
                    <option value="universitario">Universitarios</option>
                </select>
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
                        + Nuevo paciente
                    </button>
                )}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>{form.id ? 'Editar paciente' : 'Nuevo paciente'}</h2>

                    <label htmlFor="p-tipo">Tipo de paciente</label>
                    <select id="p-tipo" value={form.tipo} onChange={campo('tipo')}>
                        <option value="">Seleccione…</option>
                        <option value="externo">Externo</option>
                        <option value="universitario">Comunidad universitaria</option>
                    </select>
                    {errores.tipo && <small className="error">{errores.tipo}</small>}

                    <label htmlFor="p-nombres">Nombres</label>
                    <input id="p-nombres" value={form.nombres} maxLength={80} onChange={campo('nombres')} />
                    {errores.nombres && <small className="error">{errores.nombres}</small>}

                    <label htmlFor="p-apellidos">Apellidos</label>
                    <input id="p-apellidos" value={form.apellidos} maxLength={80} onChange={campo('apellidos')} />
                    {errores.apellidos && <small className="error">{errores.apellidos}</small>}

                    <label htmlFor="p-ci">Carnet de identidad</label>
                    <input id="p-ci" value={form.ci} maxLength={20} onChange={campo('ci')} />
                    {errores.ci && <small className="error">{errores.ci}</small>}

                    <label htmlFor="p-fecha">Fecha de nacimiento (opcional)</label>
                    <input id="p-fecha" type="date" max={hoy()} value={form.fecha_nacimiento} onChange={campo('fecha_nacimiento')} />
                    {errores.fecha_nacimiento && <small className="error">{errores.fecha_nacimiento}</small>}

                    <label htmlFor="p-sexo">Sexo (opcional)</label>
                    <select id="p-sexo" value={form.sexo} onChange={campo('sexo')}>
                        <option value="">Sin especificar</option>
                        <option value="F">Femenino</option>
                        <option value="M">Masculino</option>
                    </select>
                    {errores.sexo && <small className="error">{errores.sexo}</small>}

                    <label htmlFor="p-tel">Teléfono (opcional)</label>
                    <input id="p-tel" value={form.telefono} maxLength={20} onChange={campo('telefono')} />
                    {errores.telefono && <small className="error">{errores.telefono}</small>}

                    <label htmlFor="p-dir">Dirección (opcional)</label>
                    <input id="p-dir" value={form.direccion} maxLength={255} onChange={campo('direccion')} />
                    {errores.direccion && <small className="error">{errores.direccion}</small>}

                    <label htmlFor="p-email">Correo electrónico (opcional)</label>
                    <input id="p-email" type="email" value={form.email} maxLength={150} onChange={campo('email')} />
                    {errores.email && <small className="error">{errores.email}</small>}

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
                            <th>Paciente</th>
                            <th>Carnet</th>
                            <th>Tipo</th>
                            <th>Edad</th>
                            <th>Teléfono</th>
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
                                <td colSpan={columnas}>No se encontraron pacientes.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        {p.apellidos}, {p.nombres}
                                    </td>
                                    <td>{p.ci}</td>
                                    <td>{p.tipo === 'universitario' ? 'Universitario' : 'Externo'}</td>
                                    <td>{p.edad ?? '—'}</td>
                                    <td>{p.telefono ?? '—'}</td>
                                    <td>{p.activo ? 'Activo' : 'Inactivo'}</td>
                                    {puede && (
                                        <td className="acciones">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setForm({
                                                        id: p.id,
                                                        tipo: p.tipo,
                                                        nombres: p.nombres,
                                                        apellidos: p.apellidos,
                                                        ci: p.ci,
                                                        fecha_nacimiento: p.fecha_nacimiento ?? '',
                                                        sexo: p.sexo ?? '',
                                                        telefono: p.telefono ?? '',
                                                        direccion: p.direccion ?? '',
                                                        email: p.email ?? '',
                                                    })
                                                    setErrores({})
                                                    setAviso({ tipo: '', texto: '' })
                                                }}
                                            >
                                                Editar
                                            </button>
                                            <button type="button" onClick={() => cambiarEstado(p)}>
                                                {p.activo ? 'Desactivar' : 'Activar'}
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