import { useState } from 'react'
import { CamposOrden, type DatosOrden } from '@/compartido/ui/CamposOrden'
import { OperacionModal } from '@/compartido/ui/OperacionModal'
import { hoyLima } from '@/compartido/utilidades/documentos'
import { crearOrdenCompra } from '../servicio'
export function NuevaOrdenCompra({ alCerrar, alGuardar }: { alCerrar: () => void; alGuardar: (numero: string) => void }) {
  const [solicitudId] = useState(() => crypto.randomUUID())
  const [d, setDatos] = useState<DatosOrden>({ sucursalId: '', almacenId: '', formaPagoId: '', terceroId: '', fecha: hoyLima(), moneda: 'PEN', descuento: '0', observaciones: '', lineas: [] })
  return <OperacionModal titulo="Nueva orden de compra" resumen={`Se registrará una OC pendiente con ${d.lineas.length} productos. El stock se actualizará al recibir. Precios sin IGV; descuento antes de impuestos.`} ejecutar={() => crearOrdenCompra({ ...d, solicitudId, proveedorId: d.terceroId })} alCerrar={alCerrar} alGuardar={alGuardar}><CamposOrden datos={d} cambiar={setDatos} /></OperacionModal>
}
