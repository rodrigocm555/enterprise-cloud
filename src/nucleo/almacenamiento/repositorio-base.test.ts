import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { RepositorioBase, type Entidad } from './repositorio-base'
import { AlmacenamientoMemoria } from './memoria-pruebas'

interface Articulo extends Entidad { nombre: string; precio: string; categoria: string }
const repositorio = () => new RepositorioBase<Articulo>('pruebas', 'articulos', { camposBusqueda: ['nombre'], camposDecimales: ['precio'] })
beforeEach(() => { vi.stubGlobal('localStorage', new AlmacenamientoMemoria()) })
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('Repositorio base local', () => {
  it('crea con UUID, conserva el decimal exacto y permite recuperar el registro', async () => {
    const repo = repositorio()
    const fila = await repo.crear({ nombre: 'Artículo', precio: '1234567890.1234', categoria: 'A' })
    expect(fila.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(fila.activo).toBe(true)
    expect(await repo.obtener(fila.id)).toEqual(fila)
    expect(localStorage.getItem('salesia:pruebas:articulos')).toContain('"precio":"1234567890.1234"')
  })

  it('combina búsqueda, filtro, orden y paginación con total anterior al corte', async () => {
    const repo = repositorio()
    await repo.crear({ nombre: 'Mesa 3', precio: '30', categoria: 'A' })
    await repo.crear({ nombre: 'Mesa 1', precio: '10', categoria: 'A' })
    await repo.crear({ nombre: 'Mesa 2', precio: '20', categoria: 'A' })
    await repo.crear({ nombre: 'Mesa 4', precio: '40', categoria: 'B' })
    const pagina = await repo.listar({ busqueda: ' MESA ', filtros: { categoria: 'A', activo: true }, orden: { campo: 'nombre', direccion: 'asc' }, pagina: 2, tamano: 2 })
    expect(pagina).toMatchObject({ total: 3, pagina: 2, tamano: 2 })
    expect(pagina.datos.map((fila) => fila.nombre)).toEqual(['Mesa 3'])
    expect(await repo.contar({ filtros: { categoria: 'A' } })).toBe(3)
  })

  it('ordena importes con precisión decimal y rechaza números no textuales', async () => {
    const repo = repositorio()
    await repo.crear({ nombre: 'Mayor', precio: '9007199254740993.02', categoria: 'A' })
    await repo.crear({ nombre: 'Menor', precio: '9007199254740993.01', categoria: 'A' })
    const lista = await repo.listar({ orden: { campo: 'precio', direccion: 'asc' } })
    expect(lista.datos.map((fila) => fila.nombre)).toEqual(['Menor', 'Mayor'])
    await expect(repo.crear({ nombre: 'Inválido', precio: 0.1 as unknown as string, categoria: 'A' })).rejects.toThrow('textos decimales')
  })

  it('desactiva sin eliminar y permite actualizar datos existentes', async () => {
    const repo = repositorio()
    const fila = await repo.crear({ nombre: 'Inicial', precio: '10', categoria: 'A' })
    await repo.actualizar(fila.id, { nombre: 'Actualizado' })
    await repo.desactivar(fila.id)
    expect(await repo.obtener(fila.id)).toMatchObject({ nombre: 'Actualizado', activo: false })
    expect(await repo.contar()).toBe(1)
    expect(await repo.contar({ filtros: { activo: true } })).toBe(0)
  })

  it('protege el maestro genérico de modificaciones y desactivaciones', async () => {
    const repo = repositorio()
    const fila = await repo.crear({ nombre: 'Genérico', precio: '0', categoria: 'A', protegido: true })
    await expect(repo.desactivar(fila.id)).rejects.toThrow('protegido')
    await expect(repo.actualizar(fila.id, { nombre: 'Otro' })).rejects.toThrow('protegido')
    expect((await repo.obtener(fila.id)).nombre).toBe('Genérico')
  })

  it('informa lecturas corruptas y escrituras fallidas sin reemplazar datos', async () => {
    const repo = repositorio()
    localStorage.setItem('salesia:pruebas:articulos', '{inválido')
    await expect(repo.listar()).rejects.toThrow('leer los datos locales')
    expect(localStorage.getItem('salesia:pruebas:articulos')).toBe('{inválido')
    localStorage.clear()
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('Sin espacio') })
    await expect(repo.crear({ nombre: 'No guardado', precio: '10', categoria: 'A' })).rejects.toThrow('guardar los datos locales')
    expect(await repo.contar()).toBe(0)
  })
})
