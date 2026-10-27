import { useRef, useState, type ReactNode } from 'react'
import { ModalFormulario } from './ModalFormulario'
import { ConfirmDialog } from './ConfirmDialog'
import { Button } from './primitives/button'
export function OperacionModal({ titulo, resumen, children, ejecutar, alCerrar, alGuardar, etiqueta = 'Registrar', secundario, confirmar = true }: { titulo: string; resumen: string; children: ReactNode; ejecutar: (alternativo: boolean) => Promise<{ numero: string }>; alCerrar: () => void; alGuardar: (numero: string) => void; etiqueta?: string; secundario?: string; confirmar?: boolean }) {
  const [ocupado, setOcupado] = useState(false), [error, setError] = useState(''), [confirmacion, setConfirmacion] = useState<boolean | null>(null)
  const bloqueo = useRef(false)
  const guardar = async (alternativo: boolean) => {
    if (bloqueo.current) return
    bloqueo.current = true; setOcupado(true); setError('')
    try { const resultado = await ejecutar(alternativo); alGuardar(resultado.numero) } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo registrar.'); setConfirmacion(null) } finally { bloqueo.current = false; setOcupado(false) }
  }
  const solicitar = (alternativo: boolean) => { if (confirmar) setConfirmacion(alternativo); else void guardar(alternativo) }
  return <ModalFormulario titulo={titulo} descripcion={resumen} abierto amplio alCerrar={alCerrar} ocupado={ocupado}><form noValidate onSubmit={(e) => { e.preventDefault(); solicitar(false) }}><fieldset disabled={ocupado} className="space-y-5">{children}</fieldset>{error && <p className="field-error my-4" role="alert">{error}</p>}<div className="mt-5 flex flex-wrap justify-end gap-3 border-t pt-4"><Button type="button" variant="outline" disabled={ocupado} onClick={alCerrar}>Cancelar</Button>{secundario && <Button type="button" variant="outline" disabled={ocupado} onClick={() => solicitar(true)}>{secundario}</Button>}<Button type="submit" disabled={ocupado}>{ocupado ? 'Procesando…' : etiqueta}</Button></div></form><ConfirmDialog open={confirmacion !== null} title={`Confirmar: ${confirmacion ? secundario : etiqueta}`} description={resumen} busy={ocupado} onCancel={() => setConfirmacion(null)} onConfirm={() => { void guardar(confirmacion ?? false) }} /></ModalFormulario>
}
