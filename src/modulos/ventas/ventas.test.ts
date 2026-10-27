import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { prepararOperaciones } from '@/nucleo/pruebas-operaciones'
import { leer, escribir } from '@/nucleo/almacenamiento/local'
import { registrarAjuste, obtenerDisponible, consultarKardex } from '@/modulos/inventario'
import { leerCSV } from '@/compartido/importar-exportar'
import { crearOrdenVenta, confirmarOrdenVenta, emitirComprobante, consultarOrdenVenta, consultarComprobante, consultarComprobantes, registrarCobranza, anularCobranza, anularComprobante } from './servicio'
import { prepararImportacionVentas } from './importacion'
import type { EntradaOrdenVenta, EntradaEmision } from './tipos'
beforeEach(async () => {
  vi.stubGlobal('localStorage', new AlmacenamientoMemoria()); await prepararOperaciones()
  for (const costo of ['4', '8']) await registrarAjuste({ solicitudId: crypto.randomUUID(), tipo: 'ENTRADA', almacenId: 'a', fecha: '2026-10-27', motivo: 'Stock prueba', lineas: [{ productoId: 'p', cantidad: '5', costo }] })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })
const datos = (cambios: Partial<EntradaOrdenVenta> = {}): EntradaOrdenVenta => ({ solicitudId: crypto.randomUUID(), clienteId: 'cl', sucursalId: 's', almacenId: 'a', formaPagoId: 'contado', moneda: 'PEN', fecha: '2026-10-27', descuento: '0', observaciones: '', lineas: [{ productoId: 'p', cantidad: '1', precio: '10' }], confirmar: true, ...cambios })
const emision = (ordenNumero: string, cambios: Partial<EntradaEmision> = {}): EntradaEmision => ({ solicitudId: crypto.randomUUID(), ordenNumero, tipo: 'FACTURA', fecha: '2026-10-27', cobrarAhora: false, medio: 'Efectivo', operacion: '', ...cambios })
it('borrador confirma sin salida; emisión fija costo promedio por línea y descuenta una sola vez', async () => {
  const ov = await crearOrdenVenta(datos({ confirmar: false }))
  await expect(emitirComprobante(emision(ov.numero))).rejects.toThrow('confirma')
  await confirmarOrdenVenta(ov.numero)
  expect(await obtenerDisponible('p', 'a')).toBe('10')
  const solicitud = emision(ov.numero)
  const [cp, repetido] = await Promise.all([emitirComprobante(solicitud), emitirComprobante(solicitud)])
  expect(cp.numero).toBe(repetido.numero); expect(cp.numero).toBe('F001-00000001')
  expect(cp.lineas[0]).toMatchObject({ costo: '6.0000', costoTotal: '6.00' })
  expect(await obtenerDisponible('p', 'a')).toBe('9'); expect(cp.saldo).toBe('11.80')
  expect((await consultarOrdenVenta(ov.numero)).estado).toBe('FACTURADA')
})
it('rechaza factura sin RUC; CLIENTES VARIOS solo boleta al contado', async () => {
  const clientes = leer<Record<string, string | boolean>[]>('mantenimiento', 'clientes', [])
  escribir('mantenimiento', 'clientes', clientes.map((r) => r.id === 'cl' ? { ...r, tipoDocumento: 'DNI', documento: '12345678' } : r))
  const ov = await crearOrdenVenta(datos())
  await expect(emitirComprobante(emision(ov.numero))).rejects.toThrow('RUC')
  expect((await emitirComprobante(emision(ov.numero, { tipo: 'BOLETA' }))).tipo).toBe('BOLETA')
  await expect(crearOrdenVenta(datos({ clienteId: 'varios', formaPagoId: 'credito', vencimiento: '2026-11-27' }))).rejects.toThrow('CLIENTES VARIOS')
  const generica = await crearOrdenVenta(datos({ clienteId: 'varios' }))
  await expect(emitirComprobante(emision(generica.numero))).rejects.toThrow()
  expect((await emitirComprobante(emision(generica.numero, { tipo: 'BOLETA' }))).tipo).toBe('BOLETA')
})
it('límite de crédito suma saldos emitidos y se libera al cobrar', async () => {
  const clientes = leer<Record<string, string | boolean>[]>('mantenimiento', 'clientes', [])
  escribir('mantenimiento', 'clientes', clientes.map((r) => r.id === 'cl' ? { ...r, limiteCredito: '20' } : r))
  const orden = () => crearOrdenVenta(datos({ formaPagoId: 'credito', vencimiento: '2026-11-27' }))
  const primero = await emitirComprobante(emision((await orden()).numero))
  const segundo = await orden()
  await expect(emitirComprobante(emision(segundo.numero))).rejects.toThrow('límite de crédito')
  await registrarCobranza({ solicitudId: crypto.randomUUID(), comprobanteNumero: primero.numero, fecha: '2026-10-27', importe: primero.saldo, medio: 'Yape/Plin', operacion: '' })
  expect((await emitirComprobante(emision(segundo.numero))).estado).toBe('EMITIDO')
})
it('revalida stock al emitir y revierte emisión multilínea y correlativo si falla', async () => {
  const ov = await crearOrdenVenta(datos({ confirmar: false, lineas: [{ productoId: 'p', cantidad: '1', precio: '10' }, { productoId: 'p2', cantidad: '1', precio: '10' }] }))
  await expect(confirmarOrdenVenta(ov.numero)).rejects.toThrow('Otro producto')
  const otra = await crearOrdenVenta(datos({ lineas: [{ productoId: 'p', cantidad: '10', precio: '1' }] }))
  await registrarAjuste({ solicitudId: crypto.randomUUID(), tipo: 'SALIDA', almacenId: 'a', fecha: '2026-10-27', motivo: 'Consumo previo', lineas: [{ productoId: 'p', cantidad: '1', costo: '0' }] })
  await expect(emitirComprobante(emision(otra.numero))).rejects.toThrow('Disponible: 9')
  expect(await consultarComprobantes()).toHaveLength(0)
  expect(await obtenerDisponible('p', 'a')).toBe('9')
})
it('cobranza parcial y total, sobrepago y doble clic; anular libera saldo y revierte factura', async () => {
  const ov = await crearOrdenVenta(datos()), cp = await emitirComprobante(emision(ov.numero))
  const entrada = { solicitudId: crypto.randomUUID(), comprobanteNumero: cp.numero, fecha: '2026-10-27', importe: '4', medio: 'Transferencia', operacion: '' }
  const [primera, repetida] = await Promise.all([registrarCobranza(entrada), registrarCobranza(entrada)])
  expect(primera.numero).toBe(repetida.numero)
  expect(await consultarComprobante(cp.numero)).toMatchObject({ saldo: '7.80', cobrado: '4.00', estadoPago: 'PARCIAL' })
  await expect(registrarCobranza({ ...entrada, solicitudId: crypto.randomUUID(), importe: '8' })).rejects.toThrow('saldo')
  const ultima = await registrarCobranza({ ...entrada, solicitudId: crypto.randomUUID(), importe: '7.80' })
  expect((await consultarComprobante(cp.numero)).estadoPago).toBe('PAGADO')
  await expect(anularComprobante(cp.numero, 'Error emisión')).rejects.toThrow('cobranzas vigentes')
  await anularCobranza(ultima.numero, 'Error abono'); await anularCobranza(primera.numero, 'Error abono')
  expect((await consultarComprobante(cp.numero)).estadoPago).toBe('PENDIENTE')
  await anularComprobante(cp.numero, 'Error emisión'); await anularComprobante(cp.numero, 'Error emisión')
  expect(await obtenerDisponible('p', 'a')).toBe('10'); expect((await consultarOrdenVenta(ov.numero)).estado).toBe('CONFIRMADA')
  expect((await consultarKardex()).filter((r) => r.originalId)).toHaveLength(1)
  expect((await emitirComprobante(emision(ov.numero))).numero).toBe('F001-00000002')
})
it('facturar y cobrar es atómico; medio inválido no consume número ni stock', async () => {
  const ov = await crearOrdenVenta(datos())
  await expect(emitirComprobante(emision(ov.numero, { cobrarAhora: true, medio: 'Inválido' }))).rejects.toThrow('medio de pago')
  expect(await obtenerDisponible('p', 'a')).toBe('10'); expect(await consultarComprobantes()).toHaveLength(0)
  const cp = await emitirComprobante(emision(ov.numero, { cobrarAhora: true }))
  expect(cp.numero).toBe('F001-00000001'); expect(cp.estadoPago).toBe('PAGADO'); expect(cp.saldo).toBe('0.00')
})
it('agrupa importación de OV confirmadas sin facturar y con error por referencia', async () => {
  const filas = leerCSV('referencia,fecha,documento,almacen,formaPago,sku,cantidad,precio\nV1,2026-10-27,20100070970,ALM-0001,Contado,SKU-1,2,10\nV2,2026-10-27,20100070970,ALM-0001,Contado,NO-EXISTE,1,5')
  const grupos = await prepararImportacionVentas(filas)
  expect(grupos[0].datos?.confirmar).toBe(true); expect(grupos[1].error).toContain('productos')
  const ov = await crearOrdenVenta(grupos[0].datos!)
  expect(ov.estado).toBe('CONFIRMADA'); expect(await consultarComprobantes()).toHaveLength(0); expect(await obtenerDisponible('p', 'a')).toBe('10')
})
