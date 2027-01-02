import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'

const hoy = () => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const verFecha = (f) => f.split('-').reverse().join('/')
const bs = (n) => `Bs ${Number(n).toFixed(2)}`
const mensajeError = (err, defecto) => err.response?.data?.message ?? defecto
const erroresDe = (err) =>
    err.response?.status === 422 && err.response.data.errors
        ? Object.fromEntries(Object.entries(err.response.data.errors).map(([k, v]) => [k, v[0]]))
        : null

const luhn = (n) => {
    let suma = 0
    let alterna = false
    for (let i = n.length - 1; i >= 0; i--) {
        let d = Number(n[i])
        if (alterna) {
            d *= 2
            if (d > 9) d -= 9
        }
        suma += d
        alterna = !alterna
    }
    return suma % 10 === 0
}

const ESTADO_TX = { aprobada: 'Aprobada', rechazada: 'Rechazada', pendiente: 'Pendiente de confirmación' }
const ESTADO_PLAN = { activo: 'Activo', completado: 'Completado', cancelado: 'Cancelado' }
const ESTADO_CUOTA = { pendiente: 'Pendiente', pagada: 'Pagada', vencida: 'Vencida', cancelada: 'Cancelada' }
const ANIO = new Date().getFullYear()
const MESES = Array.from({ length: 12 }, (_, i) => i + 1)
const ANIOS = Array.from({ length: 12 }, (_, i) => ANIO + i)
const REGEX_MONTO = /^\d{1,5}(\.\d{1,2})?$/

/* ------------------------ Resultado de un cobro ------------------------ */
function ResultadoTx({ t, puede, onResolver }) {
    if (!t) return null
    if (t.estado === 'aprobada')
        return (
            <p className="aviso-ok" role="alert">
                Pago aprobado por {bs(t.monto)}. Referencia: {t.referencia}
            </p>
        )
    if (t.estado === 'rechazada')
        return (
            <p className="alerta" role="alert">
                Pago rechazado: {t.motivo} Referencia: {t.referencia}
            </p>
        )
    return (
        <div className="aviso-ok" role="alert">
            <p>
                Pago QR pendiente de confirmación por {bs(t.monto)}. Referencia: {t.referencia}
            </p>
            {puede && (
                <div className="barra-acciones">
                    <button type="button" className="primario" onClick={() => onResolver(t, 'confirmar')}>
                        Simular confirmación del banco
                    </button>
                    <button type="button" onClick={() => onResolver(t, 'rechazar')}>
                        Rechazar
                    </button>
                </div>
            )}
        </div>
    )
}

