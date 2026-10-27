import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { escribir, leer } from './local'
import { siguienteNumero, type Serie } from './series'
import { AlmacenamientoMemoria } from './memoria-pruebas'

beforeEach(() => {
  vi.stubGlobal('localStorage', new AlmacenamientoMemoria())
  escribir<Serie[]>('mantenimiento', 'series', [
    { codigo: 'CLI', prefijo: 'CLI', longitud: 4, ultimo: '0' },
    { codigo: 'OC01', prefijo: 'OC01', longitud: 6, ultimo: '0' },
    { codigo: 'B001', prefijo: 'B001', longitud: 8, ultimo: '0' },
  ])
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('Servicio de series', () => {
  it('mantiene formatos, persistencia e independencia de cada serie', async () => {
    expect(await siguienteNumero('CLI')).toBe('CLI-0001')
    expect(await siguienteNumero('OC01')).toBe('OC-000001')
    expect(await siguienteNumero('B001')).toBe('B001-00000001')
    expect(await siguienteNumero('CLI')).toBe('CLI-0002')
    expect(leer<Serie[]>('mantenimiento', 'series', []).find((serie) => serie.codigo === 'CLI')?.ultimo).toBe('2')
  })

  it('reserva números únicos ante solicitudes simultáneas', async () => {
    const numeros = await Promise.all(Array.from({ length: 20 }, () => siguienteNumero('B001')))
    expect(new Set(numeros).size).toBe(20)
    expect(numeros[19]).toBe('B001-00000020')
  })

  it('rechaza series desconocidas sin consumir un correlativo', async () => {
    await expect(siguienteNumero('NO-EXISTE')).rejects.toThrow('no está configurada')
    expect(await siguienteNumero('CLI')).toBe('CLI-0001')
  })

  it('rechaza agotamiento y no consume números cuando falla el guardado', async () => {
    escribir<Serie[]>('mantenimiento', 'series', [{ codigo: 'CLI', prefijo: 'CLI', longitud: 4, ultimo: '9999' }])
    await expect(siguienteNumero('CLI')).rejects.toThrow('agotaron')
    escribir<Serie[]>('mantenimiento', 'series', [{ codigo: 'CLI', prefijo: 'CLI', longitud: 4, ultimo: '0' }])
    const fallo = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('Sin espacio') })
    await expect(siguienteNumero('CLI')).rejects.toThrow('guardar')
    fallo.mockRestore()
    expect(await siguienteNumero('CLI')).toBe('CLI-0001')
  })
})
