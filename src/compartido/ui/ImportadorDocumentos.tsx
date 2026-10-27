import { useRef, useState } from 'react'
import { leerArchivo, exportarArchivo, type FilaArchivo } from '@/compartido/importar-exportar'
import type { GrupoImportacion } from '@/compartido/importar-exportar/documentos'
import { ModalFormulario } from './ModalFormulario'
import { Button } from './primitives/button'
export function ImportadorDocumentos<T>({ titulo, ejemplo, preparar, registrar, alCerrar, alGuardar }: { titulo: string; ejemplo: Record<string, string>; preparar: (filas: FilaArchivo[]) => Promise<GrupoImportacion<T>[]>; registrar: (datos: T) => Promise<{ numero: string }>; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const [grupos, setGrupos] = useState<GrupoImportacion<T>[]>([]), [error, setError] = useState(''), [ocupado, setOcupado] = useState(false), [terminado, setTerminado] = useState(false)
  const bloqueo = useRef(false)
  const procesar = async () => {
    if (bloqueo.current) return
    bloqueo.current = true; setOcupado(true)
    const resultados: GrupoImportacion<T>[] = []
    let exitos = 0
    for (const grupo of grupos) {
      if (!grupo.datos || grupo.error) { resultados.push(grupo); continue }
      try { const d = await registrar(grupo.datos); exitos++; resultados.push({ ...grupo, referencia: `${grupo.referencia} → ${d.numero}`, datos: undefined }) } catch (e) { resultados.push({ ...grupo, error: e instanceof Error ? e.message : 'No se pudo importar.' }) }
    }
    setGrupos(resultados); setTerminado(true); setOcupado(false); bloqueo.current = false
    alGuardar(`${exitos} documentos importados. Revisa el resultado por fila.`)
  }
  return <ModalFormulario titulo={titulo} descripcion="CSV o Excel .xlsx. Las órdenes se agrupan por referencia; un error bloquea todas las líneas de esa referencia." abierto alCerrar={alCerrar} ocupado={ocupado}><div className="flex flex-wrap gap-3">{(['csv', 'xlsx'] as const).map((formato) => <Button key={formato} variant="outline" disabled={ocupado} onClick={() => { void exportarArchivo(formato, titulo, Object.keys(ejemplo), [ejemplo]).catch((e: Error) => setError(e.message)) }}>Plantilla {formato.toUpperCase()} con ejemplo</Button>)}</div><input className="my-4" type="file" accept=".csv,.xlsx" aria-label="Seleccionar archivo de importación" disabled={ocupado} onChange={async (e) => { const archivo = e.target.files?.[0]; if (!archivo) return; setOcupado(true); setError(''); setTerminado(false); try { setGrupos(await preparar(await leerArchivo(archivo))) } catch (e) { setError(e instanceof Error ? e.message : 'Archivo inválido.'); setGrupos([]) } finally { setOcupado(false) } }} />{error && <p role="alert" className="field-error">{error}</p>}<div className="max-h-80 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th>Fila</th><th>Referencia</th><th>Vista previa / resultado</th></tr></thead><tbody>{grupos.flatMap((g) => g.filas.map((fila) => <tr className="border-t" key={fila}><td className="p-2">{fila}</td><td>{g.referencia}</td><td className={g.error ? 'text-danger' : ''}>{g.error ?? (g.datos ? JSON.stringify(g.datos) : 'Importado correctamente')}</td></tr>))}</tbody></table></div><div className="mt-4 flex justify-end gap-3"><Button variant="outline" disabled={ocupado} onClick={alCerrar}>Cerrar</Button><Button disabled={ocupado || terminado || !grupos.some((g) => g.datos && !g.error)} onClick={() => { void procesar() }}>{ocupado ? 'Procesando…' : 'Confirmar importación de válidos'}</Button></div></ModalFormulario>
}
