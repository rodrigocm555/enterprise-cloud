import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { prepararOperaciones } from '@/nucleo/pruebas-operaciones'
import { registrarAjuste, consultarKardex, obtenerDisponible } from '@/modulos/inventario'
import { consultarOrdenesVenta, emitirComprobante } from '../servicio'
import { guardarCotizacion, cambiarEstadoCotizacion, generarOrdenCotizacion, estadoCotizacion, consultarCotizaciones } from './servicio'
import type { EntradaCotizacion } from './tipos'
const entrada = (cambios: Partial<EntradaCotizacion> = {}): EntradaCotizacion => ({ solicitudId: crypto.randomUUID(), clienteId: 'cl', sucursalId: 's', almacenId: 'a', formaPagoId: 'contado', fecha: '2026-10-27', moneda: 'PEN', descuento: '1', observaciones: 'Propuesta', lineas: [{ productoId: 'p', cantidad: '2', precio: '10' }], confirmar: false, vigencia: 15, ...cambios })
beforeEach(async () => {
  vi.stubGlobal('localStorage', new AlmacenamientoMemoria())
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-27T15:00:00Z'))
  await prepararOperaciones()
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
it('guarda sin stock, exige transiciones, rechaza y permite editar y reenviar', async () => {
  const c = await guardarCotizacion(entrada())
  expect(c.numero).toBe('COT-000001'); expect(c.total).toBe('22.42')
  expect(await consultarKardex()).toHaveLength(0)
  await expect(cambiarEstadoCotizacion(c.numero, 'aceptar')).rejects.toThrow('No se permite')
  await cambiarEstadoCotizacion(c.numero, 'enviar')
  await expect(guardarCotizacion(entrada(), c.numero)).rejects.toThrow('borrador')
  await cambiarEstadoCotizacion(c.numero, 'rechazar')
  const editada = await guardarCotizacion(entrada({ observaciones: 'Renegociada' }), c.numero)
  expect(editada.observaciones).toBe('Renegociada')
  await cambiarEstadoCotizacion(c.numero, 'enviar'); await cambiarEstadoCotizacion(c.numero, 'aceptar')
  await expect(generarOrdenCotizacion(c.numero)).rejects.toThrow('Stock insuficiente')
  expect((await consultarCotizaciones())[0].estado).toBe('ACEPTADA'); expect(await consultarOrdenesVenta()).toHaveLength(0)
})
it('vencida se calcula en Lima y no admite aceptación ni generación; anulación exige motivo', async () => {
  await expect(guardarCotizacion(entrada({ vigencia: 0 }))).rejects.toThrow('vigencia')
  const c = await guardarCotizacion(entrada({ vigencia: 1 }))
  expect(estadoCotizacion(c, '2026-10-28')).toBe('BORRADOR')
  await cambiarEstadoCotizacion(c.numero, 'enviar')
  vi.setSystemTime(new Date('2026-10-29T05:00:00Z'))
  expect(estadoCotizacion(c)).toBe('VENCIDA')
  await expect(cambiarEstadoCotizacion(c.numero, 'aceptar')).rejects.toThrow('vencida')
  await expect(generarOrdenCotizacion(c.numero)).rejects.toThrow('vigente')
  await expect(cambiarEstadoCotizacion(c.numero, 'anular', '')).rejects.toThrow('motivo')
  expect((await cambiarEstadoCotizacion(c.numero, 'anular', 'Cliente desistió')).estado).toBe('ANULADA')
})
it('aceptada genera una única OV confirmada sin stock y permite facturar después', async () => {
  await registrarAjuste({ solicitudId: 'stock', tipo: 'ENTRADA', almacenId: 'a', fecha: '2026-10-27', motivo: 'Stock para prueba', lineas: [{ productoId: 'p', cantidad: '10', costo: '4' }] })
  const c = await guardarCotizacion(entrada())
  await cambiarEstadoCotizacion(c.numero, 'enviar'); await cambiarEstadoCotizacion(c.numero, 'aceptar')
  const antes = await consultarKardex()
  const [ov, repetida] = await Promise.all([generarOrdenCotizacion(c.numero), generarOrdenCotizacion(c.numero)])
  expect(ov.numero).toBe(repetida.numero); expect(await consultarOrdenesVenta()).toHaveLength(1)
  expect((await consultarOrdenesVenta())[0]).toMatchObject({ estado: 'CONFIRMADA', total: c.total, referencia: c.numero, descuento: c.descuento })
  expect(await consultarKardex()).toEqual(antes); expect(await obtenerDisponible('p', 'a')).toBe('10')
  expect((await consultarCotizaciones())[0]).toMatchObject({ estado: 'PROCESADA', ordenNumero: ov.numero })
  await emitirComprobante({ solicitudId: 'factura', ordenNumero: ov.numero, tipo: 'FACTURA', fecha: '2026-10-27', cobrarAhora: false, medio: 'Efectivo', operacion: '' })
  expect(await obtenerDisponible('p', 'a')).toBe('8')
})