/* ------------------------ Pestaña: métodos de pago ------------------------ */
function MetodosTab({ pacienteId, puede, avisar }) {
    const [filas, setFilas] = useState([])
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)

    const cargar = useCallback(async () => {
        if (!pacienteId) return setFilas([])
        try {
            const { data } = await api.get('/metodos-pago', { params: { paciente_id: pacienteId } })
            setFilas(data)
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudieron cargar los métodos de pago.'))
        }
    }, [pacienteId, avisar])

    useEffect(() => {
        setForm(null)
        cargar()
    }, [cargar])

    if (!pacienteId) return <p className="sub">Seleccione un paciente para ver sus métodos de pago.</p>

    const validar = () => {
        const e = {}
        const numero = form.numero.replace(/[\s-]/g, '')
        if (form.alias.trim().length < 3) e.alias = 'Ingrese el titular o la descripción (mínimo 3 caracteres).'
        if (form.tipo === 'tarjeta') {
            if (!numero) e.numero = 'Ingrese el número de la tarjeta.'
            else if (!/^\d{13,19}$/.test(numero)) e.numero = 'El número de tarjeta debe tener entre 13 y 19 dígitos.'
            else if (!luhn(numero)) e.numero = 'El número de tarjeta no es válido.'
            if (!form.vence_mes) e.vence_mes = 'Seleccione el mes de vencimiento.'
            if (!form.vence_anio) e.vence_anio = 'Seleccione el año de vencimiento.'
            else if (form.vence_mes && Number(form.vence_anio) === ANIO && Number(form.vence_mes) < new Date().getMonth() + 1)
                e.vence_mes = 'La tarjeta está vencida.'
        }
        return e
    }

    const guardar = async (ev) => {
        ev.preventDefault()
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        const datos = { paciente_id: Number(pacienteId), tipo: form.tipo, alias: form.alias.trim() }
        if (form.tipo === 'tarjeta') {
            datos.numero = form.numero.replace(/[\s-]/g, '')
            datos.vence_mes = Number(form.vence_mes)
            datos.vence_anio = Number(form.vence_anio)
        }

        setGuardando(true)
        try {
            await api.post('/metodos-pago', datos)
            avisar('ok', 'Método de pago registrado correctamente.')
            setForm(null)
            cargar()
        } catch (err) {
            const e2 = erroresDe(err)
            if (e2) setErrores(e2)
            else avisar('error', mensajeError(err, 'No se pudo registrar el método de pago.'))
        } finally {
            setGuardando(false)
        }
    }

    const cambiarEstado = async (m) => {
        if (!window.confirm(`¿Desea ${m.activo ? 'desactivar' : 'activar'} ${m.descripcion}?`)) return
        try {
            await api.patch(`/metodos-pago/${m.id}/estado`)
            cargar()
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudo cambiar el estado.'))
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })

    return (
        <div>
            {puede && (
                <div className="barra-acciones">
                    <button
                        type="button"
                        className="primario"
                        onClick={() => {
                            setForm({ tipo: 'tarjeta', alias: '', numero: '', vence_mes: '', vence_anio: '' })
                            setErrores({})
                        }}
                    >
                        + Agregar método de pago
                    </button>
                </div>
            )}

            {form && (
                <form className="tarjeta formulario" onSubmit={guardar} noValidate>
                    <h2>Nuevo método de pago</h2>
                    <p className="sub">Simulación: use solo tarjetas de prueba. No se guarda el número completo, solo los últimos 4 dígitos.</p>

                    <label htmlFor="m-tipo">Tipo</label>
                    <select id="m-tipo" value={form.tipo} onChange={campo('tipo')}>
                        <option value="tarjeta">Tarjeta de crédito o débito (prueba)</option>
                        <option value="qr">Pago por QR (prueba)</option>
                    </select>

                    <label htmlFor="m-alias">{form.tipo === 'tarjeta' ? 'Titular de la tarjeta' : 'Descripción (ej: QR Banco Ejemplo)'}</label>
                    <input id="m-alias" value={form.alias} maxLength={60} onChange={campo('alias')} />
                    {errores.alias && <small className="error">{errores.alias}</small>}

                    {form.tipo === 'tarjeta' && (
                        <>
                            <label htmlFor="m-numero">Número de tarjeta</label>
                            <input
                                id="m-numero"
                                inputMode="numeric"
                                autoComplete="off"
                                value={form.numero}
                                maxLength={23}
                                onChange={campo('numero')}
                            />
                            {errores.numero && <small className="error">{errores.numero}</small>}

                            <label htmlFor="m-mes">Mes de vencimiento</label>
                            <select id="m-mes" value={form.vence_mes} onChange={campo('vence_mes')}>
                                <option value="">Seleccione…</option>
                                {MESES.map((m) => (
                                    <option key={m} value={m}>
                                        {String(m).padStart(2, '0')}
                                    </option>
                                ))}
                            </select>
                            {errores.vence_mes && <small className="error">{errores.vence_mes}</small>}

                            <label htmlFor="m-anio">Año de vencimiento</label>
                            <select id="m-anio" value={form.vence_anio} onChange={campo('vence_anio')}>
                                <option value="">Seleccione…</option>
                                {ANIOS.map((a) => (
                                    <option key={a} value={a}>
                                        {a}
                                    </option>
                                ))}
                            </select>
                            {errores.vence_anio && <small className="error">{errores.vence_anio}</small>}
                        </>
                    )}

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
                            <th>Método</th>
                            <th>Titular / descripción</th>
                            <th>Vence</th>
                            <th>Estado</th>
                            {puede && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {filas.length === 0 && (
                            <tr>
                                <td colSpan={puede ? 5 : 4}>Este paciente aún no tiene métodos de pago.</td>
                            </tr>
                        )}
                        {filas.map((m) => (
                            <tr key={m.id}>
                                <td>{m.descripcion}</td>
                                <td>{m.tipo === 'tarjeta' ? m.alias : '—'}</td>
                                <td>{m.vence ?? '—'}</td>
                                <td>{m.activo ? 'Activo' : 'Inactivo'}</td>
                                {puede && (
                                    <td className="acciones">
                                        <button type="button" onClick={() => cambiarEstado(m)}>
                                            {m.activo ? 'Desactivar' : 'Activar'}
                                        </button>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/* ------------------------ Pestaña: pago único ------------------------ */
function PagoUnicoTab({ pacienteId, puede }) {
    const [metodos, setMetodos] = useState([])
    const [form, setForm] = useState({ metodo_pago_id: '', concepto: '', monto: '', cvv: '' })
    const [errores, setErrores] = useState({})
    const [resultado, setResultado] = useState(null)
    const [mensaje, setMensaje] = useState('')
    const [enviando, setEnviando] = useState(false)

    useEffect(() => {
        setResultado(null)
        setMensaje('')
        setForm((f) => ({ ...f, metodo_pago_id: '', cvv: '' }))
        if (!pacienteId) return setMetodos([])
        api
            .get('/metodos-pago', { params: { paciente_id: pacienteId } })
            .then(({ data }) => setMetodos(data.filter((m) => m.activo)))
            .catch(() => setMetodos([]))
    }, [pacienteId])

    if (!pacienteId) return <p className="sub">Seleccione un paciente para registrar un pago.</p>
    if (!puede) return <p className="sub">Su rol solo puede consultar los pagos electrónicos.</p>

    const metodo = metodos.find((m) => String(m.id) === String(form.metodo_pago_id))

    const validar = () => {
        const e = {}
        const monto = form.monto.replace(',', '.').trim()
        if (!form.metodo_pago_id) e.metodo_pago_id = 'Seleccione un método de pago.'
        if (form.concepto.trim().length < 3) e.concepto = 'El concepto debe tener al menos 3 caracteres.'
        if (!monto) e.monto = 'Ingrese el monto a pagar.'
        else if (!REGEX_MONTO.test(monto)) e.monto = 'Ingrese un monto válido, con hasta 2 decimales (ej: 150 o 150.50).'
        else if (Number(monto) <= 0) e.monto = 'El monto debe ser mayor a cero.'
        if (metodo?.tipo === 'tarjeta' && !/^\d{3,4}$/.test(form.cvv)) e.cvv = 'El código de seguridad debe tener 3 o 4 dígitos.'
        return e
    }

    const enviar = async (ev) => {
        ev.preventDefault()
        setMensaje('')
        const e = validar()
        setErrores(e)
        if (Object.keys(e).length) return

        setEnviando(true)
        try {
            const { data } = await api.post('/pagos-simulados', {
                paciente_id: Number(pacienteId),
                metodo_pago_id: Number(form.metodo_pago_id),
                concepto: form.concepto.trim(),
                monto: form.monto.replace(',', '.').trim(),
                cvv: metodo?.tipo === 'tarjeta' ? form.cvv : null,
            })
            setResultado(data)
            setForm({ ...form, concepto: '', monto: '', cvv: '' })
        } catch (err) {
            const e2 = erroresDe(err)
            if (e2) setErrores(e2)
            else setMensaje(mensajeError(err, 'No se pudo procesar el pago.'))
        } finally {
            setEnviando(false)
        }
    }

    const resolver = async (t, accion) => {
        try {
            const { data } = await api.patch(`/transacciones/${t.id}/resolver`, { accion })
            setResultado(data)
        } catch (err) {
            setMensaje(mensajeError(err, 'No se pudo resolver el pago.'))
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })

    return (
        <div>
            {metodos.length === 0 && (
                <p className="alerta">Este paciente no tiene métodos de pago activos. Agregue uno en la pestaña "Métodos de pago".</p>
            )}

            <form className="tarjeta formulario" onSubmit={enviar} noValidate>
                <h2>Pago único</h2>
                {mensaje && (
                    <p className="alerta" role="alert">
                        {mensaje}
                    </p>
                )}

                <label htmlFor="p-metodo">Método de pago</label>
                <select id="p-metodo" value={form.metodo_pago_id} onChange={campo('metodo_pago_id')}>
                    <option value="">Seleccione…</option>
                    {metodos.map((m) => (
                        <option key={m.id} value={m.id}>
                            {m.descripcion}
                        </option>
                    ))}
                </select>
                {errores.metodo_pago_id && <small className="error">{errores.metodo_pago_id}</small>}

                <label htmlFor="p-concepto">Concepto</label>
                <input id="p-concepto" value={form.concepto} maxLength={150} onChange={campo('concepto')} />
                {errores.concepto && <small className="error">{errores.concepto}</small>}

                <label htmlFor="p-monto">Monto (Bs)</label>
                <input id="p-monto" inputMode="decimal" value={form.monto} maxLength={9} onChange={campo('monto')} />
                {errores.monto && <small className="error">{errores.monto}</small>}

                {metodo?.tipo === 'tarjeta' && (
                    <>
                        <label htmlFor="p-cvv">Código de seguridad (CVV)</label>
                        <input id="p-cvv" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={form.cvv} onChange={campo('cvv')} />
                        {errores.cvv && <small className="error">{errores.cvv}</small>}
                    </>
                )}

                <div className="barra-acciones">
                    <button type="submit" className="primario" disabled={enviando}>
                        {enviando ? 'Procesando…' : 'Pagar'}
                    </button>
                </div>
            </form>

            <ResultadoTx t={resultado} puede={puede} onResolver={resolver} />
        </div>
    )
}

/* ------------------------ Pestaña: planes de pago ------------------------ */
function PlanesTab({ pacienteId, puede, avisar }) {
    const [planes, setPlanes] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [estado, setEstado] = useState('')
    const [cargando, setCargando] = useState(true)
    const [form, setForm] = useState(null)
    const [errores, setErrores] = useState({})
    const [guardando, setGuardando] = useState(false)
    const [pagar, setPagar] = useState(null)

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/planes-pago', {
                params: { page: pagina, paciente_id: pacienteId || undefined, estado: estado || undefined },
            })
            setPlanes(data.data)
            setUltima(data.last_page)
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudieron cargar los planes de pago.'))
        } finally {
            setCargando(false)
        }
    }, [pagina, pacienteId, estado, avisar])

    useEffect(() => {
        cargar()
    }, [cargar])

    useEffect(() => {
        setPagina(1)
        setForm(null)
        setPagar(null)
    }, [pacienteId])

    const validarPlan = () => {
        const e = {}
        const monto = form.monto_total.replace(',', '.').trim()
        if (form.descripcion.trim().length < 3) e.descripcion = 'La descripción debe tener al menos 3 caracteres.'
        if (!monto) e.monto_total = 'Ingrese el monto total.'
        else if (!REGEX_MONTO.test(monto)) e.monto_total = 'Ingrese un monto válido, con hasta 2 decimales (ej: 300 o 300.50).'
        else if (Number(monto) < 1) e.monto_total = 'El monto total debe ser de al menos 1 Bs.'
        const n = Number(form.num_cuotas)
        if (!Number.isInteger(n) || n < 2 || n > 12) e.num_cuotas = 'El número de cuotas debe estar entre 2 y 12.'
        if (!form.fecha_inicio) e.fecha_inicio = 'Ingrese la fecha de la primera cuota.'
        else if (form.fecha_inicio < hoy()) e.fecha_inicio = 'La fecha de la primera cuota no puede ser anterior a hoy.'
        return e
    }

    const guardarPlan = async (ev) => {
        ev.preventDefault()
        const e = validarPlan()
        setErrores(e)
        if (Object.keys(e).length) return

        setGuardando(true)
        try {
            await api.post('/planes-pago', {
                paciente_id: Number(pacienteId),
                descripcion: form.descripcion.trim(),
                monto_total: form.monto_total.replace(',', '.').trim(),
                num_cuotas: Number(form.num_cuotas),
                fecha_inicio: form.fecha_inicio,
            })
            avisar('ok', 'Plan de pagos creado correctamente.')
            setForm(null)
            cargar()
        } catch (err) {
            const e2 = erroresDe(err)
            if (e2) setErrores(e2)
            else avisar('error', mensajeError(err, 'No se pudo crear el plan de pagos.'))
        } finally {
            setGuardando(false)
        }
    }

    const abrirPago = async (plan, cuota) => {
        try {
            const { data } = await api.get('/metodos-pago', { params: { paciente_id: plan.paciente_id } })
            setPagar({ plan, cuota, metodos: data.filter((m) => m.activo), metodo_pago_id: '', cvv: '', errores: {} })
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudieron cargar los métodos de pago.'))
        }
    }

    const enviarPago = async (ev) => {
        ev.preventDefault()
        const metodo = pagar.metodos.find((m) => String(m.id) === String(pagar.metodo_pago_id))
        const e = {}
        if (!metodo) e.metodo_pago_id = 'Seleccione un método de pago.'
        else if (metodo.tipo === 'tarjeta' && !/^\d{3,4}$/.test(pagar.cvv)) e.cvv = 'El código de seguridad debe tener 3 o 4 dígitos.'
        if (Object.keys(e).length) return setPagar({ ...pagar, errores: e })

        try {
            const { data } = await api.post(`/cuotas/${pagar.cuota.id}/pagar`, {
                metodo_pago_id: Number(pagar.metodo_pago_id),
                cvv: metodo.tipo === 'tarjeta' ? pagar.cvv : null,
            })
            const t = data.transaccion
            if (t.estado === 'aprobada') avisar('ok', `Cuota ${pagar.cuota.numero} pagada. Referencia: ${t.referencia}.`)
            else if (t.estado === 'pendiente')
                avisar('ok', `Pago QR pendiente de confirmación (referencia ${t.referencia}). Confírmelo en la pestaña Historial.`)
            else avisar('error', `Pago rechazado: ${t.motivo} Referencia: ${t.referencia}`)
            setPagar(null)
            cargar()
        } catch (err) {
            const e2 = erroresDe(err)
            if (e2) setPagar({ ...pagar, errores: e2 })
            else {
                avisar('error', mensajeError(err, 'No se pudo procesar el pago de la cuota.'))
                setPagar(null)
            }
        }
    }

    const cancelar = async (p) => {
        if (!window.confirm(`¿Desea cancelar el plan "${p.descripcion}"? Las cuotas pendientes quedarán canceladas.`)) return
        try {
            await api.patch(`/planes-pago/${p.id}/cancelar`)
            avisar('ok', 'Plan cancelado correctamente.')
            cargar()
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudo cancelar el plan.'))
        }
    }

    const campo = (clave) => (e) => setForm({ ...form, [clave]: e.target.value })

    return (
        <div>
            <div className="barra-acciones">
                <select aria-label="Filtrar por estado del plan" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(1) }}>
                    <option value="">Todos los estados</option>
                    {Object.entries(ESTADO_PLAN).map(([v, n]) => (
                        <option key={v} value={v}>
                            {n}
                        </option>
                    ))}
                </select>
                {puede && (
                    <button
                        type="button"
                        className="primario"
                        disabled={!pacienteId}
                        title={pacienteId ? '' : 'Seleccione un paciente'}
                        onClick={() => {
                            setForm({ descripcion: '', monto_total: '', num_cuotas: '3', fecha_inicio: hoy() })
                            setErrores({})
                        }}
                    >
                        + Nuevo plan de pagos
                    </button>
                )}
                {puede && !pacienteId && <small className="sub">Seleccione un paciente para crear un plan.</small>}
            </div>

            {form && (
                <form className="tarjeta formulario" onSubmit={guardarPlan} noValidate>
                    <h2>Nuevo plan de pagos</h2>

                    <label htmlFor="pl-desc">Descripción</label>
                    <input id="pl-desc" value={form.descripcion} maxLength={150} onChange={campo('descripcion')} />
                    {errores.descripcion && <small className="error">{errores.descripcion}</small>}

                    <label htmlFor="pl-monto">Monto total (Bs)</label>
                    <input id="pl-monto" inputMode="decimal" value={form.monto_total} maxLength={9} onChange={campo('monto_total')} />
                    {errores.monto_total && <small className="error">{errores.monto_total}</small>}

                    <label htmlFor="pl-cuotas">Número de cuotas (2 a 12)</label>
                    <input id="pl-cuotas" type="number" min={2} max={12} value={form.num_cuotas} onChange={campo('num_cuotas')} />
                    {errores.num_cuotas && <small className="error">{errores.num_cuotas}</small>}

                    <label htmlFor="pl-inicio">Fecha de la primera cuota</label>
                    <input id="pl-inicio" type="date" min={hoy()} value={form.fecha_inicio} onChange={campo('fecha_inicio')} />
                    {errores.fecha_inicio && <small className="error">{errores.fecha_inicio}</small>}

                    <div className="barra-acciones">
                        <button type="submit" className="primario" disabled={guardando}>
                            {guardando ? 'Guardando…' : 'Crear plan'}
                        </button>
                        <button type="button" onClick={() => setForm(null)}>
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {cargando && <p className="cargando">Cargando…</p>}
            {!cargando && planes.length === 0 && <p className="sub">No hay planes de pago para los filtros seleccionados.</p>}

            {planes.map((p) => {
                const siguiente = p.cuotas.find((c) => c.estado === 'pendiente' || c.estado === 'vencida')
                return (
                    <div key={p.id} className="tarjeta plan">
                        <div className="plan-cabecera">
                            <strong>{p.descripcion}</strong>
                            <span className="sub">
                                {p.paciente} · CI {p.paciente_ci}
                            </span>
                            <span>{ESTADO_PLAN[p.estado]}</span>
                        </div>
                        <p className="sub">
                            Total {bs(p.monto_total)} · Pagado {bs(p.pagado)} · Saldo {bs(p.saldo)}
                        </p>

                        <div className="tabla-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Cuota</th>
                                        <th>Vence</th>
                                        <th>Monto</th>
                                        <th>Estado</th>
                                        {puede && <th>Acciones</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {p.cuotas.map((c) => (
                                        <tr key={c.id}>
                                            <td>
                                                {c.numero}/{p.num_cuotas}
                                            </td>
                                            <td>{verFecha(c.fecha_vencimiento)}</td>
                                            <td>{bs(c.monto)}</td>
                                            <td>{ESTADO_CUOTA[c.estado]}</td>
                                            {puede && (
                                                <td className="acciones">
                                                    {p.estado === 'activo' && siguiente?.id === c.id && (
                                                        <button type="button" onClick={() => abrirPago(p, c)}>
                                                            Pagar
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {puede && p.estado === 'activo' && (
                            <div className="barra-acciones">
                                <button type="button" onClick={() => cancelar(p)}>
                                    Cancelar plan
                                </button>
                            </div>
                        )}

                        {pagar?.plan.id === p.id && (
                            <form className="formulario" onSubmit={enviarPago} noValidate>
                                <h3>
                                    Pagar cuota {pagar.cuota.numero}/{p.num_cuotas} · {bs(pagar.cuota.monto)}
                                </h3>
                                {pagar.metodos.length === 0 && (
                                    <p className="alerta">El paciente no tiene métodos de pago activos. Agregue uno en la pestaña "Métodos de pago".</p>
                                )}

                                <label htmlFor="c-metodo">Método de pago</label>
                                <select
                                    id="c-metodo"
                                    value={pagar.metodo_pago_id}
                                    onChange={(e) => setPagar({ ...pagar, metodo_pago_id: e.target.value, errores: {} })}
                                >
                                    <option value="">Seleccione…</option>
                                    {pagar.metodos.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.descripcion}
                                        </option>
                                    ))}
                                </select>
                                {pagar.errores.metodo_pago_id && <small className="error">{pagar.errores.metodo_pago_id}</small>}

                                {pagar.metodos.find((m) => String(m.id) === String(pagar.metodo_pago_id))?.tipo === 'tarjeta' && (
                                    <>
                                        <label htmlFor="c-cvv">Código de seguridad (CVV)</label>
                                        <input
                                            id="c-cvv"
                                            type="password"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            maxLength={4}
                                            value={pagar.cvv}
                                            onChange={(e) => setPagar({ ...pagar, cvv: e.target.value })}
                                        />
                                        {pagar.errores.cvv && <small className="error">{pagar.errores.cvv}</small>}
                                    </>
                                )}

                                <div className="barra-acciones">
                                    <button type="submit" className="primario">
                                        Pagar cuota
                                    </button>
                                    <button type="button" onClick={() => setPagar(null)}>
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                )
            })}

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
        </div>
    )
}

/* ------------------------ Pestaña: historial ------------------------ */
function HistorialTab({ pacienteId, puede, avisar }) {
    const [filas, setFilas] = useState([])
    const [pagina, setPagina] = useState(1)
    const [ultima, setUltima] = useState(1)
    const [filtro, setFiltro] = useState({ estado: '', desde: '', hasta: '', q: '' })
    const [cargando, setCargando] = useState(true)

    const cargar = useCallback(async () => {
        setCargando(true)
        try {
            const { data } = await api.get('/transacciones', {
                params: {
                    page: pagina,
                    paciente_id: pacienteId || undefined,
                    estado: filtro.estado || undefined,
                    desde: filtro.desde || undefined,
                    hasta: filtro.hasta || undefined,
                    q: filtro.q.trim() || undefined,
                },
            })
            setFilas(data.data)
            setUltima(data.last_page)
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudo cargar el historial.'))
        } finally {
            setCargando(false)
        }
    }, [pagina, pacienteId, filtro, avisar])

    useEffect(() => {
        const espera = setTimeout(cargar, 300)
        return () => clearTimeout(espera)
    }, [cargar])

    const cambiar = (clave, valor) => {
        setFiltro({ ...filtro, [clave]: valor })
        setPagina(1)
    }

    const resolver = async (t, accion) => {
        try {
            await api.patch(`/transacciones/${t.id}/resolver`, { accion })
            avisar('ok', accion === 'confirmar' ? 'Pago QR confirmado.' : 'Pago QR rechazado.')
            cargar()
        } catch (err) {
            avisar('error', mensajeError(err, 'No se pudo resolver el pago.'))
        }
    }

    return (
        <div>
            <div className="barra-acciones">
                <select aria-label="Filtrar por estado" value={filtro.estado} onChange={(e) => cambiar('estado', e.target.value)}>
                    <option value="">Todos los estados</option>
                    {Object.entries(ESTADO_TX).map(([v, n]) => (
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
                    placeholder="Buscar por referencia, paciente o carnet…"
                    value={filtro.q}
                    maxLength={60}
                    aria-label="Buscar transacciones"
                    onChange={(e) => cambiar('q', e.target.value)}
                />
            </div>

            <div className="tabla-scroll tarjeta">
                <table>
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Referencia</th>
                            <th>Paciente</th>
                            <th>Concepto</th>
                            <th>Método</th>
                            <th>Monto</th>
                            <th>Estado</th>
                            {puede && <th>Acciones</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {cargando && (
                            <tr>
                                <td colSpan={puede ? 8 : 7}>Cargando…</td>
                            </tr>
                        )}
                        {!cargando && filas.length === 0 && (
                            <tr>
                                <td colSpan={puede ? 8 : 7}>No se encontraron transacciones.</td>
                            </tr>
                        )}
                        {!cargando &&
                            filas.map((t) => (
                                <tr key={t.id}>
                                    <td>{t.fecha_hora}</td>
                                    <td>{t.referencia}</td>
                                    <td>
                                        {t.paciente}
                                        <br />
                                        <small className="sub">CI {t.paciente_ci}</small>
                                    </td>
                                    <td>{t.concepto}</td>
                                    <td>{t.metodo}</td>
                                    <td>{bs(t.monto)}</td>
                                    <td>
                                        {ESTADO_TX[t.estado]}
                                        {t.motivo && (
                                            <>
                                                <br />
                                                <small className="sub">{t.motivo}</small>
                                            </>
                                        )}
                                    </td>
                                    {puede && (
                                        <td className="acciones">
                                            {t.estado === 'pendiente' && (
                                                <>
                                                    <button type="button" onClick={() => resolver(t, 'confirmar')}>
                                                        Confirmar QR
                                                    </button>
                                                    <button type="button" onClick={() => resolver(t, 'rechazar')}>
                                                        Rechazar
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
        </div>
    )
}

/* ============================ PÁGINA ============================ */
export default function PagosElectronicos() {
    const { usuario } = useAuth()
    const puede = usuario.permisos.includes('pagos.registrar')

    const [pestana, setPestana] = useState('metodos')
    const [pacientes, setPacientes] = useState([])
    const [pacienteId, setPacienteId] = useState('')
    const [buscar, setBuscar] = useState('')
    const [aviso, setAviso] = useState({ tipo: '', texto: '' })

    const avisar = useCallback((tipo, texto) => setAviso({ tipo, texto }), [])

    useEffect(() => {
        api
            .get('/pagos/opciones')
            .then(({ data }) => setPacientes(data.pacientes))
            .catch(() => { })
    }, [])

    const visibles = pacientes.filter((p) => `${p.nombre} ${p.ci}`.toLowerCase().includes(buscar.toLowerCase()))
    const opcional = pestana === 'planes' || pestana === 'historial'

    const PESTANAS = [
        ['metodos', 'Métodos de pago'],
        ['pago', 'Pago único'],
        ['planes', 'Planes de pago'],
        ['historial', 'Historial'],
    ]

    return (
        <section>
            <h1>Pagos electrónicos (simulación)</h1>
            <p className="sub">
                Módulo de demostración académica: no se conecta con ningún banco ni cobra dinero real. El pago real se registra en Caja de la UAGRM.
                Use solo tarjetas de prueba.
            </p>

            {aviso.texto && (
                <p className={aviso.tipo === 'ok' ? 'aviso-ok' : 'alerta'} role="alert">
                    {aviso.texto}
                </p>
            )}

            <div className="pestanas" role="tablist" aria-label="Secciones de pagos electrónicos">
                {PESTANAS.map(([valor, nombre]) => (
                    <button
                        key={valor}
                        type="button"
                        role="tab"
                        aria-selected={pestana === valor}
                        className={pestana === valor ? 'activa' : ''}
                        onClick={() => {
                            setPestana(valor)
                            setAviso({ tipo: '', texto: '' })
                        }}
                    >
                        {nombre}
                    </button>
                ))}
            </div>

            <div className="tarjeta formulario" style={{ marginBottom: '1rem' }}>
                <label htmlFor="pe-buscar">Paciente{opcional ? ' (opcional: vacío muestra todos)' : ''}</label>
                <input
                    id="pe-buscar"
                    type="search"
                    placeholder="Filtrar por nombre o carnet…"
                    value={buscar}
                    onChange={(e) => setBuscar(e.target.value)}
                />
                <select aria-label="Paciente" value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
                    <option value="">{opcional ? 'Todos los pacientes' : 'Seleccione…'}</option>
                    {visibles.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.nombre} (CI {p.ci})
                        </option>
                    ))}
                </select>
            </div>

            {pestana === 'metodos' && <MetodosTab pacienteId={pacienteId} puede={puede} avisar={avisar} />}
            {pestana === 'pago' && <PagoUnicoTab pacienteId={pacienteId} puede={puede} />}
            {pestana === 'planes' && <PlanesTab pacienteId={pacienteId} puede={puede} avisar={avisar} />}
            {pestana === 'historial' && <HistorialTab pacienteId={pacienteId} puede={puede} avisar={avisar} />}
        </section>
    )
}