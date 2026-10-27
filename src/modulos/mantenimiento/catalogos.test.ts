import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlmacenamientoMemoria } from '@/nucleo/almacenamiento/memoria-pruebas'
import { escribir } from '@/nucleo/almacenamiento/local'
import { leerCSV, validarFilas } from '@/compartido/importar-exportar'
import { catalogos, definicion, valoresIniciales } from './definiciones'
import { cambiarEstado, guardarCatalogo, reservarCodigo, todosCatalogo, validarRegistro } from './servicio'
import type { RegistroCatalogo } from './tipos'

beforeEach(() => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()) })
afterEach(() => { vi.unstubAllGlobals() })
describe('Motor de catálogos', () => {
  it('declara 13 catálogos y valida DNI, RUC y precisión decimal', () => {
    expect(catalogos).toHaveLength(13)
    const datos = { ...valoresIniciales(definicion('clientes')), codigo: 'CLI-1', nombre: 'Ana', documento: '00123456' }
    expect(validarRegistro('clientes', datos, []).documento).toBe('00123456')
    expect(() => validarRegistro('clientes', { ...datos, documento: '123' }, [])).toThrow('8 dígitos')
    expect(() => validarRegistro('clientes', { ...datos, tipoDocumento: 'RUC', documento: '20100070971' }, [])).toThrow('verificador')
    expect(() => validarRegistro('clientes', { ...datos, limiteCredito: '0.001' }, [])).toThrow('decimal')
  })
  it('preview detecta código y documento duplicados en almacenamiento y dentro del archivo', async () => {
    const existente: RegistroCatalogo = { id: 'original', codigo: 'CLI-1', nombre: 'Ana', documento: '00123456', activo: false }
    const filas = leerCSV('codigo,nombre,documento\nCLI-1,Uno,12345678\nCLI-2,Dos,00123456\nCLI-3,Tres,87654321\nCLI-4,Cuatro,87654321')
    const resultado = await validarFilas(filas, (datos, aceptadas) => validarRegistro('clientes', datos, [existente, ...aceptadas.map((r, i) => ({ ...r, id: String(i), codigo: r.codigo, nombre: r.nombre, activo: true }))]))
    expect(resultado.map((r) => r.valida)).toEqual([false, false, true, false])
  })
  it('crea producto con relaciones, conserva decimales y rechaza SKU duplicado o categoría inactiva', async () => {
    const crear = async (id: string, extras: Record<string, string> = {}) => guardarCatalogo(id, { ...valoresIniciales(definicion(id)), codigo: await reservarCodigo(id), nombre: id, ...extras })
    const categoria = await crear('categorias')
    const unidad = await crear('unidades-medida', { simbolo: 'und' })
    const impuesto = await crear('impuestos', { tasa: '18' })
    const datos = { ...valoresIniciales(definicion('productos')), codigo: await reservarCodigo('productos'), nombre: 'Producto', sku: 'SKU-1', categoriaId: categoria.id, unidadMedidaId: unidad.id, impuestoId: impuesto.id, precioVenta: '123.4567' }
    const producto = await guardarCatalogo('productos', datos)
    expect(producto.precioVenta).toBe('123.4567')
    expect(producto.creadoEn).toMatch(/Z$/)
    await expect(guardarCatalogo('productos', { ...datos, codigo: 'PRD-OTRO' })).rejects.toThrow('sku')
    await cambiarEstado('categorias', categoria.id)
    await expect(guardarCatalogo('productos', { ...datos, codigo: 'PRD-NUEVO', sku: 'SKU-2' })).rejects.toThrow('activo')
  })
  it('serializa altas duplicadas y protege CLIENTES VARIOS', async () => {
    const datos = { ...valoresIniciales(definicion('categorias')), codigo: 'CAT-1', nombre: 'Categoría' }
    const resultados = await Promise.allSettled([guardarCatalogo('categorias', datos), guardarCatalogo('categorias', datos)])
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    escribir('mantenimiento', 'clientes', [{ id: 'generico', codigo: 'CLI-0000', nombre: 'CLIENTES VARIOS', activo: true, protegido: true }])
    await expect(cambiarEstado('clientes', 'generico')).rejects.toThrow('protegido')
    await expect(guardarCatalogo('clientes', { codigo: 'CLI-0000' }, 'generico')).rejects.toThrow('protegido')
    expect((await todosCatalogo('clientes'))[0].activo).toBe(true)
  })
})
