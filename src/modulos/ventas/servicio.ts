import { Decimal } from '@/compartido/utilidades/formato'
import { calcularLineas, decimal, fechaUTC, motivoValido } from '@/compartido/utilidades/documentos'
import { transaccion, type Transaccion } from '@/nucleo/transaccion'
import { solicitudAnterior } from '@/nucleo/documentos'
import { siguienteNumero } from '@/nucleo/almacenamiento/series'
import { completarLineas, contextoDocumento, maestroActivo } from '@/modulos/mantenimiento'
import { obtenerDisponible, registrarSalida, revertirMovimientos } from '@/modulos/inventario'
import { ordenes, comprobantes, cobranzas } from './repositorio'
import type { EntradaOrdenVenta, OrdenVenta, EntradaEmision, Comprobante, EntradaCobranza, Cobranza } from './tipos'
export const mediosCobranza = ['Efectivo', 'Transferencia', 'Yape/Plin', 'Depósito', 'Tarjeta', 'Cheque']
export const consultarOrdenesVenta = () => ordenes.todos()
export const consultarComprobantes = () => comprobantes.todos()
export const consultarCobranzas = () => cobranzas.todos()
export const consultarOrdenVenta = (numero: string) => ordenes.obtener(numero)
export const consultarComprobante = (numero: string) => comprobantes.obtener(numero)
export const consultarCobranza = (numero: string) => cobranzas.obtener(numero)
export async function consultarCredito(clienteId: string, tx?: Transaccion) {
  const cliente = await maestroActivo('clientes', clienteId)
  const deuda = (await comprobantes.todos(tx)).filter((r) => r.clienteId === clienteId && r.estado === 'EMITIDO').reduce((s, r) => s.plus(r.saldo), new Decimal(0))
  const limite = new Decimal(String(cliente.limiteCredito ?? '0'))
  return { limite: limite.toFixed(2), deuda: deuda.toFixed(2), disponible: Decimal.max(0, limite.minus(deuda)).toFixed(2) }
}
async function validarStock(orden: Pick<OrdenVenta, 'lineas' | 'almacenId'>, tx?: Transaccion) {
  for (const l of orden.lineas) {
    const disponible = await obtenerDisponible(l.productoId, orden.almacenId, tx)
    if (new Decimal(disponible).lt(l.cantidad)) throw new Error(`Stock insuficiente de ${l.nombre}. Disponible: ${disponible}; requerido: ${l.cantidad}. Registra la recepción en Compras o el ingreso en Inventario.`)
  }
}
export async function validarOrdenVenta(entrada: EntradaOrdenVenta) {
  if (!entrada.clienteId) throw new Error('Selecciona un cliente. Puedes crearlo con Crear nuevo en el selector.')
  const cliente = await maestroActivo('clientes', entrada.clienteId)
  const contexto = await contextoDocumento(entrada.almacenId, entrada.sucursalId, entrada.formaPagoId)
  const credito = new Decimal(String(contexto.pago.dias ?? '0')).gt(0)
  const generico = !!cliente.protegido || String(cliente.generico) === 'true' || cliente.nombre === 'CLIENTES VARIOS'
  if (generico && credito) throw new Error('CLIENTES VARIOS solo puede comprar al contado y con boleta. Elige Contado o registra un cliente comercial en Mantenimiento.')
  const fecha = fechaUTC(entrada.fecha)
  if (credito && (!entrada.vencimiento || fechaUTC(entrada.vencimiento) < fecha)) throw new Error('Selecciona un vencimiento igual o posterior a la fecha de la orden para el crédito.')
  const vendedor = entrada.vendedorId ? (await maestroActivo('vendedores', entrada.vendedorId)).nombre : 'Administrador'
  const importes = calcularLineas(await completarLineas(entrada.lineas), entrada.descuento)
  return { cliente, contexto, credito, generico, vendedor, importes }
}
export async function crearOrdenVenta(entrada: EntradaOrdenVenta, existente?: Transaccion): Promise<OrdenVenta> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await ordenes.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    const { cliente, contexto, credito, generico, vendedor, importes } = await validarOrdenVenta(entrada)
    if (entrada.confirmar) await validarStock({ lineas: importes.lineas, almacenId: entrada.almacenId }, tx)
    const orden: OrdenVenta = { ...entrada, ...importes, id: crypto.randomUUID(), numero: await siguienteNumero('OV01', tx), fecha: fechaUTC(entrada.fecha), vencimiento: credito ? fechaUTC(entrada.vencimiento!) : undefined, cliente: cliente.nombre, documentoCliente: String(cliente.documento ?? ''), tipoDocumentoCliente: String(cliente.tipoDocumento ?? ''), vendedor, generico, credito, almacen: contexto.almacen.nombre, formaPago: contexto.pago.nombre, estado: entrada.confirmar ? 'CONFIRMADA' : 'BORRADOR', huella: JSON.stringify(entrada) }
    await ordenes.guardar(orden, tx)
    return orden
  }, existente)
}
export async function confirmarOrdenVenta(numero: string) {
  return transaccion(async (tx) => {
    const orden = await ordenes.obtener(numero, tx)
    if (['CONFIRMADA', 'FACTURADA'].includes(orden.estado)) return orden
    if (orden.estado !== 'BORRADOR') throw new Error('No se puede confirmar una orden anulada.')
    await validarOrdenVenta(orden); await validarStock(orden, tx)
    orden.estado = 'CONFIRMADA'; await ordenes.guardar(orden, tx)
    return orden
  })
}
export async function emitirComprobante(entrada: EntradaEmision): Promise<Comprobante> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await comprobantes.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    const orden = await ordenes.obtener(entrada.ordenNumero, tx)
    if (orden.estado !== 'CONFIRMADA') throw new Error('Primero confirma la orden de venta. Una orden facturada no puede emitirse nuevamente.')
    if (orden.moneda !== 'PEN') throw new Error('La demo cobra y valoriza en PEN. Registra la orden en PEN antes de facturar; no hay tipo de cambio configurado.')
    const { cliente } = await validarOrdenVenta(orden)
    if (entrada.tipo === 'FACTURA' && (cliente.tipoDocumento !== 'RUC' || orden.tipoDocumentoCliente !== 'RUC' || !/^\d{11}$/.test(String(cliente.documento)))) throw new Error('La factura exige un cliente con RUC. Actualiza el cliente en Mantenimiento o emite una boleta.')
    if (orden.generico && (entrada.tipo !== 'BOLETA' || orden.credito)) throw new Error('CLIENTES VARIOS solo admite boleta al contado.')
    if (orden.credito) {
      const credito = await consultarCredito(orden.clienteId, tx)
      if (new Decimal(orden.total).gt(credito.disponible)) throw new Error(`La venta supera el límite de crédito. Disponible: S/ ${credito.disponible}; venta: S/ ${orden.total}. Cobra saldos en Ventas > Cobranzas o revisa el límite en Mantenimiento.`)
    }
    if (entrada.cobrarAhora && (orden.credito || new Decimal(orden.total).lte(0))) throw new Error('Facturar y cobrar requiere una venta al contado con total positivo.')
    const fecha = fechaUTC(entrada.fecha)
    if (fecha < orden.fecha) throw new Error('La emisión no puede ser anterior a la orden.')
    if (orden.credito && orden.vencimiento! < fecha) throw new Error('El vencimiento de la orden es anterior a la emisión. Crea una orden con vencimiento vigente.')
    await validarStock(orden, tx)
    const id = crypto.randomUUID(), numero = await siguienteNumero(entrada.tipo === 'FACTURA' ? 'F001' : 'B001', tx)
    const lineas: Comprobante['lineas'] = []
    for (const l of orden.lineas) {
      const movimiento = await registrarSalida({ documento: id, numero, operacion: 'SALIDA_VENTA', productoId: l.productoId, almacenId: orden.almacenId, cantidad: l.cantidad, fecha: entrada.fecha, tercero: orden.cliente }, tx)
      lineas.push({ ...l, costo: movimiento.costo, costoTotal: new Decimal(movimiento.valor).negated().toFixed(2) })
    }
    const comprobante: Comprobante = { id, numero, solicitudId: entrada.solicitudId, huella: JSON.stringify(entrada), ordenNumero: orden.numero, clienteId: orden.clienteId, cliente: orden.cliente, documentoCliente: orden.documentoCliente, vendedor: orden.vendedor, almacenId: orden.almacenId, almacen: orden.almacen, credito: orden.credito, tipo: entrada.tipo, fecha, vencimiento: orden.vencimiento ?? fecha, estado: 'EMITIDO', estadoPago: new Decimal(orden.total).isZero() ? 'PAGADO' : 'PENDIENTE', cobrado: '0.00', saldo: orden.total, base: orden.base, igv: orden.igv, descuento: orden.descuento, total: orden.total, lineas }
    orden.estado = 'FACTURADA'
    await comprobantes.guardar(comprobante, tx); await ordenes.guardar(orden, tx)
    if (entrada.cobrarAhora) await registrarCobranza({ solicitudId: `${entrada.solicitudId}:cobro`, comprobanteNumero: numero, importe: comprobante.total, medio: entrada.medio, operacion: entrada.operacion, fecha: entrada.fecha }, tx)
    return comprobantes.obtener(numero, tx)
  })
}
async function recalcular(comprobante: Comprobante, tx: Transaccion) {
  const cobrado = (await cobranzas.todos(tx)).filter((r) => r.comprobanteNumero === comprobante.numero && r.estado === 'VIGENTE').reduce((s, r) => s.plus(r.importe), new Decimal(0))
  comprobante.cobrado = cobrado.toFixed(2); comprobante.saldo = new Decimal(comprobante.total).minus(cobrado).toFixed(2)
  comprobante.estadoPago = new Decimal(comprobante.saldo).isZero() ? 'PAGADO' : cobrado.isZero() ? 'PENDIENTE' : 'PARCIAL'
  await comprobantes.guardar(comprobante, tx)
}
export async function registrarCobranza(entrada: EntradaCobranza, existente?: Transaccion): Promise<Cobranza> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await cobranzas.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    const comprobante = await comprobantes.obtener(entrada.comprobanteNumero, tx)
    if (comprobante.estado !== 'EMITIDO' || new Decimal(comprobante.saldo).lte(0)) throw new Error('Solo puedes cobrar un comprobante emitido con saldo pendiente.')
    const importe = decimal(entrada.importe, 'Importe de cobranza', 2)
    if (importe.lt('0.01') || importe.gt(comprobante.saldo)) throw new Error(`Ingresa un importe entre S/ 0.01 y el saldo S/ ${comprobante.saldo}.`)
    if (!mediosCobranza.includes(entrada.medio)) throw new Error('Selecciona un medio de pago válido.')
    const fecha = fechaUTC(entrada.fecha)
    if (fecha < comprobante.fecha) throw new Error('La cobranza no puede ser anterior al comprobante.')
    const cobranza: Cobranza = { ...entrada, fecha, importe: importe.toFixed(2), id: crypto.randomUUID(), numero: await siguienteNumero('CB01', tx), cliente: comprobante.cliente, estado: 'VIGENTE', huella: JSON.stringify(entrada) }
    await cobranzas.guardar(cobranza, tx); await recalcular(comprobante, tx)
    return cobranza
  }, existente)
}
export async function anularCobranza(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const cobranza = await cobranzas.obtener(numero, tx)
    if (cobranza.estado === 'ANULADA') return cobranza
    cobranza.estado = 'ANULADA'; cobranza.motivoAnulacion = motivo
    await cobranzas.guardar(cobranza, tx); await recalcular(await comprobantes.obtener(cobranza.comprobanteNumero, tx), tx)
    return cobranza
  })
}
export async function anularComprobante(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const comprobante = await comprobantes.obtener(numero, tx)
    if (comprobante.estado === 'ANULADO') return comprobante
    if ((await cobranzas.todos(tx)).some((r) => r.comprobanteNumero === numero && r.estado === 'VIGENTE')) throw new Error('Primero anula las cobranzas vigentes en Ventas > Cobranzas > Historial de cobros.')
    await revertirMovimientos(comprobante.id, motivo, tx)
    comprobante.estado = 'ANULADO'; comprobante.motivoAnulacion = motivo
    const orden = await ordenes.obtener(comprobante.ordenNumero, tx)
    orden.estado = 'CONFIRMADA'
    await comprobantes.guardar(comprobante, tx); await ordenes.guardar(orden, tx)
    return comprobante
  })
}
export async function anularOrdenVenta(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const orden = await ordenes.obtener(numero, tx)
    if (orden.estado === 'FACTURADA') throw new Error('Primero anula el comprobante de la orden de venta.')
    orden.estado = 'ANULADA'; orden.motivoAnulacion = motivo
    await ordenes.guardar(orden, tx)
    return orden
  })
}
