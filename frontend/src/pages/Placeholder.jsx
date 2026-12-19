import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Placeholder() {
    const { pathname } = useLocation()
    const { menu } = useAuth()
    const item = menu.find((m) => m.ruta === pathname)

    if (!item) {
        return (
            <section>
                <h1>Acceso no permitido</h1>
                <p>Su rol no tiene acceso a esta sección o la dirección no existe.</p>
            </section>
        )
    }

    return (
        <section>
            <h1>{item.nombre}</h1>
            <div className="tarjeta">
                <p className="sub">Módulo en construcción.</p>
            </div>
        </section>
    )
}