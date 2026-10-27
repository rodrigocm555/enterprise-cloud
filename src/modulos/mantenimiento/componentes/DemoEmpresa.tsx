import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/compartido/ui/primitives/button'
import { ConfirmDialog } from '@/compartido/ui/ConfirmDialog'
import { restablecerDemo } from '@/nucleo/almacenamiento'
import type { ProgresoDemo } from '@/nucleo/datos-iniciales/generador'
export function DemoEmpresa() {
  const consultas = useQueryClient(), bloqueo = useRef(false)
  const [cantidad, setCantidad] = useState<50 | 150 | 300>(150), [ocupado, setOcupado] = useState(false), [confirmar, setConfirmar] = useState<'cargar' | 'restablecer' | null>(null), [progreso, setProgreso] = useState<ProgresoDemo | null>(null), [error, setError] = useState('')
  const ejecutar = async () => {
    if (bloqueo.current) return
    const accion = confirmar
    bloqueo.current = true; setOcupado(true); setError(''); setConfirmar(null)
    try {
      if (accion === 'restablecer') { await restablecerDemo(); consultas.clear(); window.location.reload() }
      else { const { cargarDatosEjemplo } = await import('@/nucleo/datos-iniciales/generador'); await cargarDatosEjemplo(cantidad, setProgreso) }
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la carga. Los registros ya guardados se conservan.') } finally { bloqueo.current = false; setOcupado(false); setConfirmar(null) }
  }
  return <section className="card space-y-4 p-5"><h3 className="text-lg font-semibold">Demo</h3><p className="text-sm text-muted">Carga voluntaria en una demo vacía. Semilla fija, maestros ficticios y documentos con stock coherente. Mantén esta pantalla abierta durante la carga.</p><div className="flex flex-wrap items-center gap-3"><label htmlFor="volumen-demo">Ventas</label><select id="volumen-demo" className="w-28" disabled={ocupado} value={cantidad} onChange={(e) => setCantidad(Number(e.target.value) as 50 | 150 | 300)}>{[50, 150, 300].map((n) => <option key={n}>{n}</option>)}</select><Button disabled={ocupado} onClick={() => setConfirmar('cargar')}>Cargar datos de ejemplo</Button><Button disabled={ocupado} variant="outline" onClick={() => setConfirmar('restablecer')}>Restablecer demo</Button></div>{progreso && <div role="status" aria-live="polite"><progress className="w-full accent-primary" max={progreso.total} value={progreso.completadas} /><p>{progreso.mensaje}</p>{progreso.aviso && <p className="text-danger">{progreso.aviso}</p>}</div>}{error && <p role="alert" className="field-error">{error}</p>}<ConfirmDialog open={confirmar !== null} title={confirmar === 'restablecer' ? 'Restablecer demo' : `Cargar ${cantidad} ventas de ejemplo`} description={confirmar === 'restablecer' ? 'Se borrarán todos los maestros comerciales y documentos de esta demo. Se conservarán solo los valores iniciales mínimos.' : 'Se crearán clientes, proveedores, productos, compras recibidas y ventas facturadas con cobros y saldos vencidos.'} busy={ocupado} onCancel={() => setConfirmar(null)} onConfirm={() => void ejecutar()} /></section>
}
