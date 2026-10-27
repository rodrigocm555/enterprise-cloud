import { useState } from 'react'
import { CamposOrden, type DatosOrden } from '@/compartido/ui/CamposOrden'
import { OperacionModal } from '@/compartido/ui/OperacionModal'
import { hoyLima } from '@/compartido/utilidades/documentos'
import { guardarCotizacion } from '../servicio'
import type { Cotizacion } from '../tipos'
export function FormularioCotizacion({ actual, alCerrar, alGuardar }: { actual?: Cotizacion; alCerrar: () => void; alGuardar: (numero: string) => void }) {
  const [solicitudId] = useState(() => crypto.randomUUID())
  const [vigencia, setVigencia] = useState(actual?.vigencia ?? 15)
  const [d, cambiar] = useState<DatosOrden>(actual ? { ...actual, terceroId: actual.clienteId, fecha: actual.fecha.slice(0, 10), vencimiento: actual.vencimiento?.slice(0, 10) } : { sucursalId: '', almacenId: '', formaPagoId: '', terceroId: '', fecha: hoyLima(), moneda: 'PEN', descuento: '0', observaciones: '', lineas: [] })
  return <OperacionModal titulo={actual ? `Editar ${actual.numero}` : 'Nueva cotización'} resumen="Propuesta independiente; no reserva ni mueve existencias. Precios sin IGV." confirmar={false} etiqueta="Guardar borrador" ejecutar={() => guardarCotizacion({ ...d, solicitudId, clienteId: d.terceroId, confirmar: false, vigencia }, actual?.numero)} alCerrar={alCerrar} alGuardar={alGuardar}><div className="field"><label htmlFor="vigencia-cot">Vigencia en días</label><input id="vigencia-cot" type="number" min="1" value={vigencia} onChange={(e) => setVigencia(Number(e.target.value))} /></div><CamposOrden datos={d} cambiar={cambiar} venta /></OperacionModal>
}
