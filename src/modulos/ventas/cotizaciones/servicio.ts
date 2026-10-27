import { fechaUTC, hoyLima, motivoValido } from '@/compartido/utilidades/documentos'
import { transaccion } from '@/nucleo/transaccion'
import { solicitudAnterior } from '@/nucleo/documentos'
import { crearOrdenVenta, validarOrdenVenta } from '../servicio'
import { cotizaciones } from './repositorio'
import type { Cotizacion, EntradaCotizacion, EstadoCotizacion } from './tipos'
export function estadoCotizacion(c: Cotizacion, hoy = hoyLima()): EstadoCotizacion {
  return !['PROCESADA', 'ANULADA'].includes(c.estado) && c.validaHasta.slice(0, 10) < hoy ? 'VENCIDA' : c.estado
}
export const consultarCotizaciones = () => cotizaciones.todos()
export async function guardarCotizacion(entrada: EntradaCotizacion, numero?: string) {
  return transaccion(async (tx) => {
    const anterior = numero ? await cotizaciones.obtener(numero, tx) : solicitudAnterior(await cotizaciones.todos(tx), entrada.solicitudId, entrada)
    if (!numero && anterior) return anterior
    if (anterior && estadoCotizacion(anterior) !== 'BORRADOR') throw new Error('Solo se puede editar un borrador vigente.')
    if (!Number.isInteger(entrada.vigencia) || entrada.vigencia < 1 || entrada.vigencia > 3650) throw new Error('La vigencia debe ser de 1 a 3650 días enteros.')
    const { cliente, contexto, credito, generico, vendedor, importes } = await validarOrdenVenta(entrada)
    const fecha = fechaUTC(entrada.fecha)
    const validaHasta = new Date(new Date(fecha).getTime() + entrada.vigencia * 86400000).toISOString()
    const correlativo = (BigInt(tx.leer<string>('ventas', 'serie-cotizaciones', '0')) + 1n).toString()
    const c: Cotizacion = { ...entrada, ...importes, confirmar: false, id: anterior?.id ?? crypto.randomUUID(), numero: anterior?.numero ?? `COT-${correlativo.padStart(6, '0')}`, fecha, validaHasta, cliente: cliente.nombre, documentoCliente: String(cliente.documento ?? ''), tipoDocumentoCliente: String(cliente.tipoDocumento ?? ''), credito, generico, vendedor, almacen: contexto.almacen.nombre, formaPago: contexto.pago.nombre, estado: 'BORRADOR', huella: JSON.stringify(entrada) }
    if (!anterior) tx.escribir('ventas', 'serie-cotizaciones', correlativo)
    await cotizaciones.guardar(c, tx); return c
  })
}
export async function cambiarEstadoCotizacion(numero: string, accion: 'enviar' | 'aceptar' | 'rechazar' | 'anular', motivo = '') {
  return transaccion(async (tx) => {
    const c = await cotizaciones.obtener(numero, tx), estado = estadoCotizacion(c)
    if (accion === 'anular') {
      if (['PROCESADA', 'ANULADA'].includes(estado)) throw new Error('No se puede anular esta cotización. Gestiona la orden vinculada desde Ventas.')
      c.motivoAnulacion = motivoValido(motivo); c.estado = 'ANULADA'
    } else {
      const origen = accion === 'enviar' ? ['BORRADOR'] : accion === 'aceptar' ? ['ENVIADA'] : ['ENVIADA', 'ACEPTADA']
      if (!origen.includes(estado)) throw new Error(`No se permite ${accion} una cotización ${estado.toLowerCase()}.`)
      c.estado = accion === 'enviar' ? 'ENVIADA' : accion === 'aceptar' ? 'ACEPTADA' : 'BORRADOR'
    }
    await cotizaciones.guardar(c, tx); return c
  })
}
export async function generarOrdenCotizacion(numero: string) {
  return transaccion(async (tx) => {
    const c = await cotizaciones.obtener(numero, tx)
    if (c.estado === 'PROCESADA' && c.ordenNumero) return { numero: c.ordenNumero }
    if (estadoCotizacion(c) !== 'ACEPTADA') throw new Error('La cotización debe estar aceptada y vigente.')
    const fecha = hoyLima(), { contexto } = await validarOrdenVenta(c), dias = Number(contexto.pago.dias ?? '0')
    const orden = await crearOrdenVenta({ solicitudId: `cotizacion:${c.id}`, clienteId: c.clienteId, sucursalId: c.sucursalId, almacenId: c.almacenId, formaPagoId: c.formaPagoId, vendedorId: c.vendedorId, fecha, moneda: c.moneda, vencimiento: new Date(new Date(fechaUTC(fecha)).getTime() + dias * 86400000).toISOString(), descuento: c.descuento, observaciones: c.observaciones, lineas: c.lineas.map(({ productoId, cantidad, precio }) => ({ productoId, cantidad, precio })), confirmar: true, referencia: c.numero }, tx)
    c.estado = 'PROCESADA'; c.ordenNumero = orden.numero
    await cotizaciones.guardar(c, tx); return orden
  })
}
