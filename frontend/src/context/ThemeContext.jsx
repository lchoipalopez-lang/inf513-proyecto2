import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
const leer = (clave, defecto) => localStorage.getItem(clave) ?? defecto

export function ThemeProvider({ children }) {
    const [tema, setTema] = useState(leer('tema', 'adultos'))
    const [modo, setModo] = useState(leer('modo', 'auto'))
    const [escala, setEscala] = useState(Number(leer('escala', '1')))
    const [contraste, setContraste] = useState(leer('contraste', 'no') === 'si')
    const [hora, setHora] = useState(new Date().getHours())

    useEffect(() => {
        const id = setInterval(() => setHora(new Date().getHours()), 60000)
        return () => clearInterval(id)
    }, [])

    // En modo automático: noche entre las 18:00 y las 6:00
    const modoReal = modo === 'auto' ? (hora >= 18 || hora < 6 ? 'noche' : 'dia') : modo

    useEffect(() => {
        const raiz = document.documentElement
        raiz.dataset.tema = tema
        raiz.dataset.modo = modoReal
        raiz.dataset.contraste = contraste ? 'alto' : 'normal'
        raiz.style.fontSize = `${16 * escala}px`
        localStorage.setItem('tema', tema)
        localStorage.setItem('modo', modo)
        localStorage.setItem('escala', String(escala))
        localStorage.setItem('contraste', contraste ? 'si' : 'no')
    }, [tema, modo, modoReal, escala, contraste])

    const cambiarEscala = (delta) =>
        setEscala((e) => Math.min(1.5, Math.max(0.85, +(e + delta).toFixed(2))))

    return (
        <ThemeContext.Provider
            value={{ tema, setTema, modo, setModo, escala, cambiarEscala, contraste, setContraste }}
        >
            {children}
        </ThemeContext.Provider>
    )
}

export const useTema = () => useContext(ThemeContext)