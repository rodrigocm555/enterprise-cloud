import { useState } from 'react'
import { OperacionModal } from './OperacionModal'
export function AnularModal({ numero, ejecutar, alCerrar, alGuardar }: { numero: string; ejecutar: (motivo: string) => Promise<{ numero: string }>; alCerrar: () => void; alGuardar: (numero: string) => void }) {
  const [motivo, setMotivo] = useState('')
  return <OperacionModal titulo={`Anular ${numero}`} resumen={`Se anulará ${numero} y se revertirán sus movimientos o saldos. Motivo: ${motivo || 'por indicar'}.`} ejecutar={() => ejecutar(motivo)} alCerrar={alCerrar} alGuardar={alGuardar} etiqueta="Anular documento"><div className="field"><label htmlFor="motivo-anulacion">Motivo de anulación</label><textarea id="motivo-anulacion" value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={3} required /></div></OperacionModal>
}
