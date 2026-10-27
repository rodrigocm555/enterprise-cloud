export interface CambioColeccion { modulo: string; coleccion: string }
type Oyente = (cambio: CambioColeccion) => void
const oyentes = new Set<Oyente>()

export function emitir(cambio: CambioColeccion): void {
  oyentes.forEach((oyente) => oyente(cambio))
}

export function suscribir(oyente: Oyente): () => void {
  oyentes.add(oyente)
  return () => { oyentes.delete(oyente) }
}

export function observarOtrasPestanas(): () => void {
  const recibir = (evento: StorageEvent) => {
    if (evento.storageArea !== localStorage) return
    if (evento.key === null) emitir({ modulo: '*', coleccion: '*' })
    else if (evento.key.startsWith('salesia:')) {
      const [, modulo, coleccion] = evento.key.split(':')
      if (modulo && coleccion) emitir({ modulo, coleccion })
    }
  }
  window.addEventListener('storage', recibir)
  return () => window.removeEventListener('storage', recibir)
}
