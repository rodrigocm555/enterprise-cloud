import { Decimal } from './formato'
export function decimal(valor: string, etiqueta: string, escala = 3, permiteCero = false): Decimal {
  let n: Decimal
  try { n = new Decimal(valor) } catch { throw new Error(`${etiqueta}: ingresa un número válido.`) }
  if (!n.isFinite() || n.isNegative() || (!permiteCero && n.isZero()) || n.decimalPlaces() > escala || n.gt('99999999999.999')) throw new Error(`${etiqueta}: ingresa un valor ${permiteCero ? 'no negativo' : 'positivo'} de hasta ${escala} decimales.`)
  return n
}
export function motivoValido(motivo: string): string {
  if (motivo.trim().length < 3) throw new Error('Escribe un motivo de al menos 3 caracteres.')
  return motivo.trim()
}
export function hoyLima(): string { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) }
export function fechaUTC(fecha: string): string {
  const dia = fecha.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Number.isFinite(new Date(`${dia}T05:00:00.000Z`).getTime()) || new Date(`${dia}T05:00:00.000Z`).toISOString().slice(0, 10) !== dia) throw new Error('Ingresa una fecha válida.')
  return `${dia}T05:00:00.000Z`
}
export interface LineaEntrada { productoId: string; cantidad: string; precio: string }
export interface LineaDocumento extends LineaEntrada { nombre: string; sku: string; tasa: string; base: string; igv: string; total: string; descuento: string }
export interface Importes { base: string; igv: string; total: string; descuento: string }
export function calcularLineas(lineas: (LineaEntrada & { nombre: string; sku: string; tasa: string })[], descuento: string): { lineas: LineaDocumento[] } & Importes {
  if (!lineas.length) throw new Error('Agrega al menos un producto a la orden.')
  if (new Set(lineas.map((l) => l.productoId)).size !== lineas.length) throw new Error('El producto está repetido; consolida su cantidad en una línea.')
  const brutos = lineas.map((l) => decimal(l.cantidad, l.nombre).mul(decimal(l.precio, 'Precio / costo', 4, true)).toDecimalPlaces(2))
  const bruto = Decimal.sum(...brutos)
  const rebaja = decimal(descuento, 'Descuento', 2, true)
  if (rebaja.gt(bruto)) throw new Error('El descuento no puede superar el importe antes del IGV.')
  let asignado = new Decimal(0)
  let acumulado = new Decimal(0)
  const calculadas = lineas.map((l, i) => {
    acumulado = acumulado.plus(brutos[i])
    const hastaAqui = i === lineas.length - 1 ? rebaja : bruto.isZero() ? new Decimal(0) : rebaja.mul(acumulado).div(bruto).toDecimalPlaces(2)
    const desc = hastaAqui.minus(asignado)
    asignado = asignado.plus(desc)
    const base = brutos[i].minus(desc).toDecimalPlaces(2)
    const igv = base.mul(l.tasa).div(100).toDecimalPlaces(2)
    return { ...l, cantidad: new Decimal(l.cantidad).toFixed(), precio: new Decimal(l.precio).toFixed(), descuento: desc.toFixed(2), base: base.toFixed(2), igv: igv.toFixed(2), total: base.plus(igv).toFixed(2) }
  })
  const sumar = (campo: 'base' | 'igv' | 'total') => Decimal.sum(...calculadas.map((l) => l[campo])).toFixed(2)
  return { lineas: calculadas, base: sumar('base'), igv: sumar('igv'), total: sumar('total'), descuento: rebaja.toFixed(2) }
}
