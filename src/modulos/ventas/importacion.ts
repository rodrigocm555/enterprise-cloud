import { agruparFilas, cabeceraComun } from '@/compartido/importar-exportar/documentos'
import type { FilaArchivo } from '@/compartido/importar-exportar'
import { resolverMaestro } from '@/modulos/mantenimiento'
import { fechaUTC } from '@/compartido/utilidades/documentos'
import { validarOrdenVenta } from './servicio'
import type { EntradaOrdenVenta } from './tipos'
export function prepararImportacionVentas(filas: FilaArchivo[]) {
  return agruparFilas(filas, async (grupo): Promise<EntradaOrdenVenta> => {
    const d = cabeceraComun(grupo, ['fecha', 'documento', 'almacen', 'formaPago'])
    const cliente = await resolverMaestro('clientes', d.documento, 'documento')
    const almacen = await resolverMaestro('almacenes', d.almacen)
    const pago = await resolverMaestro('formas-pago', d.formaPago)
    const fecha = new Date(fechaUTC(d.fecha)); fecha.setUTCDate(fecha.getUTCDate() + Number(pago.dias ?? '0'))
    const lineas = await Promise.all(grupo.map(async (f) => ({ productoId: (await resolverMaestro('productos', f.datos.sku, 'sku')).id, cantidad: f.datos.cantidad, precio: f.datos.precio })))
    const entrada: EntradaOrdenVenta = { solicitudId: crypto.randomUUID(), referencia: d.referencia, clienteId: cliente.id, almacenId: almacen.id, sucursalId: String(almacen.sucursalId), formaPagoId: pago.id, fecha: d.fecha, vencimiento: fecha.toISOString().slice(0, 10), moneda: 'PEN', descuento: '0', observaciones: 'Importada', lineas, confirmar: true }
    await validarOrdenVenta(entrada)
    return entrada
  })
}
