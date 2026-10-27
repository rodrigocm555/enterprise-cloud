import { useRef, useState } from 'react'
import { exportarArchivo, leerArchivo, validarFilas, type FilaValidada } from '@/compartido/importar-exportar'
import { ModalFormulario } from '@/compartido/ui/ModalFormulario'
import { Button } from '@/compartido/ui/primitives/button'
import { type DefinicionCatalogo, valoresIniciales } from '../definiciones'
import { guardarCatalogo, reservarCodigo, todosCatalogo, validarRegistro, validarRelaciones } from '../servicio'
import type { RegistroCatalogo } from '../tipos'

export function ImportadorCatalogo({ def, alCerrar, alImportar }: { def: DefinicionCatalogo; alCerrar: () => void; alImportar: (mensaje: string) => void }) {
  const [filas, setFilas] = useState<FilaValidada[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [confirmado, setConfirmado] = useState(false)
  const bloqueo = useRef(false)
  const columnas = ['codigo', ...def.campos.map((c) => c.clave), 'activo']
  const validas = filas.filter((f) => f.valida)
  const ejecutar = async (accion: () => Promise<void>) => {
    if (bloqueo.current) return
    bloqueo.current = true; setOcupado(true); setError('')
    try { await accion() } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo procesar el archivo.') }
    finally { bloqueo.current = false; setOcupado(false) }
  }
  return <ModalFormulario titulo={`Importar ${def.titulo.toLowerCase()}`} abierto alCerrar={alCerrar} ocupado={ocupado} descripcion="CSV UTF-8 (coma o punto y coma) o Excel .xlsx. Máximo 10 MB / 10000 filas.">
    <div className="space-y-4"><p className="text-sm text-muted">Usa los encabezados de la plantilla. Código vacío: se genera automáticamente. Las relaciones aceptan código o ID de un maestro activo. Los documentos y SKU deben conservarse como texto.</p>
      <div className="flex flex-wrap gap-2">{(['csv', 'xlsx'] as const).map((formato) => <Button key={formato} variant="outline" disabled={ocupado} onClick={() => { void ejecutar(() => exportarArchivo(formato, `plantilla-${def.id}`, columnas, [valoresIniciales(def)])) }}>Plantilla {formato.toUpperCase()}</Button>)}</div>
      <label className="field block">Seleccionar archivo<input type="file" accept=".csv,.xlsx" disabled={ocupado || confirmado} onChange={(e) => {
        const archivo = e.target.files?.[0]
        setFilas([])
        if (archivo) void ejecutar(async () => {
          const originales = await leerArchivo(archivo)
          const existentes = await todosCatalogo(def.id)
          const relaciones = new Map<string, RegistroCatalogo[]>()
          for (const c of def.campos.filter((c) => c.catalogo)) relaciones.set(c.catalogo!, await todosCatalogo(c.catalogo!))
          const resultado = await validarFilas(originales, async (entrada, aceptadas) => {
            const desconocidas = Object.keys(entrada).filter((c) => !columnas.includes(c))
            if (desconocidas.length) throw new Error(`Columnas desconocidas: ${desconocidas.join(', ')}`)
            const datos = { ...valoresIniciales(def), ...entrada }
            if (!datos.codigo) datos.codigo = await reservarCodigo(def.id)
            for (const c of def.campos.filter((c) => c.catalogo && datos[c.clave])) {
              const maestro = relaciones.get(c.catalogo!)?.find((r) => r.id === datos[c.clave] || r.codigo === datos[c.clave])
              if (!maestro) throw new Error(`${c.etiqueta}: código no encontrado.`)
              datos[c.clave] = maestro.id
            }
            const previas: RegistroCatalogo[] = aceptadas.map((d, i) => ({ ...d, id: `importacion-${i}`, codigo: d.codigo, nombre: d.nombre, activo: d.activo === 'true' }))
            const validado = validarRegistro(def.id, datos, [...existentes, ...previas])
            await validarRelaciones(def.id, validado)
            return validado
          })
          setFilas(resultado)
          if (!resultado.length) setError('El archivo no tiene filas de datos.')
        })
      }} /></label>
      {!!filas.length && <><p role="status" className="text-sm font-medium">{validas.length} válidas · {filas.length - validas.length} inválidas</p><div className="max-h-72 overflow-auto rounded-lg border"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-background"><tr>{['Fila', 'Registro', 'Validación', 'Motivo'].map((c) => <th key={c} className="p-3">{c}</th>)}</tr></thead><tbody>{filas.map((f) => <tr key={f.fila} className="border-t"><td className="p-3">{f.fila}</td><td className="p-3">{f.datos.codigo} · {f.datos.nombre}</td><td className={`p-3 ${f.valida ? 'text-primary' : 'text-danger'}`}>{f.valida ? 'Válida' : 'Inválida'}</td><td className="p-3">{f.motivo}</td></tr>)}</tbody></table></div></>}
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="outline" disabled={ocupado} onClick={alCerrar}>{confirmado ? 'Cerrar' : 'Cancelar'}</Button><Button disabled={ocupado || !validas.length || confirmado} onClick={() => { void ejecutar(async () => {
        const resultados: FilaValidada[] = []
        let cantidad = 0
        for (const fila of filas) {
          if (!fila.valida) { resultados.push(fila); continue }
          try { await guardarCatalogo(def.id, fila.datos); cantidad++; resultados.push({ ...fila, motivo: 'Importada correctamente' }) }
          catch (e) { resultados.push({ ...fila, valida: false, motivo: e instanceof Error ? e.message : 'No se pudo importar.' }) }
        }
        setFilas(resultados); setConfirmado(true)
        alImportar(`${cantidad} registros importados; ${resultados.filter((f) => !f.valida).length} filas omitidas. Revisa el resultado por fila.`)
      }) }}>{ocupado ? 'Procesando…' : confirmado ? 'Importación terminada' : `Confirmar e importar ${validas.length} válidas`}</Button></div>
    </div>
  </ModalFormulario>
}
