import Decimal from 'decimal.js'
import { conBloqueo } from './bloqueos'
import { leer, escribir } from './local'
import { esperarLatencia } from '@/nucleo/tiempo-real/configuracion'

export interface Entidad { id: string; activo: boolean; protegido?: boolean }
export interface ParametrosLista<T> {
  busqueda?: string
  filtros?: Partial<Record<keyof T, string | boolean | null>>
  orden?: { campo: keyof T; direccion: 'asc' | 'desc' }
  pagina?: number
  tamano?: number
}
export interface Pagina<T> { datos: T[]; total: number; pagina: number; tamano: number }
interface Opciones<T> { camposBusqueda?: (keyof T)[]; camposDecimales?: (keyof T)[] }
export type Nuevo<T extends Entidad> = Omit<T, 'id' | 'activo'> & { activo?: boolean }

export class RepositorioBase<T extends Entidad> {
  constructor(readonly modulo: string, readonly coleccion: string, private opciones: Opciones<T> = {}) {}

  private leerTodos(): T[] {
    const datos = leer<T[]>(this.modulo, this.coleccion, [])
    if (!Array.isArray(datos) || datos.some((fila) => !fila || typeof fila.id !== 'string' || typeof fila.activo !== 'boolean')) {
      throw new Error('La colección local tiene un formato inválido.')
    }
    return datos
  }

  private validarDecimales(fila: Partial<T>): void {
    for (const campo of this.opciones.camposDecimales ?? []) {
      const valor = fila[campo]
      if (typeof valor !== 'string' || !new Decimal(valor).isFinite()) {
        throw new Error('Los importes y cantidades deben ser textos decimales finitos.')
      }
    }
  }

  async listar(parametros: ParametrosLista<T> = {}): Promise<Pagina<T>> {
    await esperarLatencia()
    const { busqueda = '', filtros = {}, orden, pagina = 1, tamano = 20 } = parametros
    if (!Number.isInteger(pagina) || pagina < 1 || !Number.isInteger(tamano) || tamano < 1) {
      throw new Error('La página y el tamaño deben ser enteros positivos.')
    }
    const termino = busqueda.trim().toLocaleLowerCase('es-PE')
    const campos = this.opciones.camposBusqueda
    const filas = this.leerTodos().filter((fila) => {
      const valores = campos ? campos.map((campo) => fila[campo]) : Object.values(fila)
      const coincide = !termino || valores.some((valor) => typeof valor === 'string' && valor.toLocaleLowerCase('es-PE').includes(termino))
      return coincide && Object.entries(filtros).every(([campo, valor]) => valor === undefined || fila[campo as keyof T] === valor)
    })
    if (orden) {
      filas.sort((a, b) => {
        const izquierda = a[orden.campo], derecha = b[orden.campo]
        const comparacion = this.opciones.camposDecimales?.includes(orden.campo)
          ? new Decimal(String(izquierda)).comparedTo(String(derecha))
          : String(izquierda ?? '').localeCompare(String(derecha ?? ''), 'es-PE', { numeric: true })
        return orden.direccion === 'asc' ? comparacion : -comparacion
      })
    }
    return { datos: filas.slice((pagina - 1) * tamano, pagina * tamano), total: filas.length, pagina, tamano }
  }

  async obtener(id: string): Promise<T> {
    await esperarLatencia()
    const fila = this.leerTodos().find((item) => item.id === id)
    if (!fila) throw new Error('No se encontró el registro solicitado.')
    return fila
  }

  async crear(datos: Nuevo<T>): Promise<T> {
    await esperarLatencia()
    return conBloqueo(`${this.modulo}:${this.coleccion}`, () => {
      const fila = { ...datos, id: crypto.randomUUID(), activo: datos.activo ?? true } as T
      this.validarDecimales(fila)
      escribir(this.modulo, this.coleccion, [...this.leerTodos(), fila])
      return fila
    })
  }

  async actualizar(id: string, cambios: Partial<Omit<T, 'id'>>): Promise<T> {
    await esperarLatencia()
    return conBloqueo(`${this.modulo}:${this.coleccion}`, () => {
      const filas = this.leerTodos()
      const indice = filas.findIndex((fila) => fila.id === id)
      if (indice < 0) throw new Error('No se encontró el registro solicitado.')
      if (filas[indice].protegido) throw new Error('Este registro está protegido y no se puede modificar.')
      const fila = { ...filas[indice], ...cambios, id }
      this.validarDecimales(fila)
      filas[indice] = fila
      escribir(this.modulo, this.coleccion, filas)
      return fila
    })
  }

  async desactivar(id: string): Promise<T> { return this.actualizar(id, { activo: false } as Partial<Omit<T, 'id'>>) }
  async contar(parametros: Omit<ParametrosLista<T>, 'pagina' | 'tamano' | 'orden'> = {}): Promise<number> {
    return (await this.listar({ ...parametros, tamano: 1 })).total
  }
}
