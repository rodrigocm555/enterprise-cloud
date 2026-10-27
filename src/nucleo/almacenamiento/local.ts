import { emitir } from '@/nucleo/tiempo-real/eventos'

export const PREFIJO = 'salesia:'
export const VERSION_ESQUEMA = 1
interface Sobre<T> { version: number; datos: T }

export class ErrorAlmacenamiento extends Error {
  constructor(mensaje: string) { super(mensaje); this.name = 'ErrorAlmacenamiento' }
}

export function claveColeccion(modulo: string, coleccion: string): string {
  if (![modulo, coleccion].every((parte) => /^[a-z][a-z0-9-]*$/.test(parte))) {
    throw new ErrorAlmacenamiento('La clave de almacenamiento no es válida.')
  }
  return `${PREFIJO}${modulo}:${coleccion}`
}

export function leer<T>(modulo: string, coleccion: string, valorInicial: T): T {
  try {
    const texto = localStorage.getItem(claveColeccion(modulo, coleccion))
    if (texto === null) return valorInicial
    const sobre: unknown = JSON.parse(texto)
    if (typeof sobre !== 'object' || sobre === null || !('version' in sobre)
      || sobre.version !== VERSION_ESQUEMA || !('datos' in sobre)) {
      throw new Error('Versión o contenido incompatible')
    }
    return (sobre as Sobre<T>).datos
  } catch {
    throw new ErrorAlmacenamiento('No se pudieron leer los datos locales. Revisa el almacenamiento o restablece la demo.')
  }
}

export function escribir<T>(modulo: string, coleccion: string, datos: T): void {
  try {
    const sobre: Sobre<T> = { version: VERSION_ESQUEMA, datos }
    localStorage.setItem(claveColeccion(modulo, coleccion), JSON.stringify(sobre))
  } catch {
    throw new ErrorAlmacenamiento('No se pudieron guardar los datos locales. Revisa el espacio y los permisos del navegador.')
  }
  emitir({ modulo, coleccion })
}

export function limpiarDatosDemo(): void {
  try {
    const claves = Array.from({ length: localStorage.length }, (_, indice) => localStorage.key(indice))
    claves.forEach((clave) => { if (clave?.startsWith(PREFIJO)) localStorage.removeItem(clave) })
  } catch {
    throw new ErrorAlmacenamiento('No se pudo restablecer el almacenamiento local.')
  }
  emitir({ modulo: '*', coleccion: '*' })
}
