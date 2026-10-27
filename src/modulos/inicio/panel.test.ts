import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { prepararOperaciones } from '@/nucleo/pruebas-operaciones'
import { registrarAjuste } from '@/modulos/inventario'
import { crearOrdenVenta, emitirComprobante } from '@/modulos/ventas'
import { consultarPanel } from './panel'
beforeEach(async () => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()); await prepararOperaciones() })
afterEach(() => vi.unstubAllGlobals())
it('panel vacío conserva ceros y variación sin base; venta cobrada se refleja en mes', async () => {
  expect(await consultarPanel('2026-10-27')).toMatchObject({ ventasMes: '0.00', variacion: '—', cobranzasMes: '0.00', pendientesFacturar: 0 })
  await registrarAjuste({ solicitudId: crypto.randomUUID(), tipo: 'ENTRADA', almacenId: 'a', fecha: '2026-10-27', motivo: 'Stock prueba', lineas: [{ productoId: 'p', cantidad: '2', costo: '5' }] })
  const ov = await crearOrdenVenta({ solicitudId: crypto.randomUUID(), clienteId: 'cl', sucursalId: 's', almacenId: 'a', formaPagoId: 'contado', moneda: 'PEN', fecha: '2026-10-27', descuento: '0', observaciones: '', lineas: [{ productoId: 'p', cantidad: '1', precio: '10' }], confirmar: true })
  expect((await consultarPanel('2026-10-27')).pendientesFacturar).toBe(1)
  await emitirComprobante({ solicitudId: crypto.randomUUID(), ordenNumero: ov.numero, tipo: 'FACTURA', fecha: '2026-10-27', cobrarAhora: true, medio: 'Efectivo', operacion: '' })
  expect(await consultarPanel('2026-10-27')).toMatchObject({ ventasMes: '11.80', cobranzasMes: '11.80', pendientesFacturar: 0, carteraVencida: '0.00' })
})
