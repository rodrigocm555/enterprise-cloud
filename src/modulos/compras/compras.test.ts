import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { prepararOperaciones } from '@/nucleo/pruebas-operaciones'
import { obtenerDisponible, consultarExistencias } from '@/modulos/inventario'
import { leerCSV } from '@/compartido/importar-exportar'
import { crearOrdenCompra, consultarOrdenCompra, recibirOrden, anularRecepcion } from './servicio'
import { prepararImportacionCompras } from './importacion'
beforeEach(async () => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()); await prepararOperaciones() })
afterEach(() => vi.unstubAllGlobals())
const datos = () => ({ solicitudId: crypto.randomUUID(), proveedorId: 'pr', sucursalId: 's', almacenId: 'a', formaPagoId: 'contado', moneda: 'PEN' as const, fecha: '2026-10-27', descuento: '10', observaciones: '', lineas: [{ productoId: 'p', cantidad: '10', precio: '10' }] })
it('OC no genera stock; recepción parcial y total; anulación devuelve cantidades', async () => {
  const oc = await crearOrdenCompra(datos())
  expect(oc.total).toBe('106.20'); expect(await obtenerDisponible('p', 'a')).toBe('0')
  const recepcion = (cantidad: string) => ({ solicitudId: crypto.randomUUID(), ordenNumero: oc.numero, almacenId: 'a', fecha: '2026-10-27', serieProveedor: '', numeroProveedor: '', lineas: [{ productoId: 'p', cantidad }] })
  const primera = await recibirOrden(recepcion('4'))
  expect((await consultarOrdenCompra(oc.numero)).estado).toBe('RECIBIDA_PARCIAL')
  await expect(recibirOrden(recepcion('7'))).rejects.toThrow('solo quedan 6')
  const segunda = await recibirOrden(recepcion('6'))
  expect((await consultarOrdenCompra(oc.numero)).estado).toBe('RECIBIDA')
  expect((await consultarExistencias())[0].costoPromedio).toBe('9.0000')
  await anularRecepcion(segunda.numero, 'Error carga'); await anularRecepcion(primera.numero, 'Error carga')
  expect((await consultarOrdenCompra(oc.numero)).estado).toBe('PENDIENTE'); expect(await obtenerDisponible('p', 'a')).toBe('0')
})
it('agrupa líneas y marca error para toda referencia con cabeceras diferentes', async () => {
  const filas = leerCSV('referencia,fecha,ruc,almacen,formaPago,sku,cantidad,costo\nA,2026-10-27,20100070970,ALM-0001,Contado,SKU-1,1,5\nA,2026-10-27,20100070970,ALM-0001,Contado,SKU-2,2,6\nB,2026-10-27,20100070970,ALM-0001,Contado,SKU-1,1,5\nB,2026-10-26,20100070970,ALM-0001,Contado,SKU-2,1,5')
  const grupos = await prepararImportacionCompras(filas)
  expect(grupos).toHaveLength(2); expect(grupos[0].datos?.lineas).toHaveLength(2); expect(grupos[1].error).toContain('fecha debe coincidir')
})
