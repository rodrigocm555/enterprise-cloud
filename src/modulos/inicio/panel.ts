import { consultarOrdenesVenta, consultarComprobantes, consultarCobranzas } from '@/modulos/ventas'
import { consultarOrdenesCompra } from '@/modulos/compras'
import { consultarStock } from '@/modulos/inventario'
import { Decimal } from '@/compartido/utilidades/formato'
import { hoyLima } from '@/compartido/utilidades/documentos'
export async function consultarPanel(fecha = hoyLima()) {
  const [ordenes, comprobantes, cobranzas, compras, stock] = await Promise.all([consultarOrdenesVenta(), consultarComprobantes(), consultarCobranzas(), consultarOrdenesCompra(), consultarStock()])
  const actuales = comprobantes.filter((c) => c.estado === 'EMITIDO')
  const mesActual = fecha.slice(0, 7)
  const inicio = new Date(`${mesActual}-01T05:00:00Z`)
  const meses = Array.from({ length: 6 }, (_, i) => {
    const mes = new Date(inicio); mes.setUTCMonth(mes.getUTCMonth() - (5 - i))
    const clave = mes.toISOString().slice(0, 7)
    return { mes: clave, etiqueta: new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', month: 'short', year: '2-digit' }).format(mes), total: actuales.filter((c) => c.fecha.startsWith(clave)).reduce((s, c) => s.plus(c.total), new Decimal(0)).toFixed(2) }
  })
  const ventaMes = new Decimal(meses[5].total), ventaAnterior = new Decimal(meses[4].total)
  const bajoMinimo = stock.filter((p) => p.estado === 'Stock bajo').sort((a, b) => new Decimal(b.minimo).minus(b.total).cmp(new Decimal(a.minimo).minus(a.total)))
  return {
    ventasMes: ventaMes.toFixed(2), variacion: ventaAnterior.isZero() ? '—' : ventaMes.minus(ventaAnterior).div(ventaAnterior).mul(100).toFixed(1) + ' %',
    cobranzasMes: cobranzas.filter((c) => c.estado === 'VIGENTE' && c.fecha.startsWith(mesActual)).reduce((s, c) => s.plus(c.importe), new Decimal(0)).toFixed(2),
    carteraVencida: actuales.filter((c) => c.vencimiento.slice(0, 10) < fecha).reduce((s, c) => s.plus(c.saldo), new Decimal(0)).toFixed(2),
    pendientesFacturar: ordenes.filter((o) => o.estado === 'CONFIRMADA').length,
    comprasPorRecibir: compras.filter((o) => ['PENDIENTE', 'RECIBIDA_PARCIAL'].includes(o.estado)).length,
    bajoMinimo: bajoMinimo.length, productosCriticos: bajoMinimo.slice(0, 5), meses,
    recientes: ordenes.slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero)).slice(0, 5),
  }
}
