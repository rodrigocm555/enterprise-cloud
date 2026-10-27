import { expect, it } from 'vitest'
import { calcularReporte, tramoAntiguedad } from './servicio'
import type { FuentesReportes } from './repositorio'
import type { Comprobante } from '@/modulos/ventas'
import type { FiltrosReporte } from './tipos'
const filtros: FiltrosReporte = { desde: '2026-01-01', hasta: '2026-10-31', clienteId: '', productoId: '', proveedorId: '', almacenId: '' }
const comprobante = (id: string, total: string, estado: Comprobante['estado'] = 'EMITIDO'): Comprobante => ({ id, numero: id, solicitudId: id, huella: '', ordenNumero: id, clienteId: 'c', cliente: 'Cliente', documentoCliente: '12345678', vendedor: 'Administrador', almacenId: 'a', almacen: 'Principal', credito: true, tipo: 'BOLETA', fecha: '2026-10-01T05:00:00Z', vencimiento: '2026-10-10T05:00:00Z', estado, estadoPago: 'PARCIAL', cobrado: '0', saldo: total, base: '100.00', igv: '18.00', total, descuento: '0', lineas: [{ productoId: 'p', nombre: 'Producto', sku: 'P', cantidad: '2', precio: '50', tasa: '18', base: '100.00', igv: '18.00', total, descuento: '0', costo: '30', costoTotal: '60.00' }] })
const fuentes = (): FuentesReportes => ({ ventas: [comprobante('1', '118.00'), comprobante('2', '118.00'), comprobante('3', '999', 'ANULADO')], compras: [], movimientos: [], productos: [], almacenes: [], categorias: [] })
it('clasifica exactamente los límites de antigüedad', () => {
  expect([-2, 0, 1, 30, 31, 60, 61, 90, 91].map(tramoAntiguedad)).toEqual(['Por vencer', 'Por vencer', '1-30', '1-30', '31-60', '31-60', '61-90', '61-90', 'Más de 90'])
})
it('excluye anulados y totaliza base, IGV, ticket, unidades y margen con decimales', () => {
  const d = fuentes()
  expect(calcularReporte('ventas-periodo', filtros, d).totales).toEqual({ base: '200.00', igv: '36.00', total: '236.00' })
  expect(calcularReporte('ventas-cliente', filtros, d).filas[0]).toMatchObject({ comprobantes: '2', total: '236.00', ticket: '118.00' })
  expect(calcularReporte('ventas-producto', filtros, d).totales).toEqual({ cantidad: '4', base: '200.00', costo: '120.00', margen: '80.00' })
  expect(calcularReporte('cuentas-cobrar', filtros, d, '2026-10-27').filas[0]).toMatchObject({ dias: '17', tramo: '1-30' })
  expect(calcularReporte('cuentas-cobrar', filtros, d, '2026-10-27').totales.saldo).toBe('236.00')
  expect(calcularReporte('ventas-periodo', { ...filtros, almacenId: 'otro' }, d).totales.total).toBe('0.00')
  expect(() => calcularReporte('ventas-periodo', { ...filtros, desde: '2027-01-01' }, d)).toThrow('Desde')
})
it('compras excluye anulación y USD; stock toma el saldo acumulado al corte y neutraliza reversas', () => {
  const d = fuentes()
  const compra: FuentesReportes['compras'][number] = { id: 'oc', numero: 'OC-1', solicitudId: 'oc', huella: '', proveedorId: 'pr', proveedor: 'Proveedor', documentoProveedor: '20100070970', sucursalId: 's', almacenId: 'a', almacen: 'Principal', formaPagoId: 'pago', formaPago: 'Contado', fecha: '2026-10-01T05:00:00Z', moneda: 'PEN', descuento: '0', observaciones: '', estado: 'RECIBIDA_PARCIAL', base: '100.00', igv: '18.00', total: '118.00', lineas: [{ ...d.ventas[0].lineas[0], cantidad: '10', recibida: '5' }] }
  d.compras = [compra, { ...compra, id: 'anulada', estado: 'ANULADA' }, { ...compra, id: 'usd', moneda: 'USD' }]
  const compras = calcularReporte('compras-proveedor', filtros, d)
  expect(compras.filas).toHaveLength(1); expect(compras.filas[0].recibido).toBe('50.00'); expect(compras.totales.total).toBe('118.00')
  const m: FuentesReportes['movimientos'][number] = { id: 'entrada', numero: 'RC-1', documento: 'oc', operacion: 'ENTRADA_COMPRA', fecha: '2025-12-01T05:00:00Z', productoId: 'p', producto: 'Producto', almacenId: 'a', almacen: 'Principal', tercero: 'Proveedor', cantidad: '10', costo: '10', valor: '100', saldo: '10', saldoValor: '100' }
  d.movimientos = [m, { ...m, id: 'salida', fecha: '2026-10-01T05:00:00Z', cantidad: '-2', valor: '-20' }, { ...m, id: 'reversa', originalId: 'salida', fecha: '2026-10-02T05:00:00Z', cantidad: '2', valor: '20' }, { ...m, id: 'futura', fecha: '2026-11-01T05:00:00Z' }]
  expect(calcularReporte('stock-valorizado', filtros, d).totales).toEqual({ cantidad: '10', valor: '100.00' })
  expect(calcularReporte('stock-valorizado', { ...filtros, hasta: '2026-10-01' }, d).totales.valor).toBe('80.00')
})
