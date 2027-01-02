import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../api'

export default function Pie() {
    const { pathname } = useLocation()
    const [total, setTotal] = useState(null)
    const ultima = useRef(null)

    useEffect(() => {
        // Evita contar dos veces la misma página (el modo desarrollo ejecuta los efectos dos veces)
        if (ultima.current === pathname) return
        ultima.current = pathname

        api
            .post('/visitas', { pagina: pathname })
            .then(({ data }) => setTotal(data.total))
            .catch(() => setTotal(null))
    }, [pathname])

    return (
        <footer className="pie">
            Sistema de Gestión Clínica Odontológica y Farmacia · UAGRM FICH CAMIRI ·{' '}
            Visitas a esta página: <strong>{total ?? '—'}</strong>
        </footer>
    )
}