import { agruparFilas, cabeceraComun } from '@/compartido/importar-exportar/documentos'
import type { FilaArchivo } from '@/compartido/importar-exportar'
import { resolverMaestro } from '@/modulos/mantenimiento'
import { validarOrdenCompra } from './servicio'
import type { EntradaOrdenCompra } from './tipos'
export function prepararImportacionCompras(filas: FilaArchivo[]) {
  return agruparFilas(filas, async (grupo): Promise<EntradaOrdenCompra> => {
    const d = cabeceraComun(grupo, ['fecha', 'ruc', 'almacen', 'formaPago'])
    const proveedor = await resolverMaestro('proveedores', d.ruc, 'documento')
    const almacen = await resolverMaestro('almacenes', d.almacen)
    const pago = await resolverMaestro('formas-pago', d.formaPago)
    const lineas = await Promise.all(grupo.map(async (f) => ({ productoId: (await resolverMaestro('productos', f.datos.sku, 'sku')).id, cantidad: f.datos.cantidad, precio: f.datos.costo })))
    const entrada: EntradaOrdenCompra = { solicitudId: crypto.randomUUID(), referencia: d.referencia, proveedorId: proveedor.id, almacenId: almacen.id, sucursalId: String(almacen.sucursalId), formaPagoId: pago.id, fecha: d.fecha, moneda: 'PEN', descuento: '0', observaciones: 'Importada', lineas }
    await validarOrdenCompra(entrada)
    return entrada
  })
}
