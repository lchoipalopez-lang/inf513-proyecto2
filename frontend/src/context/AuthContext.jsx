import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null)
    const [menu, setMenu] = useState([])
    const [cargando, setCargando] = useState(true)

    const cargarSesion = async () => {
        try {
            const [me, m] = await Promise.all([api.get('/me'), api.get('/menu')])
            setUsuario(me.data)
            setMenu(m.data)
        } catch {
            localStorage.removeItem('token')
            setUsuario(null)
            setMenu([])
        } finally {
            setCargando(false)
        }
    }

    useEffect(() => {
        if (localStorage.getItem('token')) cargarSesion()
        else setCargando(false)
    }, [])

    const login = async (email, password) => {
        const { data } = await api.post('/login', { email, password })
        localStorage.setItem('token', data.token)
        setCargando(true)
        await cargarSesion()
    }

    const logout = async () => {
        try {
            await api.post('/logout')
        } catch {
            // si el token ya no es válido, igual se cierra la sesión local
        }
        localStorage.removeItem('token')
        setUsuario(null)
        setMenu([])
    }

    return (
        <AuthContext.Provider value={{ usuario, menu, cargando, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)