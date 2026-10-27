import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { inicializarDemo, restablecerDemo } from './semillas'
import { cargarDatosEjemplo } from './generador'
import { planDemo, rucDemo } from './plan-demo'
import { consultarComprobantes, consultarOrdenesVenta } from '@/modulos/ventas'
import { consultarOrdenesCompra } from '@/modulos/compras'
import { consultarKardex, consultarExistencias } from '@/modulos/inventario'
import { todosCatalogo } from '@/modulos/mantenimiento'
import { consultarReporte, type ReporteId } from '@/modulos/reportes'
import { Decimal } from '@/compartido/utilidades/formato'
beforeEach(async () => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()); await inicializarDemo() })
afterEach(() => { vi.unstubAllGlobals() })
it('el plan tiene semilla reproducible y RUC con dígito verificador', () => {
  expect(planDemo(300, '2026-10-27')).toEqual(planDemo(300, '2026-10-27'))
  expect(planDemo(50, '2026-10-27', 1)).not.toEqual(planDemo(50, '2026-10-27', 2))
  expect(rucDemo(0)).toMatch(/^20\d{9}$/)
  for (let i = 0; i < 20; i++) {
    const ruc = rucDemo(i), suma = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((s, p, j) => s + Number(ruc[j]) * p, 0), digito = 11 - suma % 11
    expect(Number(ruc[10])).toBe(digito === 10 ? 0 : digito === 11 ? 1 : digito)
  }
})
it('carga 300 ventas por servicios, sin saldo negativo y alimenta los seis reportes; restablece vacío', async () => {
  const avances: number[] = []
  await cargarDatosEjemplo(300, (p) => avances.push(p.completadas), '2026-10-27')
  const ventas = await consultarComprobantes()
  expect(ventas).toHaveLength(300); expect(await consultarOrdenesVenta()).toHaveLength(300)
  expect((await consultarOrdenesCompra()).every((c) => c.estado === 'RECIBIDA')).toBe(true)
  expect((await consultarKardex()).every((m) => new Decimal(m.saldo).gte(0))).toBe(true)
  expect((await consultarExistencias()).every((e) => new Decimal(e.cantidad).eq(12))).toBe(true)
  expect(ventas.some((c) => c.estadoPago === 'PARCIAL')).toBe(true)
  expect(ventas.some((c) => c.estadoPago === 'PAGADO')).toBe(true)
  expect(ventas.some((c) => c.vencimiento < '2026-10-27' && new Decimal(c.saldo).gt(0))).toBe(true)
  expect(avances.at(-1)).toBe(300)
  const ids: ReporteId[] = ['ventas-periodo', 'ventas-cliente', 'ventas-producto', 'cuentas-cobrar', 'stock-valorizado', 'compras-proveedor']
  for (const id of ids) expect((await consultarReporte(id, { desde: '2026-01-01', hasta: '2026-10-31', clienteId: '', productoId: '', proveedorId: '', almacenId: '' })).filas.length).toBeGreaterThan(0)
  await expect(cargarDatosEjemplo(50, () => undefined)).rejects.toThrow('vacía')
  await restablecerDemo()
  expect(await consultarOrdenesVenta()).toHaveLength(0); expect(await consultarKardex()).toHaveLength(0)
  expect(await todosCatalogo('productos')).toHaveLength(0); expect(await todosCatalogo('proveedores')).toHaveLength(0)
  expect((await todosCatalogo('clientes')).every((c) => c.protegido)).toBe(true)
}, 170000)
it('repite importes y fechas comerciales tras restablecer con la misma semilla', async () => {
  const resumen = async () => (await consultarComprobantes()).map((c) => ({ numero: c.numero, cliente: c.cliente, fecha: c.fecha, total: c.total, saldo: c.saldo, estadoPago: c.estadoPago, lineas: c.lineas.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, precio: l.precio })) }))
  await cargarDatosEjemplo(50, () => undefined, '2026-10-27'); const primera = await resumen()
  await restablecerDemo(); await cargarDatosEjemplo(50, () => undefined, '2026-10-27')
  expect(await resumen()).toEqual(primera)
}, 170000)
