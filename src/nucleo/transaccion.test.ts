import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from './almacenamiento/memoria-pruebas'
import { escribir, leer } from './almacenamiento/local'
import { transaccion } from './transaccion'
beforeEach(() => vi.stubGlobal('localStorage', new AlmacenamientoMemoria()))
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })
it('descarta cambios preparados si falla la lógica', async () => {
  escribir('prueba', 'uno', ['original'])
  await expect(transaccion((tx) => { tx.escribir('prueba', 'uno', ['nuevo']); throw new Error('Fallo') })).rejects.toThrow('Fallo')
  expect(leer('prueba', 'uno', [])).toEqual(['original'])
})
it('restaura todas las claves y elimina nuevas si falla una escritura física', async () => {
  escribir('prueba', 'uno', ['original'])
  const original = localStorage.setItem.bind(localStorage)
  let intentos = 0
  vi.spyOn(localStorage, 'setItem').mockImplementation((k, v) => { intentos++; if (intentos === 3) throw new Error('Cuota'); original(k, v) })
  await expect(transaccion((tx) => { tx.escribir('prueba', 'uno', ['nuevo']); tx.escribir('prueba', 'dos', ['nuevo']); tx.escribir('prueba', 'tres', ['nuevo']) })).rejects.toThrow('Cuota')
  expect(leer('prueba', 'uno', [])).toEqual(['original'])
  expect(localStorage.getItem('salesia:prueba:dos')).toBeNull()
})
