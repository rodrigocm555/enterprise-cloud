import { Decimal } from '@/compartido/utilidades/formato'
import { decimal, fechaUTC, motivoValido } from '@/compartido/utilidades/documentos'
import { transaccion, type Transaccion } from '@/nucleo/transaccion'
import { solicitudAnterior } from '@/nucleo/documentos'
import { siguienteNumero } from '@/nucleo/almacenamiento/series'
import { maestroActivo, todosCatalogo } from '@/modulos/mantenimiento'
import { documentos, existencias, movimientos } from './repositorio'
import type { DocumentoInventario, EntradaAjuste, EntradaMovimiento, MovimientoInventario } from './tipos'

export const consultarExistencias = () => existencias()
export const consultarKardex = () => movimientos()
export const consultarDocumentosInventario = () => documentos.todos()
export const consultarDocumentoInventario = (numero: string) => documentos.obtener(numero)
export async function obtenerDisponible(productoId: string, almacenId: string, tx?: Transaccion): Promise<string> {
  return (await existencias(tx)).find((r) => r.productoId === productoId && r.almacenId === almacenId)?.cantidad ?? '0'
}
async function mover(entrada: EntradaMovimiento, salida: boolean, tx: Transaccion, original?: MovimientoInventario): Promise<MovimientoInventario> {
  const todos = await movimientos(tx)
  const repetido = todos.find((r) => original ? r.originalId === original.id : !r.originalId && r.documento === entrada.documento && r.productoId === entrada.productoId && r.almacenId === entrada.almacenId && r.operacion === entrada.operacion)
  if (repetido) {
    if (!new Decimal(repetido.cantidad).abs().eq(entrada.cantidad)) throw new Error('El documento ya tiene otro movimiento para este producto.')
    return repetido
  }
  const producto = original ? (await todosCatalogo('productos')).find((r) => r.id === entrada.productoId) : await maestroActivo('productos', entrada.productoId)
  const almacen = original ? (await todosCatalogo('almacenes')).find((r) => r.id === entrada.almacenId) : await maestroActivo('almacenes', entrada.almacenId)
  if (!producto || !almacen) throw new Error('No se encuentra el producto o almacén del documento.')
  const cantidad = decimal(entrada.cantidad, 'Cantidad').mul(salida ? -1 : 1)
  const stocks = await existencias(tx)
  const stock = stocks.find((r) => r.productoId === entrada.productoId && r.almacenId === entrada.almacenId) ?? { id: crypto.randomUUID(), productoId: entrada.productoId, almacenId: entrada.almacenId, cantidad: '0', costoPromedio: '0', valor: '0' }
  const saldo = new Decimal(stock.cantidad).plus(cantidad)
  if (saldo.lt(0)) throw new Error(`Stock insuficiente de ${producto.nombre} en ${almacen.nombre}. Disponible: ${stock.cantidad}; requerido: ${cantidad.abs().toFixed()}. Resuelve el ingreso o la devolución en Inventario / Compras.`)
  const costo = original ? new Decimal(original.costo) : salida ? new Decimal(stock.costoPromedio) : entrada.operacion === 'TRANSFERENCIA_ENTRADA' ? new Decimal(entrada.costo ?? '0') : decimal(entrada.costo ?? '', 'Costo', 4, true)
  if (!costo.isFinite()) throw new Error('Costo inválido.')
  let valor = original ? new Decimal(original.valor).negated() : cantidad.mul(costo).toDecimalPlaces(2)
  let saldoValor = new Decimal(stock.valor).plus(valor)
  if (saldo.isZero()) { saldoValor = new Decimal(0); valor = new Decimal(stock.valor).negated() }
  const promedio = saldo.isZero() ? new Decimal(0) : cantidad.gt(0) || original ? saldoValor.div(saldo).toDecimalPlaces(4) : new Decimal(stock.costoPromedio)
  if (saldo.gt('99999999999.999') || saldoValor.abs().gt('999999999999.99') || promedio.abs().gt('9999999999.9999')) throw new Error('La operación supera el rango permitido de cantidades o importes.')
  const movimiento: MovimientoInventario = { id: crypto.randomUUID(), ...entrada, tercero: entrada.tercero ?? '', producto: producto.nombre, almacen: almacen.nombre, fecha: fechaUTC(entrada.fecha), cantidad: cantidad.toFixed(), costo: costo.toFixed(4), valor: valor.toFixed(2), saldo: saldo.toFixed(), saldoValor: saldoValor.toFixed(2), ...(original ? { originalId: original.id } : {}) }
  tx.escribir('inventario', 'existencias', [...stocks.filter((r) => r.id !== stock.id), { ...stock, cantidad: saldo.toFixed(), costoPromedio: promedio.toFixed(4), valor: saldoValor.toFixed(2) }])
  tx.escribir('inventario', 'movimientos', [...todos, movimiento])
  return movimiento
}
export const registrarEntrada = (entrada: EntradaMovimiento, tx?: Transaccion) => transaccion((t) => mover(entrada, false, t), tx)
export const registrarSalida = (entrada: EntradaMovimiento, tx?: Transaccion) => transaccion((t) => mover(entrada, true, t), tx)
export async function revertirMovimientos(documento: string, motivo: string, tx?: Transaccion): Promise<void> {
  motivoValido(motivo)
  return transaccion(async (t) => {
    const originales = (await movimientos(t)).filter((r) => r.documento === documento && !r.originalId).reverse()
    for (const r of originales) await mover({ ...r, cantidad: new Decimal(r.cantidad).abs().toFixed(), fecha: new Date().toISOString(), motivo }, new Decimal(r.cantidad).gt(0), t, r)
  }, tx)
}
export async function registrarAjuste(entrada: EntradaAjuste): Promise<DocumentoInventario> {
  return transaccion(async (tx) => {
    const anterior = solicitudAnterior(await documentos.todos(tx), entrada.solicitudId, entrada)
    if (anterior) return anterior
    motivoValido(entrada.motivo)
    if (!entrada.lineas.length) throw new Error('Agrega al menos un producto.')
    if (new Set(entrada.lineas.map((l) => l.productoId)).size !== entrada.lineas.length) throw new Error('Consolida los productos repetidos.')
    if (entrada.tipo === 'TRANSFERENCIA' && (!entrada.destinoId || entrada.destinoId === entrada.almacenId)) throw new Error('Selecciona un almacén destino diferente del origen.')
    const id = crypto.randomUUID(), numero = await siguienteNumero(entrada.tipo === 'TRANSFERENCIA' ? 'TR01' : 'AJ01', tx)
    for (const l of entrada.lineas) {
      const datos = { ...l, almacenId: entrada.almacenId, documento: id, numero, fecha: entrada.fecha, operacion: entrada.tipo, motivo: entrada.motivo }
      if (entrada.tipo === 'ENTRADA') await registrarEntrada(datos, tx)
      else {
        const salida = await registrarSalida(datos, tx)
        if (entrada.tipo === 'TRANSFERENCIA') await registrarEntrada({ ...datos, almacenId: entrada.destinoId!, costo: salida.costo, operacion: 'TRANSFERENCIA_ENTRADA' }, tx)
      }
    }
    const almacen = await maestroActivo('almacenes', entrada.almacenId)
    const destino = entrada.tipo === 'TRANSFERENCIA' ? (await maestroActivo('almacenes', entrada.destinoId!)).nombre : ''
    const lineas = await Promise.all(entrada.lineas.map(async (l) => ({ ...l, nombre: (await maestroActivo('productos', l.productoId)).nombre })))
    const documento: DocumentoInventario = { ...entrada, lineas, almacen: almacen.nombre, destino, fecha: fechaUTC(entrada.fecha), id, numero, estado: 'REGISTRADO', huella: JSON.stringify(entrada) }
    await documentos.guardar(documento, tx)
    return documento
  })
}
export async function anularDocumentoInventario(numero: string, motivo: string) {
  return transaccion(async (tx) => {
    motivoValido(motivo)
    const d = await documentos.obtener(numero, tx)
    if (d.estado === 'ANULADO') return d
    await revertirMovimientos(d.id, motivo, tx)
    const anulado = { ...d, estado: 'ANULADO' as const, motivoAnulacion: motivo }
    await documentos.guardar(anulado, tx)
    return anulado
  })
}
export async function consultarStock() {
  const [productos, almacenes, stocks] = await Promise.all([todosCatalogo('productos'), todosCatalogo('almacenes'), existencias()])
  return productos.map((p) => {
    const filas = stocks.filter((r) => r.productoId === p.id)
    const total = filas.reduce((s, r) => s.plus(r.cantidad), new Decimal(0))
    return { id: p.id, sku: String(p.sku ?? p.codigo), producto: p.nombre, minimo: String(p.stockMinimo ?? '0'), total: total.toFixed(), valor: filas.reduce((s, r) => s.plus(r.valor), new Decimal(0)).toFixed(2), estado: total.lt(String(p.stockMinimo ?? '0')) ? 'Stock bajo' : 'Disponible', almacenes: Object.fromEntries(almacenes.map((a) => [a.id, filas.find((r) => r.almacenId === a.id)?.cantidad ?? '0'])) }
  })
}
