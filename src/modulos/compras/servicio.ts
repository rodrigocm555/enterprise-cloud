import { Decimal } from '@/compartido/utilidades/formato'
import { calcularLineas, decimal, fechaUTC, motivoValido } from '@/compartido/utilidades/documentos'
import { transaccion } from '@/nucleo/transaccion'
import { solicitudAnterior } from '@/nucleo/documentos'
import { siguienteNumero } from '@/nucleo/almacenamiento/series'
import { completarLineas, contextoDocumento, maestroActivo } from '@/modulos/mantenimiento'
import { registrarEntrada, revertirMovimientos } from '@/modulos/inventario'
import { ordenes, recepciones } from './repositorio'
import type { EntradaOrdenCompra, EntradaRecepcion, OrdenCompra, Recepcion } from './tipos'

export const consultarOrdenesCompra = () => ordenes.todos()
export const consultarRecepciones = () => recepciones.todos()
export const consultarOrdenCompra = (numero: string) => ordenes.obtener(numero)
export const consultarRecepcion = (numero: string) => recepciones.obtener(numero)
export async function validarOrdenCompra(entrada: EntradaOrdenCompra) {
  if (!entrada.proveedorId) throw new Error('Selecciona un proveedor. Puedes crearlo en Mantenimiento o desde el selector.')
  const proveedor = await maestroActivo('proveedores', entrada.proveedorId)
  const contexto = await contextoDocumento(entrada.almacenId, entrada.sucursalId, entrada.formaPagoId)
  fechaUTC(entrada.fecha)
  const importes = calcularLineas(await completarLineas(entrada.lineas), entrada.descuento)
  return { proveedor, contexto, importes }
}
export async function crearOrdenCompra(entrada: EntradaOrdenCompra): Promise<OrdenCompra> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await ordenes.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    const { proveedor, contexto, importes } = await validarOrdenCompra(entrada)
    const orden: OrdenCompra = { ...entrada, ...importes, id: crypto.randomUUID(), numero: await siguienteNumero('OC01', tx), fecha: fechaUTC(entrada.fecha), proveedor: proveedor.nombre, documentoProveedor: String(proveedor.documento ?? ''), almacen: contexto.almacen.nombre, formaPago: contexto.pago.nombre, estado: 'PENDIENTE', lineas: importes.lineas.map((l) => ({ ...l, recibida: '0' })), huella: JSON.stringify(entrada) }
    await ordenes.guardar(orden, tx)
    return orden
  })
}
function estadoOrden(orden: OrdenCompra): OrdenCompra['estado'] {
  return orden.lineas.every((l) => new Decimal(l.recibida).eq(l.cantidad)) ? 'RECIBIDA' : orden.lineas.some((l) => new Decimal(l.recibida).gt(0)) ? 'RECIBIDA_PARCIAL' : 'PENDIENTE'
}
export async function recibirOrden(entrada: EntradaRecepcion): Promise<Recepcion> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await recepciones.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    const orden = await ordenes.obtener(entrada.ordenNumero, tx)
    if (!['PENDIENTE', 'RECIBIDA_PARCIAL'].includes(orden.estado)) throw new Error('Recibe una orden pendiente o recibida parcialmente desde Compras > Órdenes de compra.')
    if (orden.moneda !== 'PEN') throw new Error('La demo valoriza en PEN. Crea la orden en PEN antes de recibir; no hay tipo de cambio configurado.')
    if (entrada.almacenId !== orden.almacenId) throw new Error('La recepción debe usar el almacén destino de la orden.')
    await maestroActivo('proveedores', orden.proveedorId)
    const almacen = await maestroActivo('almacenes', entrada.almacenId)
    const positivas = entrada.lineas.filter((l) => !decimal(l.cantidad, 'Cantidad a recibir', 3, true).isZero())
    if (!positivas.length) throw new Error('Ingresa al menos una cantidad a recibir mayor que cero.')
    if (new Set(positivas.map((l) => l.productoId)).size !== positivas.length) throw new Error('La recepción contiene productos repetidos.')
    const id = crypto.randomUUID(), numero = await siguienteNumero('RC01', tx)
    const lineas: Recepcion['lineas'] = []
    for (const pedido of positivas) {
      const linea = orden.lineas.find((l) => l.productoId === pedido.productoId)
      if (!linea) throw new Error('El producto no pertenece a la orden de compra.')
      const cantidad = decimal(pedido.cantidad, 'Cantidad a recibir')
      const pendiente = new Decimal(linea.cantidad).minus(linea.recibida)
      if (cantidad.gt(pendiente)) throw new Error(`${linea.nombre}: solo quedan ${pendiente.toFixed()} unidades por recibir.`)
      const costo = new Decimal(linea.base).div(linea.cantidad).toFixed(4)
      await registrarEntrada({ documento: id, numero, productoId: linea.productoId, almacenId: entrada.almacenId, cantidad: cantidad.toFixed(), costo, operacion: 'ENTRADA_COMPRA', fecha: entrada.fecha, tercero: orden.proveedor }, tx)
      linea.recibida = new Decimal(linea.recibida).plus(cantidad).toFixed()
      lineas.push({ productoId: linea.productoId, nombre: linea.nombre, cantidad: cantidad.toFixed(), costo })
    }
    orden.estado = estadoOrden(orden)
    const recepcion: Recepcion = { ...entrada, fecha: fechaUTC(entrada.fecha), id, numero, proveedor: orden.proveedor, almacen: almacen.nombre, estado: 'REGISTRADA', lineas, huella: JSON.stringify(entrada) }
    await ordenes.guardar(orden, tx)
    await recepciones.guardar(recepcion, tx)
    return recepcion
  })
}
export async function anularRecepcion(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const recepcion = await recepciones.obtener(numero, tx)
    if (recepcion.estado === 'ANULADA') return recepcion
    const orden = await ordenes.obtener(recepcion.ordenNumero, tx)
    await revertirMovimientos(recepcion.id, motivo, tx)
    orden.lineas = orden.lineas.map((l) => ({ ...l, recibida: new Decimal(l.recibida).minus(recepcion.lineas.find((r) => r.productoId === l.productoId)?.cantidad ?? '0').toFixed() }))
    orden.estado = estadoOrden(orden)
    recepcion.estado = 'ANULADA'; recepcion.motivoAnulacion = motivo
    await ordenes.guardar(orden, tx); await recepciones.guardar(recepcion, tx)
    return recepcion
  })
}
export async function anularOrdenCompra(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const orden = await ordenes.obtener(numero, tx)
    if (orden.estado === 'ANULADA') return orden
    if (orden.estado !== 'PENDIENTE') throw new Error('Primero anula las recepciones vigentes de la orden.')
    orden.estado = 'ANULADA'; orden.motivoAnulacion = motivo
    await ordenes.guardar(orden, tx)
    return orden
  })
}
