export default function Barras({ datos, color = 'primario', vacio = 'Sin datos todavía.', formato }) {
    if (!datos.length || datos.every((d) => d.valor === 0 && !formato)) {
        return <p className="sub">{vacio}</p>
    }
    const max = Math.max(1, ...datos.map((d) => d.valor))

    return (
        <ul className="barras">
            {datos.map((d) => (
                <li key={d.etiqueta}>
                    <span className="etq">{d.etiqueta}</span>
                    <span className="pista" aria-hidden="true">
                        <span className={`relleno ${color}`} style={{ width: `${(d.valor / max) * 100}%` }} />
                    </span>
                    <strong>{formato ? formato(d.valor) : d.valor}</strong>
                </li>
            ))}
        </ul>
    )
}