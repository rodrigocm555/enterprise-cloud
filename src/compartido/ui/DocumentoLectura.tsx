import { ModalFormulario } from './ModalFormulario'
import { Button } from './primitives/button'
const ocultos = new Set(['id', 'huella', 'solicitudId', 'lineas', 'almacenes'])
function etiqueta(k: string) { return k.replace(/([A-Z])/g, ' $1').replace(/^./, (v) => v.toUpperCase()) }
export function DocumentoLectura({ documento, alCerrar }: { documento: object; alCerrar: () => void }) {
  const datos = documento as Record<string, unknown>
  const lineas = Array.isArray(datos.lineas) ? datos.lineas as Record<string, unknown>[] : []
  const claves = [...new Set(lineas.flatMap(Object.keys))].filter((k) => !k.endsWith('Id'))
  return <ModalFormulario titulo={String(datos.numero ?? 'Documento')} descripcion="Detalle de lectura del documento y sus importes registrados." abierto alCerrar={alCerrar}><dl className="grid gap-3 sm:grid-cols-2">{Object.entries(datos).filter(([k, v]) => !ocultos.has(k) && !k.endsWith('Id') && typeof v !== 'object').map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{etiqueta(k)}</dt><dd className="break-words text-sm">{String(v ?? '—')}</dd></div>)}</dl>{lineas.length > 0 && <div className="my-5 overflow-auto"><table className="w-full text-left text-sm"><thead><tr>{claves.map((k) => <th className="p-2" key={k}>{etiqueta(k)}</th>)}</tr></thead><tbody>{lineas.map((l, i) => <tr className="border-t" key={i}>{claves.map((k) => <td className="p-2" key={k}>{String(l[k] ?? '—')}</td>)}</tr>)}</tbody></table></div>}<div className="mt-5 text-right"><Button onClick={alCerrar}>Cerrar</Button></div></ModalFormulario>
}
