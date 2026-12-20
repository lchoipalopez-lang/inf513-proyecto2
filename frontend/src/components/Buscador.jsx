import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'

export default function Buscador() {
    const [texto, setTexto] = useState('')
    const [resultados, setResultados] = useState([])
    const [mensaje, setMensaje] = useState('')
    const [abierto, setAbierto] = useState(false)
    const caja = useRef(null)
    const navigate = useNavigate()

    // Búsqueda predictiva: espera 300 ms después de la última tecla
    useEffect(() => {
        const q = texto.trim()
        if (q.length < 2) {
            setResultados([])
            setMensaje('')
            setAbierto(false)
            return
        }

        let vigente = true
        const espera = setTimeout(async () => {
            try {
                const { data } = await api.get('/buscar', { params: { q } })
                if (!vigente) return
                setResultados(data)
                setMensaje(data.length ? '' : 'Sin resultados.')
            } catch (err) {
                if (!vigente) return
                setResultados([])
                setMensaje(err.response?.data?.errors?.q?.[0] ?? 'No se pudo realizar la búsqueda.')
            }
            setAbierto(true)
        }, 300)

        return () => {
            vigente = false
            clearTimeout(espera)
        }
    }, [texto])

    // Cerrar la lista al hacer clic fuera
    useEffect(() => {
        const fuera = (e) => {
            if (caja.current && !caja.current.contains(e.target)) setAbierto(false)
        }
        document.addEventListener('mousedown', fuera)
        return () => document.removeEventListener('mousedown', fuera)
    }, [])

    const ir = (ruta) => {
        navigate(ruta)
        setTexto('')
        setAbierto(false)
    }

    const enviar = (e) => {
        e.preventDefault()
        if (resultados.length) ir(resultados[0].ruta)
    }

    return (
        <div className="buscador" ref={caja} role="search">
            <form onSubmit={enviar}>
                <label htmlFor="busqueda" className="solo-lectores">
                    Buscar en el sistema
                </label>
                <input
                    id="busqueda"
                    type="search"
                    placeholder="🔍 Buscar en el sistema…"
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    onFocus={() => (resultados.length || mensaje) && setAbierto(true)}
                    onKeyDown={(e) => e.key === 'Escape' && setAbierto(false)}
                    autoComplete="off"
                    maxLength={60}
                />
            </form>

            {abierto && (
                <ul className="resultados">
                    {mensaje && <li className="sin-resultados">{mensaje}</li>}
                    {resultados.map((r, i) => (
                        <li key={i}>
                            <button type="button" onClick={() => ir(r.ruta)}>
                                <span className="etiqueta">{r.tipo}</span>
                                <strong>{r.titulo}</strong>
                                {r.detalle && <small>{r.detalle}</small>}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}