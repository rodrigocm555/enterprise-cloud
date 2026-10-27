import { conBloqueo } from './almacenamiento/bloqueos'
import { claveColeccion, leer, VERSION_ESQUEMA } from './almacenamiento/local'
import { emitir } from './tiempo-real/eventos'

/** Unidad de trabajo explícita: las llamadas anidadas comparten sus escrituras preparadas. */
export class Transaccion {
  private cambios = new Map<string, { modulo: string; coleccion: string; texto: string }>()
  leer<T>(modulo: string, coleccion: string, inicial: T): T {
    const cambio = this.cambios.get(claveColeccion(modulo, coleccion))
    return cambio ? (JSON.parse(cambio.texto) as { datos: T }).datos : leer(modulo, coleccion, inicial)
  }
  escribir<T>(modulo: string, coleccion: string, datos: T): void {
    this.cambios.set(claveColeccion(modulo, coleccion), { modulo, coleccion, texto: JSON.stringify({ version: VERSION_ESQUEMA, datos }) })
  }
  confirmar(): void {
    const originales = new Map<string, string | null>()
    try {
      for (const [clave, cambio] of this.cambios) {
        originales.set(clave, localStorage.getItem(clave))
        localStorage.setItem(clave, cambio.texto)
      }
    } catch (error) {
      for (const [clave, texto] of [...originales].reverse()) {
        if (texto === null) localStorage.removeItem(clave)
        else localStorage.setItem(clave, texto)
      }
      throw error
    }
    if (this.cambios.size) emitir({ modulo: '*', coleccion: '*' })
  }
}
export async function transaccion<T>(operacion: (tx: Transaccion) => Promise<T> | T, existente?: Transaccion): Promise<T> {
  if (existente) return operacion(existente)
  return conBloqueo('operaciones', async () => {
    const tx = new Transaccion()
    const resultado = await operacion(tx)
    tx.confirmar()
    return resultado
  })
}
