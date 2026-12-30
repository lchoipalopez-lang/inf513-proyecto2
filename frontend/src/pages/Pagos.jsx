import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const hoy = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const verFecha = (f) => f.split('-').reverse().join('/')
const bs = (n) => `Bs ${Number(n).toFixed(2)}`
const VACIO = { paciente_id: '', concepto: '', monto: '', factura_numero: '', fecha_pago: hoy() }

export default function Pagos() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('pagos.registrar')

    const [filas, setFilas] = useState([])
    const [total, setTotal] = useState(0)
    const [pacientes, setPacientes] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [filtro, setFiltro] = useState({ desde: '', hasta: '', estado: '', q: '' })
    const [cargando, setCargando] = useState(true)
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)
    const [buscaPaciente, setBuscaPaciente] = useState('')
    const [anular, setAnular] = useState(null)
    const [errAnular, setErrAnular] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/pagos', {
                params: {
                    page: pagina,
                    desde: filtro.desde || undefined,
                    hasta: filtro.hasta || undefined,
                    estado: filtro.estado || undefined,
                    q: filtro.q.trim() || undefined,
                },
            })
            setFilas(data.data)
            setUltima(data.last_page)
            setTotal(data.total_registrado)
        } catch (err) {
            setAviso({ tipo: 'error', texto: err.response?.data?.message ?? 'No se pudieron cargar los pagos.' })
        } finally {
            setCargando(false)
        }
    }, [pagina, filtro])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    useEffect(() => {
        if (puede) api.get('/pagos/opciones').then(({ data }) => setPacientes(data.pacientes)).catch(() => { })
    }, [puede])

    const visibles = pacientes.filter((p) => `${p.nombre} ${p.ci}`.toLowerCase().includes(buscaPaciente.toLowerCase()))
    const cambiar = (clave, valor) => {
        setFiltro({ ...filtro, [clave]: valor })
        setPagina(1)
    }

    const validar = () => {
        const e = {}
        const monto = form.monto.replace(',', '.').trim()
        if (!form.paciente_id) e.paciente_id = 'Seleccione un paciente.'
        if (!form.concepto.trim()) e.concepto = 'Ingrese el concepto del pago.'
        else if (form.concepto.trim().length < 3) e.concepto = 'El concepto debe tener al menos 3 caracteres.'
        if (!monto) e.monto = 'Ingrese el monto pagado.'
        else if (!/^\d{1,5}(\.\d{1,2})?$/.test(monto)) e.monto = 'Ingrese un monto válido, con hasta 2 decimales (ej: 150 o 150.50).'
        else if (Number(monto) <= 0) e.monto = 'El monto debe ser mayor a cero.'
        if (!form.factura_numero.trim()) e.factura_numero = 'Ingrese el número de factura o recibo.'
        else if (!/^[0-9A-Za-z\-/]+$/.test(form.factura_numero.trim()))
            e.factura_numero = 'El número de factura solo puede tener letras, números, guiones y barras.'
        if (!form.fecha_pago) e.fecha_pago = 'Ingrese la fecha del pago.'
        else if (form.fecha_pago > hoy()) e.fecha_pago = 'La fecha del pago no puede ser futura.'
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = {
            paciente_id: Number(form.paciente_id),
            concepto: form.concepto.trim(),
            monto: form.monto.replace(',', '.').trim(),
            factura_numero: form.factura_numero.trim(),
            fecha_pago: form.fecha_pago,
        }

        setGuardando(true)
        try {
            await api.post('/pagos', datos)
            setAviso({ tipo: 'ok', texto: 'Pago registrado correctamente.' })
            setForm(null)
            cargar()
        } catch (err) {
            const r = err.response
            if (r?.status === 422 && r.data.errors) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else {
                setAviso({ tipo: 'error', texto: r?.data?.message ?? 'No se pudo registrar el pago.' })
                setForm(null)
            }
        } finally {
            setGuardando(false)
        }
    }

    const confirmarAnulacion = async () => {
        const motivo = anular.motivo.trim()
        if (!motivo) return setErrAnular('Escriba el motivo de la anulación.')
        if (motivo.length < 5) return setErrAnular('El motivo debe tener al menos 5 caracteres.')

        try {
            await api.patch(`/pagos/${anular.id}/anular`, { motivo })
            setAviso({ tipo: 'ok', texto: 'Pago anulado correctamente.' })
            setAnular(null)
            cargar()
        } catch (err) {
            const errs = err.response?.data?.errors
            setErrAnular(errs ? Object.values(errs)[0][0] : err.response?.data?.message ?? 'No se pudo anular el pago.')
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })
    const columnas = puede ? 8 : 7

    return (
        <section>
            <h1>Pagos en Caja</h1>
            <p className="sub">
                Registro de los pagos realizados en la Caja de la UAGRM. El paciente presenta la factura y aquí se anota su número.
            </p>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="barra-acciones">
                <label>
                    Desde <input type="date" value={filtro.desde} onChange={(e) => cambiar('desde', e.target.value)} />
                </label>
                <label>
                    Hasta <input type="date" value={filtro.hasta} onChange={(e) => cambiar('hasta', e.target.value)} />
                </label>
                <select aria-label="Filtrar por estado" value={filtro.estado} onChange={(e) => cambiar('estado', e.target.value)}>
                    <option value="">Todos los estados</option>
                    <option value="registrado">Registrados</option>
                    <option value="anulado">Anulados</option>
                </select>
                <input
                    type="search"
                    placeholder="Buscar por paciente, carnet o factura…"
                    value={filtro.q}
                    maxLength={60}
                    aria-label="Buscar pagos"
                    onChange={(e) => cambiar('q', e.target.value)}
                />
                {puede && (
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ ...VACIO, fecha_pago: hoy() })
                            setErrores({})
                            setBuscaPaciente('')
                            setAnular(null)
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        + Registrar pago
                    </button>
                )}
            </div>

            <div className="tarjeta metrica" style={{ maxWidth: 320, marginBottom: '1rem' }}>
                <span className="sub">Total registrado (según filtros)</span>
                <strong>{bs(total)}</strong>
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>Registrar pago</h2>

                    <label htmlFor="g-buscar">Paciente</label>
                    <input
                        id="g-buscar"
                        type="search"
                        placeholder="Filtrar por nombre o carnet…"
                        value={buscaPaciente}
                        onChange={(e) => setBuscaPaciente(e.target.value)}
                    />
                    <select aria-label="Paciente" value={form.paciente_id} onChange={campo('paciente_id')}>
                        <option value="">Seleccione…</option>
                        {visibles.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.nombre} (CI {p.ci})
                            </option>
                        ))}
                    </select>
                    {errores.paciente_id && <small className="error">{errores.paciente_id}</small>}

                    <label htmlFor="g-concepto">Concepto</label>
                    <input id="g-concepto" value={form.concepto} maxLength={150} onChange={campo('concepto')} />
                    {errores.concepto && <small className="error">{errores.concepto}</small>}

                    <label htmlFor="g-monto">Monto pagado (Bs)</label>
                    <input id="g-monto" inputMode="decimal" value={form.monto} maxLength={9} onChange={campo('monto')} />
                    {errores.monto && <small className="error">{errores.monto}</small>}

                    <label htmlFor="g-factura">Número de factura o recibo</label>
                    <input id="g-factura" value={form.factura_numero} maxLength={30} onChange={campo('factura_numero')} />
                    {errores.factura_numero && <small className="error">{errores.factura_numero}</small>}

                    <label htmlFor="g-fecha">Fecha del pago</label>
                    <input id="g-fecha" type="date" max={hoy()} value={form.fecha_pago} onChange={campo('fecha_pago')} />
                    {errores.fecha_pago && <small className="error">{errores.fecha_pago}</small>}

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

            {anular && (
                <div className="tarjeta formulario">
                    <h2>Anular pago</h2>
                    <p className="sub">{anular.titulo}</p>
                    <label htmlFor="g-motivo">Motivo de la anulación</label>
                    <input
                        id="g-motivo"
                        value={anular.motivo}
                        maxLength={255}
                        onChange={(e) => setAnular({ ...anular, motivo: e.target.value })}
                    />
                    {errAnular && <small className="error">{errAnular}</small>}
                    <div className="barra-acciones">
                        <button type="button" className="primario" onClick={confirmarAnulacion}>
                            Confirmar anulación
                        </button>
                        <button type="button" onClick={() => setAnular(null)}>
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Paciente</th>
                            <th>Concepto</th>
                            <th>Factura</th>
                            <th>Monto</th>
                            <th>Estado</th>
                            <th>Registró</th>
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
                                <td colSpan={columnas}>No se encontraron pagos.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((p) => (
                                <tr key={p.id}>
                                    <td>{verFecha(p.fecha_pago)}</td>
                                    <td>
                                        {p.paciente}
                                        <br />
                                        <small className="sub">CI {p.paciente_ci}</small>
                                    </td>
                                    <td>{p.concepto}</td>
                                    <td>{p.factura_numero}</td>
                                    <td>{bs(p.monto)}</td>
                                    <td>
                                        {p.estado === 'anulado' ? 'Anulado' : 'Registrado'}
                                        {p.estado === 'anulado' && p.motivo_anulacion && (
                                            <>
                                                <br />
                                                <small className="sub">{p.motivo_anulacion}</small>
                                            </>
                                        )}
                                    </td>
                                    <td>{p.registrado_por ?? '—'}</td>
                                    {puede && (
                                        <td className="acciones">
                                            {p.estado === 'registrado' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAnular({ id: p.id, titulo: `${p.paciente} · factura ${p.factura_numero} · ${bs(p.monto)}`, motivo: '' })
                                                        setErrAnular('')
                                                        setForm(null)
                                                        setAviso({ tipo: '', texto: '' })
                                                    }}
                                                >
                                                    Anular
                                                </button>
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