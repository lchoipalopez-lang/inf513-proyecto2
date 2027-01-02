import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTema } from '../context/ThemeContext'
import Pie from './Pie'
import Buscador from './Buscador'
import LogoClinica from './LogoClinica'

const ICONOS = {
    home: '🏠',
    users: '👥',
    user: '🧑',
    stethoscope: '🩺',
    clipboard: '📋',
    package: '📦',
    'credit-card': '💳',
    'bar-chart': '📊',
    shield: '🛡️',
    building: '🏥',
    calendar: '📅',
    graduation: '🎓',
    appointment: '🗓️',
    history: '🕘',
}

export default function Layout() {
    const { usuario, menu, logout } = useAuth()
    const t = useTema()

    return (
        <div className="app">
            <header className="cabecera">
                <div className="marca">
                    <LogoClinica tamanio={38} className="marca-icono" />
                    <div className="marca-textos">
                        <strong>Clínica Odontológica</strong>
                        <small>UAGRM FICH CAMIRI</small>
                    </div>
                </div>
                <Buscador />
                <div className="controles">
                    <label>
                        Tema
                        <select value={t.tema} onChange={(e) => t.setTema(e.target.value)}>
                            <option value="ninos">Niños</option>
                            <option value="jovenes">Jóvenes</option>
                            <option value="adultos">Adultos</option>
                        </select>
                    </label>
                    <label>
                        Modo
                        <select value={t.modo} onChange={(e) => t.setModo(e.target.value)}>
                            <option value="auto">Automático</option>
                            <option value="dia">Día</option>
                            <option value="noche">Noche</option>
                        </select>
                    </label>
                    <button type="button" onClick={() => t.cambiarEscala(-0.1)} aria-label="Reducir tamaño de letra">
                        A−
                    </button>
                    <button type="button" onClick={() => t.cambiarEscala(0.1)} aria-label="Aumentar tamaño de letra">
                        A+
                    </button>
                    <button
                        type="button"
                        onClick={() => t.setContraste(!t.contraste)}
                        aria-pressed={t.contraste}
                    >
                        Contraste {t.contraste ? 'alto: sí' : 'alto: no'}
                    </button>
                </div>

                <div className="usuario">
                    <span>
                        {usuario.nombre} · <em>{usuario.rol}</em>
                    </span>
                    <button type="button" onClick={logout}>
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <div className="cuerpo">
                <nav className="menu" aria-label="Menú principal">
                    {menu.map((item) => (
                        <NavLink key={item.id} to={item.ruta} className={({ isActive }) => (isActive ? 'activo' : '')}>
                            <span aria-hidden="true">{ICONOS[item.icono] ?? '•'}</span> {item.nombre}
                        </NavLink>
                    ))}
                </nav>
                <main className="contenido">
                    <Outlet />
                </main>
            </div>

            <Pie className="pie">
                Sistema de Gestión Clínica Odontológica y Farmacia · Visitas: próximamente
            </Pie>
        </div>
    )
}