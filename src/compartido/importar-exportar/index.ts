import Papa from 'papaparse'

export interface FilaArchivo { fila: number; datos: Record<string, string>; error?: string }
export interface FilaValidada extends FilaArchivo { valida: boolean; motivo: string }

function desdeMatriz(matriz: string[][]): FilaArchivo[] {
  const cabecera = matriz[0]?.map((c) => c.replace(/^\uFEFF/, '').trim()) ?? []
  if (!cabecera.length || cabecera.some((c) => !c) || new Set(cabecera).size !== cabecera.length) throw new Error('La cabecera contiene columnas vacías o repetidas.')
  return matriz.slice(1).map((celdas, i) => ({ celdas, fila: i + 2 })).filter(({ celdas }) => celdas.some((v) => v.trim() !== '')).map(({ celdas, fila }) => ({ fila, datos: Object.fromEntries(cabecera.map((c, i) => [c, celdas[i] ?? ''])), ...(celdas.length !== cabecera.length ? { error: 'La cantidad de celdas no coincide con la cabecera.' } : {}) }))
}
export function leerCSV(texto: string): FilaArchivo[] {
  const resultado = Papa.parse<string[]>(texto.replace(/^\uFEFF/, ''), {
    // La heurística estándar falla con archivos cortos y una fila final vacía.
    // Papa interpreta las comillas también al contar las columnas de la cabecera.
    delimiter: (entrada) => {
      const columnas = (delimiter: string) => Papa.parse<string[]>(entrada, { delimiter, preview: 1 }).data[0]?.length ?? 0
      return columnas(';') > columnas(',') ? ';' : ','
    },
    skipEmptyLines: false,
  })
  const errores = resultado.errors.filter((e) => e.code !== 'UndetectableDelimiter')
  const filas = desdeMatriz(resultado.data)
  for (const error of errores) {
    const fila = filas.find((f) => f.fila === (error.row ?? 0) + 1)
    if (fila) fila.error = `CSV: ${error.message}`
    else throw new Error(`CSV inválido: ${error.message}`)
  }
  return filas
}
export async function leerArchivo(archivo: File): Promise<FilaArchivo[]> {
  if (archivo.size > 10 * 1024 * 1024) throw new Error('El archivo debe pesar como máximo 10 MB.')
  if (/\.csv$/i.test(archivo.name)) return leerCSV(new TextDecoder('utf-8', { fatal: true }).decode(await archivo.arrayBuffer()))
  if (!/\.xlsx$/i.test(archivo.name)) throw new Error('Selecciona un archivo CSV UTF-8 o Excel .xlsx.')
  const { read, utils } = await import('xlsx')
  const libro = read(await archivo.arrayBuffer(), { type: 'array', cellFormula: true })
  const hoja = libro.Sheets[libro.SheetNames[0]]
  if (!hoja) throw new Error('El libro no contiene hojas.')
  const rango = utils.decode_range(hoja['!ref'] ?? 'A1')
  if (rango.e.r > 10000 || rango.e.c > 99) throw new Error('Máximo 10000 filas y 100 columnas.')
  const matriz: string[][] = []
  for (let i = 0; i <= rango.e.r; i++) {
    const fila: string[] = []
    for (let j = 0; j <= rango.e.c; j++) {
      const celda = hoja[utils.encode_cell({ r: i, c: j })]
      if (celda?.f) throw new Error(`Fila ${i + 1}: reemplaza las fórmulas por valores.`)
      fila.push(celda ? utils.format_cell(celda) : '')
    }
    matriz.push(fila)
  }
  return desdeMatriz(matriz)
}
export async function validarFilas(filas: FilaArchivo[], validar: (datos: Record<string, string>, aceptadas: Record<string, string>[]) => Promise<Record<string, string>> | Record<string, string>): Promise<FilaValidada[]> {
  if (filas.length > 10000) throw new Error('Máximo 10000 filas por importación.')
  const aceptadas: Record<string, string>[] = []
  const resultado: FilaValidada[] = []
  for (const fila of filas) {
    try {
      if (fila.error) throw new Error(fila.error)
      const datos = await validar(fila.datos, aceptadas)
      aceptadas.push(datos)
      resultado.push({ ...fila, datos, valida: true, motivo: 'Lista para importar' })
    } catch (error) {
      const motivo = error instanceof Error ? error.message : 'Fila inválida.'
      resultado.push({ ...fila, valida: false, motivo })
    }
  }
  return resultado
}
function descargar(contenido: BlobPart, tipo: string, nombre: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const enlace = document.createElement('a')
  enlace.href = url; enlace.download = nombre; enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export async function exportarArchivo(formato: 'csv' | 'xlsx', nombre: string, columnas: string[], filas: Record<string, string>[]): Promise<void> {
  const valores = filas.map((f) => columnas.map((c) => f[c] ?? ''))
  if (formato === 'csv') {
    descargar('\uFEFF' + Papa.unparse({ fields: columnas, data: valores }, { escapeFormulae: true }), 'text/csv;charset=utf-8', `${nombre}.csv`)
  } else {
    const { utils, write } = await import('xlsx')
    const libro = utils.book_new()
    const hoja = utils.aoa_to_sheet([columnas, ...valores])
    hoja['!cols'] = columnas.map(() => ({ wch: 24 }))
    utils.book_append_sheet(libro, hoja, 'Datos')
    const contenido = write(libro, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    descargar(new Uint8Array(contenido), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', `${nombre}.xlsx`)
  }
}
