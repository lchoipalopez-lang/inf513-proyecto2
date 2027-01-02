import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Usuarios from './pages/Usuarios'
import Areas from './pages/Areas'
import Estudiantes from './pages/Estudiantes'
import Horarios from './pages/Horarios'
import Pacientes from './pages/Pacientes'
import Citas from './pages/Citas'
import PagosPagina from './pages/PagosPagina'
import Bitacora from './pages/Bitacora'
import Auditoria from './pages/Auditoria'
import Placeholder from './pages/Placeholder'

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
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/areas" element={<Areas />} />
        <Route path="/estudiantes" element={<Estudiantes />} />
        <Route path="/horarios" element={<Horarios />} />
        <Route path="/pacientes" element={<Pacientes />} />
        <Route path="/citas" element={<Citas />} />
        <Route path="/pagos" element={<PagosPagina />} />
        <Route path="/bitacora" element={<Bitacora />} />
        <Route path="/auditoria" element={<Auditoria />} />
        <Route path="*" element={<Placeholder />} />
      </Route>
    </Routes>
  )
}