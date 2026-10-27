import type { Transaccion } from './transaccion'
import { leer } from './almacenamiento/local'

export class ColeccionDocumentos<T extends { id: string; numero: string }> {
  constructor(private modulo: string, private coleccion: string) {}
  async todos(tx?: Transaccion): Promise<T[]> { return tx ? tx.leer<T[]>(this.modulo, this.coleccion, []) : leer<T[]>(this.modulo, this.coleccion, []) }
  async obtener(numero: string, tx?: Transaccion): Promise<T> {
    const item = (await this.todos(tx)).find((r) => r.numero === numero)
    if (!item) throw new Error(`No se encontró el documento ${numero}.`)
    return item
  }
  async guardar(item: T, tx: Transaccion): Promise<void> {
    const todos = await this.todos(tx)
    tx.escribir(this.modulo, this.coleccion, [...todos.filter((r) => r.id !== item.id), item])
  }
}
export function solicitudAnterior<T extends { solicitudId: string; huella: string }>(filas: T[], solicitudId: string, datos: unknown): T | undefined {
  if (!solicitudId) throw new Error('Falta el identificador de la operación.')
  const anterior = filas.find((r) => r.solicitudId === solicitudId)
  if (anterior && anterior.huella !== JSON.stringify(datos)) throw new Error('La operación ya fue registrada con otros datos. Vuelve a abrir el formulario.')
  return anterior
}
