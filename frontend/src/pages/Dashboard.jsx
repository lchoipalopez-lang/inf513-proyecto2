import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
    const { usuario } = useAuth()
    return (
        <section>
            <h1>Panel</h1>
            <div className="tarjeta">
                <p>
                    Bienvenido(a), <strong>{usuario.nombre}</strong>.
                </p>
                <p>
                    Rol: <strong>{usuario.rol}</strong> · Permisos asignados: <strong>{usuario.permisos.length}</strong>
                </p>
                <p className="sub">Aquí irán las estadísticas del negocio y de los accesos.</p>
            </div>
        </section>
    )
}