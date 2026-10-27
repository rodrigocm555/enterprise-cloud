import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { observarOtrasPestanas, suscribir } from './eventos'

// Las consultas de colección usan [modulo, coleccion, ...parametros].
export function useTiempoReal(): void {
  const consultas = useQueryClient()
  useEffect(() => {
    const cancelar = suscribir(() => {
      // Inicio, selectores y stock consolidado dependen de varias colecciones.
      void consultas.invalidateQueries()
    })
    const dejarObservar = observarOtrasPestanas()
    return () => { cancelar(); dejarObservar() }
  }, [consultas])
}
