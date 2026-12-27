import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Placeholder from './pages/Placeholder'
import Usuarios from './pages/Usuarios'
import Areas from './pages/Areas'

function Protegida({ children }) {
  const { usuario, cargando } = useAuth()
  if (cargando) return <p className="cargando">Cargando…</p>
  if (!usuario) return <Navigate to="/login" replace />
  return children
}

function Inicio() {
  const { menu } = useAuth()
  const primera = menu[0]?.ruta
  return primera ? <Navigate to={primera} replace /> : <p>Su rol no tiene módulos asignados.</p>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protegida>
            <Layout />
          </Protegida>
        }
      >
        <Route path="/" element={<Inicio />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/areas" element={<Areas />} />
        <Route path="*" element={<Placeholder />} />
      </Route>
    </Routes>
  )
}