import { useState } from 'react'
import Pagos from './Pagos'
import PagosElectronicos from './PagosElectronicos'

export default function PagosPagina() {
    const [pestana, setPestana] = useState('caja')

    return (
        <div>
            <div className="pestanas" role="tablist" aria-label="Tipo de pagos">
                <button
                    type="button"
                    role="tab"
                    aria-selected={pestana === 'caja'}
                    className={pestana === 'caja' ? 'activa' : ''}
                    onClick={() => setPestana('caja')}
                >
                    Caja UAGRM (registro real)
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={pestana === 'electronico'}
                    className={pestana === 'electronico' ? 'activa' : ''}
                    onClick={() => setPestana('electronico')}
                >
                    Pagos electrónicos (simulación)
                </button>
            </div>

            {pestana === 'caja' ? <Pagos /> : <PagosElectronicos />}
        </div>
    )
}