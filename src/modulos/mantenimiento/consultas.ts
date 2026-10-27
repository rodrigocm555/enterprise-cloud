import { todosCatalogo } from './servicio'
import type { LineaEntrada } from '@/compartido/utilidades/documentos'
export async function maestroActivo(catalogo: string, id: string) {
  const item = (await todosCatalogo(catalogo)).find((r) => r.id === id && r.activo)
  if (!item) throw new Error(`Selecciona un registro activo de ${catalogo}. Regístralo en Mantenimiento.`)
  return item
}
export async function contextoDocumento(almacenId: string, sucursalId: string, formaPagoId: string) {
  const almacen = await maestroActivo('almacenes', almacenId)
  const sucursal = await maestroActivo('sucursales', sucursalId)
  const pago = await maestroActivo('formas-pago', formaPagoId)
  if (almacen.sucursalId !== sucursal.id) throw new Error('El almacén debe pertenecer a la sucursal seleccionada.')
  return { almacen, sucursal, pago }
}
export async function completarLineas(lineas: LineaEntrada[]) {
  return Promise.all(lineas.map(async (l) => {
    const p = await maestroActivo('productos', l.productoId)
    const impuesto = await maestroActivo('impuestos', String(p.impuestoId))
    return { ...l, nombre: p.nombre, sku: String(p.sku ?? p.codigo), tasa: String(impuesto.tasa ?? '18') }
  }))
}
