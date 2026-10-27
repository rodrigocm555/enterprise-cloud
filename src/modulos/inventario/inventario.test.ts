import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { prepararOperaciones } from '@/nucleo/pruebas-operaciones'
import { registrarAjuste, anularDocumentoInventario, consultarExistencias, consultarKardex, obtenerDisponible } from './servicio'
beforeEach(async () => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()); await prepararOperaciones() })
afterEach(() => vi.unstubAllGlobals())
const entrada = (cantidad = '10', costo = '5', tipo: 'ENTRADA' | 'SALIDA' | 'TRANSFERENCIA' = 'ENTRADA') => ({ solicitudId: crypto.randomUUID(), tipo, almacenId: 'a', destinoId: 'b', fecha: '2026-10-27', motivo: 'Prueba inicial', lineas: [{ productoId: 'p', cantidad, costo }] })
it('calcula promedio móvil, costo de salida y reversa histórica exacta', async () => {
  await registrarAjuste(entrada())
  const segunda = await registrarAjuste(entrada('10', '7'))
  expect((await consultarExistencias())[0]).toMatchObject({ cantidad: '20', costoPromedio: '6.0000', valor: '120.00' })
  await anularDocumentoInventario(segunda.numero, 'Error carga')
  const salida = await registrarAjuste(entrada('5', '0', 'SALIDA'))
  expect((await consultarExistencias())[0]).toMatchObject({ cantidad: '5', costoPromedio: '5.0000', valor: '25.00' })
  await anularDocumentoInventario(salida.numero, 'Revertir salida')
  expect(await obtenerDisponible('p', 'a')).toBe('10')
})
it('impide stock negativo y revierte transacciones multilínea', async () => {
  const original = await registrarAjuste(entrada())
  await registrarAjuste(entrada('5', '0', 'SALIDA'))
  await expect(anularDocumentoInventario(original.numero, 'Error carga')).rejects.toThrow('Disponible: 5')
  await expect(registrarAjuste({ ...entrada(), lineas: [{ productoId: 'p2', cantidad: '1', costo: '1' }, { productoId: 'p', cantidad: '0', costo: '1' }] })).rejects.toThrow('Cantidad')
  expect(await obtenerDisponible('p2', 'a')).toBe('0')
  expect(await consultarKardex()).toHaveLength(2)
})
it('transferencia atómica, idempotencia y reversión de ambas patas', async () => {
  await registrarAjuste(entrada())
  const datos = entrada('4', '0', 'TRANSFERENCIA')
  const [uno, dos] = await Promise.all([registrarAjuste(datos), registrarAjuste(datos)])
  expect(uno.numero).toBe(dos.numero)
  expect(await obtenerDisponible('p', 'a')).toBe('6'); expect(await obtenerDisponible('p', 'b')).toBe('4')
  await anularDocumentoInventario(uno.numero, 'Retorno completo'); await anularDocumentoInventario(uno.numero, 'Retorno completo')
  expect(await obtenerDisponible('p', 'a')).toBe('10'); expect(await obtenerDisponible('p', 'b')).toBe('0')
  expect(await consultarKardex()).toHaveLength(5)
})
