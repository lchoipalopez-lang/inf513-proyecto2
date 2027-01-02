export default function LogoClinica({ tamanio = 88, className = '' }) {
    return (
        <img
            src="/logo-odontologia.svg"
            alt="Logo Clínica Odontológica UAGRM FICH CAMIRI"
            width={tamanio}
            height={tamanio}
            className={className}
        />
    )
}
