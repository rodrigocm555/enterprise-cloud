import { conBloqueo } from './bloqueos'
import { leer, escribir } from './local'
import { esperarLatencia } from '@/nucleo/tiempo-real/configuracion'
import type { Transaccion } from '../transaccion'

export interface Serie {
  codigo: string
  prefijo: string
  longitud: number
  ultimo: string
}

export async function siguienteNumero(codigo: string, tx?: Transaccion): Promise<string> {
  await esperarLatencia()
  return conBloqueo('mantenimiento:series', () => {
    const series = tx ? tx.leer<Serie[]>('mantenimiento', 'series', []) : leer<Serie[]>('mantenimiento', 'series', [])
    const serie = series.find((item) => item.codigo === codigo)
    if (!serie) throw new Error('La serie solicitada no está configurada.')
    if (!/^\d+$/.test(serie.ultimo) || !Number.isInteger(serie.longitud) || serie.longitud < 1) {
      throw new Error('La configuración de la serie no es válida.')
    }
    const siguiente = (BigInt(serie.ultimo) + 1n).toString()
    if (siguiente.length > serie.longitud) throw new Error('Se agotaron los números de esta serie.')
    const prefijo = /^(OC|RC|OV|AJ|TR|CB)01$/.test(serie.prefijo) ? serie.prefijo.slice(0, 2) : serie.prefijo
    const numero = `${prefijo}-${siguiente.padStart(serie.longitud, '0')}`
    const datos = series.map((item) => item.codigo === codigo ? { ...item, ultimo: siguiente } : item)
    if (tx) tx.escribir('mantenimiento', 'series', datos)
    else escribir('mantenimiento', 'series', datos)
    return numero
  })
}
