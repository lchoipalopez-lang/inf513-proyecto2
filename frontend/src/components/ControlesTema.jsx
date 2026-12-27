import { useTema } from '../context/ThemeContext'

export default function ControlesTema() {
    const t = useTema()

    return (
        <div className="controles-tema" role="group" aria-label="Apariencia y accesibilidad">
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
            <button type="button" onClick={() => t.setContraste(!t.contraste)} aria-pressed={t.contraste}>
                Contraste {t.contraste ? 'alto: sí' : 'alto: no'}
            </button>
        </div>
    )
}