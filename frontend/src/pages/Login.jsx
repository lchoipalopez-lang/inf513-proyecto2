import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Pie from '../components/Pie'
import ControlesTema from '../components/ControlesTema'

export default function Login() {
    const { usuario, login } = useAuth()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [verClave, setVerClave] = useState(false)
    const [errores, setErrores] = useState({})
    const [mensaje, setMensaje] = useState('')
    const [enviando, setEnviando] = useState(false)

    if (usuario) return <Navigate to="/" replace />

    const validar = () => {
        const e = {}
        if (!email.trim()) e.email = 'Ingrese su correo electrónico.'
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Ingrese un correo electrónico válido.'
        if (!password) e.password = 'Ingrese su contraseña.'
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
            await login(email.trim(), password)
        } catch (err) {
            const r = err.response
            if (r?.status === 422) {
                setErrores(Object.fromEntries(Object.entries(r.data.errors).map(([k, v]) => [k, v[0]])))
            } else if (r?.status === 429) {
                setMensaje('Demasiados intentos. Espere un minuto e intente de nuevo.')
            } else if (r?.data?.message) {
                setMensaje(r.data.message)
            } else {
                setMensaje('No se pudo conectar con el servidor. Intente nuevamente.')
            }
        } finally {
            setEnviando(false)
        }
    }

    return (
        <div className="login-pagina">
            <div className="login-dividido">
                <aside className="login-marca">
                    <div className="marca-logo" aria-hidden="true">
                        🦷
                    </div>
                    <p className="marca-titulo">Sistema de Gestión</p>
                    <p className="marca-subtitulo">Clínica Odontológica y Farmacia</p>
                    <p className="marca-texto">
                        Portal para el trabajo de docentes, estudiantes, caja y dirección de la clínica odontológica universitaria.
                    </p>
                </aside>

                <main className="login-panel">
                    <div className="login-controles">
                        <ControlesTema />
                    </div>

                    <div className="login-contenido">
                        <p className="login-etiqueta">ACCESO AL SISTEMA</p>
                        <h1>Bienvenido</h1>
                        <p className="sub">Ingrese sus credenciales para continuar.</p>

                        <form className="tarjeta login-form" onSubmit={enviar} noValidate>
                            {mensaje && (
                                <p className="alerta" role="alert">
                                    {mensaje}
                                </p>
                            )}

                            <label htmlFor="email">Correo electrónico</label>
                            <div className="campo-icono">
                                <span aria-hidden="true">✉️</span>
                                <input
                                    id="email"
                                    type="email"
                                    placeholder="nombre@correo.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoComplete="username"
                                />
                            </div>
                            {errores.email && <small className="error">{errores.email}</small>}

                            <label htmlFor="password">Contraseña</label>
                            <div className="campo-icono">
                                <span aria-hidden="true">🔒</span>
                                <input
                                    id="password"
                                    type={verClave ? 'text' : 'password'}
                                    placeholder="Ingrese su contraseña"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className="ver-clave"
                                    onClick={() => setVerClave(!verClave)}
                                    aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                    aria-pressed={verClave}
                                >
                                    {verClave ? 'Ocultar' : 'Ver'}
                                </button>
                            </div>
                            {errores.password && <small className="error">{errores.password}</small>}

                            <button type="submit" className="primario" disabled={enviando}>
                                {enviando ? 'Ingresando…' : 'Ingresar'}
                            </button>
                        </form>
                    </div>
                </main>
            </div>
            <Pie />
        </div>
    )
}