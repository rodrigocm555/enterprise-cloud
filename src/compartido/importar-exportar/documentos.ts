import type { FilaArchivo } from './index'
export interface GrupoImportacion<T> { referencia: string; filas: number[]; datos?: T; error?: string }
export async function agruparFilas<T>(filas: FilaArchivo[], preparar: (filas: FilaArchivo[]) => Promise<T>, agrupar = true): Promise<GrupoImportacion<T>[]> {
  if (filas.length > 10000) throw new Error('Máximo 10000 filas por importación.')
  const grupos = new Map<string, FilaArchivo[]>()
  for (const fila of filas) {
    const referencia = agrupar ? fila.datos.referencia?.trim() || `Fila ${fila.fila} sin referencia` : `Fila ${fila.fila}`
    grupos.set(referencia, [...grupos.get(referencia) ?? [], fila])
  }
  return Promise.all([...grupos].map(async ([referencia, filas]) => {
    try {
      const error = filas.find((f) => f.error)
      if (error) throw new Error(`Fila ${error.fila}: ${error.error}`)
      if (agrupar && filas.some((f) => !f.datos.referencia?.trim())) throw new Error('Falta referencia para agrupar la orden.')
      return { referencia, filas: filas.map((f) => f.fila), datos: await preparar(filas) }
    } catch (e) { return { referencia, filas: filas.map((f) => f.fila), error: e instanceof Error ? e.message : 'Datos inválidos.' } }
  }))
}
export function cabeceraComun(filas: FilaArchivo[], campos: string[]): Record<string, string> {
  const primera = filas[0].datos
  for (const fila of filas) for (const campo of campos) if (fila.datos[campo] !== primera[campo]) throw new Error(`Fila ${fila.fila}: ${campo} debe coincidir en todas las líneas de la referencia.`)
  return primera
}
