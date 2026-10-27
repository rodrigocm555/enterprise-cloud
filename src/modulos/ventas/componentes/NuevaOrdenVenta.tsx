import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CamposOrden, type DatosOrden } from '@/compartido/ui/CamposOrden'
import { OperacionModal } from '@/compartido/ui/OperacionModal'
import { hoyLima } from '@/compartido/utilidades/documentos'
import { consultarExistencias } from '@/modulos/inventario'
import { crearOrdenVenta } from '../servicio'
export function NuevaOrdenVenta({ alCerrar, alGuardar }: { alCerrar: () => void; alGuardar: (numero: string) => void }) {
  const [solicitudId] = useState(() => crypto.randomUUID())
  const [d, setDatos] = useState<DatosOrden>({ sucursalId: '', almacenId: '', formaPagoId: '', terceroId: '', fecha: hoyLima(), moneda: 'PEN', descuento: '0', observaciones: '', lineas: [], vencimiento: '' })
  const stock = useQuery({ queryKey: ['inventario', 'existencias', 'selector-venta'], queryFn: consultarExistencias })
  const disponibles = Object.fromEntries((stock.data ?? []).filter((r) => r.almacenId === d.almacenId).map((r) => [r.productoId, r.cantidad]))
  return <OperacionModal titulo="Nueva orden de venta" resumen={`Se guardará una OV con ${d.lineas.length} productos. Confirmar valida disponibilidad; la salida de stock ocurre al emitir. Precios sin IGV.`} ejecutar={(borrador) => crearOrdenVenta({ ...d, solicitudId, clienteId: d.terceroId, confirmar: !borrador })} etiqueta="Guardar y confirmar" secundario="Guardar borrador" alCerrar={alCerrar} alGuardar={alGuardar}><CamposOrden datos={d} cambiar={setDatos} venta disponibles={disponibles} />{stock.error && <p role="alert" className="field-error">{stock.error.message}</p>}</OperacionModal>
}
