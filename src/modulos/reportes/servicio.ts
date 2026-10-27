import { Decimal } from '@/compartido/utilidades/formato'
import { fechaUTC, hoyLima } from '@/compartido/utilidades/documentos'
import { consultarFuentesReportes, type FuentesReportes } from './repositorio'
import type { ColumnaReporte, FilaReporte, FiltrosReporte, ReporteId, ResultadoReporte } from './tipos'
const texto = (clave: string, titulo: string): ColumnaReporte => ({ clave, titulo })
const dinero = (clave: string, titulo: string, total = true): ColumnaReporte => ({ clave, titulo, numero: true, dinero: true, total })
const numero = (clave: string, titulo: string, total = true): ColumnaReporte => ({ clave, titulo, numero: true, total })
export function tramoAntiguedad(dias: number) { return dias <= 0 ? 'Por vencer' : dias <= 30 ? '1-30' : dias <= 60 ? '31-60' : dias <= 90 ? '61-90' : 'Más de 90' }
export function calcularReporte(id: ReporteId, f: FiltrosReporte, datos: FuentesReportes, hoy = hoyLima()): ResultadoReporte {
  fechaUTC(f.desde); fechaUTC(f.hasta)
  if (f.desde > f.hasta) throw new Error('Desde no puede ser posterior a Hasta.')
  const periodo = (fecha: string) => fecha.slice(0, 10) >= f.desde && fecha.slice(0, 10) <= f.hasta
  const ventas = datos.ventas.filter((v) => v.estado === 'EMITIDO' && periodo(v.fecha) && (!f.clienteId || v.clienteId === f.clienteId) && (!f.almacenId || v.almacenId === f.almacenId))
  let filas: FilaReporte[] = [], columnas: ColumnaReporte[] = []
  if (id === 'ventas-periodo') {
    columnas = [texto('fecha', 'Fecha'), texto('numero', 'Comprobante'), texto('cliente', 'Cliente'), texto('estadoPago', 'Cobro'), dinero('base', 'Base neta'), dinero('igv', 'IGV'), dinero('total', 'Total')]
    filas = ventas.map((v) => ({ id: v.id, fecha: v.fecha.slice(0, 10), numero: v.numero, cliente: v.cliente, estadoPago: v.estadoPago, base: v.base, igv: v.igv, total: v.total }))
  } else if (id === 'ventas-cliente') {
    columnas = [texto('cliente', 'Cliente'), numero('comprobantes', 'Comprobantes'), dinero('total', 'Total'), dinero('ticket', 'Ticket promedio', false), texto('ultima', 'Última compra')]
    const grupos = new Map<string, FilaReporte>()
    for (const v of ventas) {
      const g = grupos.get(v.clienteId) ?? { id: v.clienteId, cliente: v.cliente, comprobantes: '0', total: '0', ticket: '0', ultima: '' }
      g.comprobantes = new Decimal(g.comprobantes).plus(1).toFixed(); g.total = new Decimal(g.total).plus(v.total).toFixed(2)
      g.ticket = new Decimal(g.total).div(g.comprobantes).toFixed(2); g.ultima = [g.ultima, v.fecha.slice(0, 10)].sort().at(-1)!
      grupos.set(v.clienteId, g)
    }
    filas = [...grupos.values()]
  } else if (id === 'ventas-producto') {
    columnas = [texto('producto', 'Producto'), texto('categoria', 'Categoría'), numero('cantidad', 'Unidades'), dinero('base', 'Ventas sin IGV'), dinero('costo', 'Costo de salida'), dinero('margen', 'Margen')]
    const grupos = new Map<string, FilaReporte>()
    for (const v of ventas) for (const l of v.lineas) {
      if (f.productoId && l.productoId !== f.productoId) continue
      const p = datos.productos.find((p) => p.id === l.productoId)
      const g = grupos.get(l.productoId) ?? { id: l.productoId, producto: l.nombre, categoria: datos.categorias.find((c) => c.id === p?.categoriaId)?.nombre ?? '—', cantidad: '0', base: '0', costo: '0', margen: '0' }
      g.cantidad = new Decimal(g.cantidad).plus(l.cantidad).toFixed(); g.base = new Decimal(g.base).plus(l.base).toFixed(2)
      g.costo = new Decimal(g.costo).plus(l.costoTotal).toFixed(2); g.margen = new Decimal(g.base).minus(g.costo).toFixed(2)
      grupos.set(l.productoId, g)
    }
    filas = [...grupos.values()]
  } else if (id === 'cuentas-cobrar') {
    columnas = [texto('numero', 'Comprobante'), texto('cliente', 'Cliente'), texto('fecha', 'Emisión'), texto('vencimiento', 'Vencimiento'), numero('dias', 'Días atraso', false), texto('tramo', 'Tramo'), dinero('total', 'Total'), dinero('saldo', 'Saldo actual')]
    filas = ventas.filter((v) => new Decimal(v.saldo).gt(0)).map((v) => {
      const dias = Math.floor((new Date(fechaUTC(hoy)).getTime() - new Date(fechaUTC(v.vencimiento)).getTime()) / 86400000)
      return { id: v.id, numero: v.numero, cliente: v.cliente, fecha: v.fecha.slice(0, 10), vencimiento: v.vencimiento.slice(0, 10), dias: String(Math.max(0, dias)), tramo: tramoAntiguedad(dias), total: v.total, saldo: v.saldo }
    })
  } else if (id === 'stock-valorizado') {
    columnas = [texto('producto', 'Producto'), texto('almacen', 'Almacén'), numero('cantidad', 'Cantidad'), dinero('costo', 'Costo promedio', false), dinero('valor', 'Valor')]
    const grupos = new Map<string, FilaReporte>()
    for (const m of datos.movimientos.filter((m) => m.fecha.slice(0, 10) <= f.hasta && (!f.almacenId || f.almacenId === m.almacenId) && (!f.productoId || f.productoId === m.productoId))) {
      const clave = `${m.productoId}:${m.almacenId}`
      const g = grupos.get(clave) ?? { id: clave, producto: m.producto, almacen: m.almacen, cantidad: '0', costo: '0', valor: '0' }
      g.cantidad = new Decimal(g.cantidad).plus(m.cantidad).toFixed(); g.valor = new Decimal(g.valor).plus(m.valor).toFixed(2)
      g.costo = new Decimal(g.cantidad).isZero() ? '0.0000' : new Decimal(g.valor).div(g.cantidad).toFixed(4)
      grupos.set(clave, g)
    }
    filas = [...grupos.values()].filter((r) => !new Decimal(r.cantidad).isZero() || !new Decimal(r.valor).isZero())
  } else {
    columnas = [texto('numero', 'Orden'), texto('fecha', 'Fecha'), texto('proveedor', 'Proveedor'), texto('estado', 'Estado'), dinero('base', 'Base'), dinero('igv', 'IGV'), dinero('total', 'Total PEN'), numero('recibido', '% recibido', false)]
    filas = datos.compras.filter((c) => c.estado !== 'ANULADA' && c.moneda === 'PEN' && periodo(c.fecha) && (!f.proveedorId || c.proveedorId === f.proveedorId) && (!f.almacenId || c.almacenId === f.almacenId)).map((c) => {
      const cantidad = c.lineas.reduce((s, l) => s.plus(l.cantidad), new Decimal(0)), recibido = c.lineas.reduce((s, l) => s.plus(l.recibida), new Decimal(0))
      return { id: c.id, numero: c.numero, fecha: c.fecha.slice(0, 10), proveedor: c.proveedor, estado: c.estado, base: c.base, igv: c.igv, total: c.total, recibido: cantidad.isZero() ? '0' : recibido.div(cantidad).mul(100).toFixed(2) }
    })
  }
  const totales = Object.fromEntries(columnas.filter((c) => c.total).map((c) => [c.clave, filas.reduce((s, r) => s.plus(r[c.clave]), new Decimal(0)).toFixed(c.dinero ? 2 : undefined)]))
  return { filas, columnas, totales }
}
export async function consultarReporte(id: ReporteId, filtros: FiltrosReporte) { return calcularReporte(id, filtros, await consultarFuentesReportes()) }
