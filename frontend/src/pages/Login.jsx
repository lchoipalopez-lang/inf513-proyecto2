import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Pie from '../components/Pie'

export default function Login() {
    const { usuario, login } = useAuth()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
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
            <div className="login">
                <form className="tarjeta" onSubmit={enviar} noValidate>
                    <h1>🦷 Iniciar sesión</h1>
                    <p className="sub">Sistema de Gestión Clínica Odontológica y Farmacia</p>

                    {mensaje && (
                        <p className="alerta" role="alert">
                            {mensaje}
                        </p>
                    )}

                    <label htmlFor="email">Correo electrónico</label>
                    <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="username"
                    />
                    {errores.email && <small className="error">{errores.email}</small>}

                    <label htmlFor="password">Contraseña</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                    />
                    {errores.password && <small className="error">{errores.password}</small>}

                    <button type="submit" className="primario" disabled={enviando}>
                        {enviando ? 'Ingresando…' : 'Ingresar'}
                    </button>
                </form>
            </div>
            <Pie />
        </div>
    )
}